# Conquering Age-30+ Peer Pressure (同辈压力), Setbacks & Life Transitions

## 1. Deconstructing the "35-Year-Old Cliff" & Social Clock Narratives

For Chinese software engineers entering their early thirties, few phrases trigger faster background cortisol than **"35岁危机" (the 35-year-old cliff)** combined with **"同辈压力" (peer pressure)**. Even when your day-to-day engineering output is stronger at 32 than it ever was at 25, a pervasive cultural script whispers that time is running out.

To disarm this anxiety, you must inspect it like an engineer auditing legacy architecture: **separate real structural constraints from inherited cultural fiction and algorithmic fear-mongering.**

### How the "Single-Thread Social Clock" Traps Smart People

Sociologist Bernice Neugarten coined the term **Social Clock** to describe culturally internalized timetables for major life milestones. For the first 22 years of life, school trains you on a **single-variable, synchronous leaderboard**: everyone takes the same exam on the same day, graded by one scalar score.

When you enter your thirties, **adult life becomes an asynchronous, high-dimensional open-world game—yet most minds keep running single-leaderboard school firmware**:
- Graduated at 22–24 -> Senior Engineer by 27 -> Married + Tier-1 mortgage by 30 -> Director/Staff or financial freedom by 35.
- Anyone deviating from this exact timestamps-and-KPIs schema feels "late" or "defective," even if forcing that schedule would trap them in an unaffordable mortgage or the wrong marriage.

### Separating Real Engineering Risk from Manufactured Panic

| Narrative Claim | Manufactured Herd Panic (Ignore) | Real Structural Reality (Engineer Against) | Concrete Mitigation Lever |
| :--- | :--- | :--- | :--- |
| **"After 35, programmers are useless."** | Biological nonsense—fluid + crystallized architectural judgment peaks in your 30s and 40s globally. | **Cost-to-leverage compression**: Companies will not pay 35yo senior comp for 24yo CRUD boilerplate output, especially in the AI agent era. | Upgrade from CRUD implementer to **AI-augmented system owner** who solves end-to-end business/infra bottlenecks. |
| **"Everyone my age is already rich / promoted."** | **Composite Chimera Illusion**: Social feeds stitch Classmate A's IPO + Colleague B's physique + Friend C's happy family into one imaginary superhuman. | Income dispersion widens exponentially in your 30s due to equity/company variance, not pure IQ differences. | Benchmark strictly against **your own 12-month-ago baseline**, savings rate, and skill compounding. |
| **"If I haven't bought property / married by 32, I failed."** | Real estate and marriage are **high-commitment life tools**, not mandatory badges of adulthood. | Entering illiquid leverage or an incompatible marriage out of social panic is the #1 cause of 35–45yo misery. | Maintain liquid financial runway (18–24 months living expenses) and wait for high-conviction alignment. |

> **The Composite Comparison Fallacy**: When you envy someone's career title, ask yourself a ruthless question: *"Would I trade 100% of my life—my health, my temperament, my freedom, my relationships, their hidden chronic stress, their exact family dynamics—for 100% of theirs?"* Almost always, the answer is no. You cannot cherry-pick one variable out of someone else's coupled system.

---

## 2. Decoupling Identity from External KPIs (消除自我价值的单点故障)

In distributed systems, binding your entire system availability to a single upstream node without fallbacks is an amateur **Single Point of Failure (SPOF)**. Yet millions of high-achieving professionals wire their self-worth using an identical SPOF architecture:

`Self-Worth == Current Employer Brand + Job Level + Annual Package`

As long as promotions arrive on schedule, this feels like "high drive." The moment a reorg, macro layoff, industry downturn, or health pause hits, an enmeshed identity suffers a **total existential outage**—not just a loss of cash flow, but a collapse of who you believe you are as a human being.

### SPOF Identity vs. Fault-Tolerant Portfolio Identity

```html preview title="SPOF Identity vs. Fault-Tolerant Portfolio Identity"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>SPOF Identity vs. Fault-Tolerant Portfolio Identity</title>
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
      max-width: 1196px;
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
    svg { display: block; width: 100%; min-width: 1196px; }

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
    <h1>SPOF Identity vs. Fault-Tolerant Portfolio Identity</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1196 1040" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-navigating-30s-pressure-work-and-0-title 03-navigating-30s-pressure-work-and-0-desc">
        <title id="03-navigating-30s-pressure-work-and-0-title">SPOF Identity vs. Fault-Tolerant Portfolio Identity</title>
        <desc id="03-navigating-30s-pressure-work-and-0-desc">Architecture diagram for SPOF Identity vs. Fault-Tolerant Portfolio Identity illustrating relationships across Total Self-Worth, Single Pillar: Job Title + Salary + External Status, Org Reorg / Layoff / Peer Promoted Ahe</desc>
        <defs>
          <pattern id="03-navigating-30s-pressure-work-and-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-navigating-30s-pressure-work-and-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-navigating-30s-pressure-work-and-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-navigating-30s-pressure-work-and-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-navigating-30s-pressure-work-and-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-navigating-30s-pressure-work-and-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 696,140 V 168 Q 696,176 704,176 H 1084 Q 1092,176 1092,184 V 436 Q 1092,444 1084,444 H 716 Q 708,444 708,452 V 528" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-navigating-30s-pressure-work-and-0-arrow)"/>
        <path class="dd-line-muted" d="M 712,612 V 640 Q 712,648 704,648 H 586 Q 578,648 578,656 V 716" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-navigating-30s-pressure-work-and-0-arrow)"/>
        <path class="dd-line-muted" d="M 582,784 V 816 Q 582,820 578,820 H 578 Q 574,820 574,824 V 888" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-navigating-30s-pressure-work-and-0-arrow)"/>
        <path class="dd-line-accent" d="M 425,140 V 184 Q 425,192 417,192 H 202 Q 194,192 194,200 V 332" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-navigating-30s-pressure-work-and-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 453,140 V 203 Q 453,208 458,208 H 459 Q 464,208 464,213 V 332" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-navigating-30s-pressure-work-and-0-arrow)"/>
        <path class="dd-line-muted" d="M 480,140 V 216 Q 480,224 488,224 H 736 Q 744,224 744,232 V 332" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-navigating-30s-pressure-work-and-0-arrow)"/>
        <path class="dd-line-muted" d="M 507,140 V 232 Q 507,240 515,240 H 738 a 6,6 0 0,1 12,0 H 984 Q 992,240 992,248 V 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-navigating-30s-pressure-work-and-0-arrow)"/>
        <path class="dd-line-muted" d="M 535,140 V 248 Q 535,256 543,256 H 738 a 6,6 0 0,1 12,0 H 986 a 6,6 0 0,1 12,0 H 1100 Q 1108,256 1108,264 V 452 Q 1108,460 1100,460 H 714 a 6,6 0 0,0 -12,0 H 466 Q 458,460 458,468 V 536" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-navigating-30s-pressure-work-and-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 425,140 V 184 Q 425,192 417,192 H 202 Q 194,192 194,200 V 332"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Total Self-Worth, Grounded Self-Worth">
          <rect class="dd-mask" x="620" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="620" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="628" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="642" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="696" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Total Self-Worth</text>
          <rect class="dd-mask" x="392" y="76" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="392" y="76" width="176" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="400" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="416" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Grounded Self-Worth</text>
          <text class="dd-wm-accent" x="560" y="134" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Pillar 1: Portable Craft, Pillar 2: Physical Health,, Pillar 3: Persona">
          <rect class="dd-mask" x="88" y="332" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="332" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="338" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="347" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="194" y="369" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pillar 1: Portable Craft</text>
          <text class="dd-txt-muted" x="194" y="387" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and Curiosity</text>
          <rect class="dd-mask" x="352" y="332" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="332" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="360" y="338" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="374" y="347" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="464" y="369" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pillar 2: Physical Health,</text>
          <text class="dd-txt-muted" x="464" y="387" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Cooking, Vitality</text>
          <rect class="dd-mask" x="628" y="332" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="628" y="332" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="636" y="338" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="654" y="347" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="744" y="369" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pillar 3: Personal Creation</text>
          <text class="dd-txt-muted" x="744" y="387" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Writing, Vlogging, Side Projects)</text>
          <rect class="dd-mask" x="912" y="324" width="160" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="912" y="324" width="160" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="920" y="330" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="934" y="339" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="992" y="362" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pillar 4: Trusted</text>
          <text class="dd-txt-ink" x="992" y="377" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Relationships</text>
          <text class="dd-txt-muted" x="992" y="395" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and Integrity</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Single Pillar:, Pillar 5: Liquid Runway">
          <rect class="dd-mask" x="608" y="528" width="200" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="608" y="528" width="200" height="84" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="616" y="534" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="632" y="543" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="708" y="567" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Single Pillar:</text>
          <text class="dd-txt-muted" x="708" y="585" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Job Title + Salary + External</text>
          <text class="dd-txt-muted" x="708" y="598" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Status</text>
          <rect class="dd-mask" x="352" y="536" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="536" width="204" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="360" y="542" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="374" y="551" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="454" y="573" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pillar 5: Liquid Runway</text>
          <text class="dd-txt-muted" x="454" y="591" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">and Financial Discipline</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Org Reorg / Layoff /">
          <rect class="dd-mask" x="488" y="716" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="716" width="180" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="496" y="722" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="510" y="731" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="578" y="753" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Org Reorg / Layoff /</text>
          <text class="dd-txt-muted" x="578" y="771" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Peer Promoted Ahead</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Total Identity Collapse,">
          <rect class="dd-mask" x="472" y="888" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="472" y="888" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="480" y="894" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="494" y="903" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="578" y="925" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Total Identity Collapse,</text>
          <text class="dd-txt-muted" x="578" y="943" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Shame, Panic, Paralysis</text>
        </g>
        <line class="dd-rule" x1="40" y1="988" x2="1156" y2="988" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1004" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1016" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1024" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1016" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1024" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="1016" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1024" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-external" x="385" y="1016" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1024" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

### Rules for Decoupling Your Core Identity

1. **Use Verbs, Not Nouns, for Identity**:
   - *Noun Identity (Fragile)*: *"I am a Senior Engineer at Company X."* (Company X owns the revoke key to your identity).
   - *Verb Identity (Portable)*: *"I am someone who solves complex technical problems, takes care of his body, documents life thoughtfully, and treats people well."* Nobody can lay you off from a verb.
2. **Never Let One Pillar Exceed 45% of Your Emotional Equity**: Even during intense career sprints, protect non-work anchors (an evening workout, cooking a great dinner from scratch, shooting weekend footage on your camera, calling a close friend). Paradoxically, engineers who are *not* existentially desperate at work negotiate better, speak more candidly with leadership, and take smarter technical swings.
3. **Separate Net Worth from Self-Worth**: Treat compensation as an **engineering telemetry metric** of market supply-demand + negotiation leverage—never as a moral scorecard of human value.

---

## 3. The 4-Phase Setback Recovery Playbook (Incident Response for Life Outages)

Between ages 30 and 40, virtually every person encounters at least one major nonlinear setback: an unexpected layoff, a failed startup or promotion bid, a painful investment drawdown, a breakup, or a family health crisis.

Resilient people do not avoid getting knocked down; they shorten **Mean Time To Recovery (MTTR)** by running a structured 4-phase incident playbook instead of spiraling in shame.

### Phase 1: Hours 0–72 — Containment & Somatic Stabilization
- **Zero Irreversible Actions**: Do not send angry resignation/bridge-burning messages, liquidate long-term portfolios in panic, make rebound commitments, or broadcast raw emotional rants online.
- **Stop Secondary Bleeding**: Calculate cold factual numbers on one sheet of paper—exact liquid cash on hand, monthly baseline expenses, severance/runway in months. Uncertainty is always scarier than arithmetic.
- **Allow Clean Grief Without Shame**: Give yourself a bounded window (e.g., 48 hours) to feel angry, sad, or exhausted without firing the "Second Arrow" ([02-CBT-ACT-AND-STOIC-MENTAL-MODELS.md](02-CBT-ACT-AND-STOIC-MENTAL-MODELS.md)). Sleep 8+ hours, walk outdoors in daylight, and tell 1–2 high-trust allies (do not isolate in secret shame).

### Phase 2: Days 4–10 — The Blameless Post-Mortem
Borrow SRE culture's best invention—**the blameless post-mortem**—and write a 1-page private document separating variance from controllable lessons:
- **What percentage was macro/external variance?** (e.g., entire business unit shut down, macro hiring freeze, market-wide multiple compression). Release self-blame here completely.
- **What percentage was a controllable blind spot in my system?** (e.g., stayed too comfortable in a legacy niche, ignored warning signs, lacked position-sizing discipline, neglected communication with stakeholders).
- **What 2 architectural guardrails will prevent a repeat?** Extract the upgrade specification; close the shame file.

### Phase 3: Weeks 2–4 — Minimum Viable Daily Rhythm
Loss of external structure (especially after a layoff or breakup) wrecks circadian rhythms and dopamine faster than the event itself. Install an unbreakable **skeleton schedule**:
- **07:30–08:30**: Fixed wake time, outdoor sunlight, hydration, zero doomscrolling.
- **09:00–12:00**: 3 hours of deep high-leverage rebuilding (interview prep, AI system building, portfolio upgrades).
- **Afternoon**: Outreach, mock interviews, administrative tasks + **45 minutes hard physical training** (metabolizes excess stress hormones and restores BDNF/dopamine).
- **Evening**: Cook real food, connect with people, wind down screen-free by 23:00.

### Phase 4: Month 2+ — Asymmetric Rebuilding & Narrative Integration
Once stabilized, look back at past chapters of your life: almost every skill leap you are proud of today was catalyzed by discomfort or constraint. Frame this transition not as *"how I fell off track,"* but as *"the inflection point where I shed legacy baggage and built my next decade's moat."*

### Destructive Coping vs. High-Agency Recovery Matrix

| Setback Dimension | Destructive Default Response (Extends Outage) | High-Agency Recovery Response (Shortens MTTR) |
| :--- | :--- | :--- |
| **Social Disclosure** | Hiding layoff or loss in secret shame for months; avoiding all friends | Informing 3–5 trusted peers matter-of-factly within 72h; activating referral network without embarrassment |
| **Financial Response** | Refusing to look at bank statements OR panic-taking the first toxic lowball role | Auditing exact monthly burn rate; trimming non-essential fat immediately to buy calm negotiation leverage |
| **Daily Schedule** | Sleeping at 03:00, waking at 11:30, doomscrolling job boards in bed for 8 hours | Protecting 07:30 wake time, morning daylight + training, timeboxed 3–4h deep upskilling/interview blocks |
| **Self-Talk Narrative** | *"I am 32 and washed up; the market is hopeless."* | *"Market liquidity tightened and my old stack commoditized; I have X months of runway to retool deliberately."* |

---

## 4. High-Stakes 30s Decision-Making Frameworks

In your thirties, choices feel heavier: *Should I jump to an AI startup or stay at a stable giant? Should I explore working or living abroad? Should I commit to or leave this relationship? Should I invest time into content creation alongside engineering?*

Analysis paralysis happens when you apply heavyweight deliberation to reversible experiments, or use short-term comfort to decide long-term trajectory.

```html preview title="High-Stakes 30s Decision-Making Frameworks"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>High-Stakes 30s Decision-Making Frameworks</title>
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
    <h1>High-Stakes 30s Decision-Making Frameworks</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1088" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-navigating-30s-pressure-work-and-1-title 03-navigating-30s-pressure-work-and-1-desc">
        <title id="03-navigating-30s-pressure-work-and-1-title">High-Stakes 30s Decision-Making Frameworks</title>
        <desc id="03-navigating-30s-pressure-work-and-1-desc">Architecture diagram for 4. High-Stakes 30s Decision-Making Frameworks illustrating relationships across Major 30s Decision Under Consideration, Is This a Type 1 (Irreversible) or Type 2 (Reversible) Door?, Type 2: Two-W</desc>
        <defs>
          <pattern id="03-navigating-30s-pressure-work-and-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-navigating-30s-pressure-work-and-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-navigating-30s-pressure-work-and-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-navigating-30s-pressure-work-and-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-navigating-30s-pressure-work-and-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-navigating-30s-pressure-work-and-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 480,108 V 125 Q 480,128 483,128 H 483 Q 486,128 486,131 V 172" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-navigating-30s-pressure-work-and-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 451,256 V 268 Q 451,276 443,276 H 352 Q 344,276 344,284 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-navigating-30s-pressure-work-and-1-arrow)"/>
        <path class="dd-line-muted" d="M 348,416 V 441 Q 348,444 351,444 H 351 Q 354,444 354,447 V 512" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-navigating-30s-pressure-work-and-1-arrow)"/>
        <path class="dd-line-muted" d="M 513,256 V 284 Q 513,292 521,292 H 608 Q 616,292 616,300 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-navigating-30s-pressure-work-and-1-arrow)"/>
        <path class="dd-line-muted" d="M 620,424 V 452 Q 620,460 612,460 H 608 Q 600,460 600,468 V 504" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-navigating-30s-pressure-work-and-1-arrow)"/>
        <path class="dd-line-muted" d="M 604,592 V 604 Q 604,612 596,612 H 484 Q 476,612 476,620 V 656" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-navigating-30s-pressure-work-and-1-arrow)"/>
        <path class="dd-line-muted" d="M 472,728 V 740 Q 472,748 480,748 H 482 Q 490,748 490,756 V 792" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-navigating-30s-pressure-work-and-1-arrow)"/>
        <path class="dd-line-muted" d="M 468,880 V 893 Q 468,900 475,900 H 476 Q 483,900 483,907 V 944" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-navigating-30s-pressure-work-and-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,108 V 125 Q 480,128 483,128 H 483 Q 486,128 486,131 V 172"/>
        <rect class="dd-mask" x="348" y="283" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="398" y="292" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REVERSIBLE / CA…</text>
        <rect class="dd-mask" x="516" y="273" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="564" y="282" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HIGH SWITCHING…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Major 30s Decision">
          <rect class="dd-mask" x="396" y="48" width="168" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="48" width="168" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Major 30s Decision</text>
          <text class="dd-txt-muted" x="480" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Under Consideration</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Is This a Type 1 (Irreversible)">
          <rect class="dd-mask" x="384" y="172" width="196" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="384" y="172" width="196" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="392" y="178" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="412" y="187" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="482" y="210" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Is This a Type 1</text>
          <text class="dd-txt-ink" x="482" y="225" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Irreversible)</text>
          <text class="dd-txt-muted" x="482" y="243" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">or Type 2 (Reversible) Door?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Type 2: Two-Way Door, Type 1: One-Way / High-Friction Door">
          <rect class="dd-mask" x="228" y="344" width="232" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="228" y="344" width="232" height="72" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="344" y="370" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Type 2: Two-Way Door</text>
          <text class="dd-txt-muted" x="344" y="388" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Starting a Vlog, Interviewing, Short</text>
          <text class="dd-txt-muted" x="344" y="401" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Trip Abroad, · Learning a New Stack)</text>
          <rect class="dd-mask" x="500" y="336" width="232" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="336" width="232" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="616" y="362" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Type 1: One-Way /</text>
          <text class="dd-txt-ink" x="616" y="377" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">High-Friction Door</text>
          <text class="dd-txt-muted" x="616" y="395" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Marriage, Illiquid Mortgage,</text>
          <text class="dd-txt-muted" x="616" y="408" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Relocating Countries, · Quitting Wit…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Timebox Analysis to 48 Hours, Then Run, Step 1: Zero-Base Sunk Cost Tes">
          <rect class="dd-mask" x="248" y="512" width="196" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="248" y="512" width="196" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="346" y="539" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Timebox Analysis to 48</text>
          <text class="dd-txt-ink" x="346" y="554" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hours, Then Run</text>
          <text class="dd-txt-muted" x="346" y="572" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Low-Cost 30-Day Experiment</text>
          <rect class="dd-mask" x="484" y="504" width="232" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="484" y="504" width="232" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="600" y="530" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 1: Zero-Base Sunk Cost</text>
          <text class="dd-txt-ink" x="600" y="545" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Test</text>
          <text class="dd-txt-muted" x="600" y="563" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(&#x27;If starting fresh today, would I</text>
          <text class="dd-txt-muted" x="600" y="576" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">choose this?&#x27;)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Step 2: 10-10-10 Filter">
          <rect class="dd-mask" x="368" y="656" width="224" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="656" width="224" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="682" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 2: 10-10-10 Filter</text>
          <text class="dd-txt-muted" x="480" y="700" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Impact in 10 Days, 10 Months, 10</text>
          <text class="dd-txt-muted" x="480" y="713" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Years)</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Step 3: Age-80 Regret Minimization">
          <rect class="dd-mask" x="364" y="792" width="232" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="792" width="232" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="818" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 3: Age-80 Regret</text>
          <text class="dd-txt-ink" x="480" y="833" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Minimization</text>
          <text class="dd-txt-muted" x="480" y="851" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Fear of Embarrassment vs. Lifelong</text>
          <text class="dd-txt-muted" x="480" y="864" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">What-If)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Commit Decisively +">
          <rect class="dd-mask" x="380" y="944" width="200" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="380" y="944" width="200" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="970" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Commit Decisively +</text>
          <text class="dd-txt-muted" x="480" y="988" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Define Downside Kill-Criteria</text>
        </g>
        <line class="dd-rule" x1="40" y1="1036" x2="920" y2="1036" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1052" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1064" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1072" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1064" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1072" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="1064" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1072" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Four Precision Filters for Hard Choices

1. **Bezos Type 1 vs. Type 2 Doors**:
   - Most things 32-year-olds agonize over for six months—applying for overseas/remote roles, publishing videos, switching teams, testing a side product—are **Type 2 reversible doors**. If you walk through and dislike the room, you walk back out smarter. Stop demanding 95% certainty for Type 2 moves; decide with 60% data and iterate.
2. **The Zero-Base Sunk Cost Reset**:
   - Ask: *"If I did not already have 4 years invested in this team / asset / relationship, knowing everything I know right now today, would I eagerly opt into it this morning?"* Past years spent are unrecoverable sunk cost (`0` weight in optimal forward allocation).
3. **The 10-10-10 Rule (Suzy Welch)**:
   - How will I feel about making this tough call **10 minutes** from now (probably uncomfortable/anxious), **10 months** from now (relieved and growing), and **10 years** from now (proud I didn't let short-term fear shrink my life)?
4. **Age-80 Regret Minimization Framework**:
   - Psychological studies on end-of-life regret (Bronnie Ware; Thomas Gilovich at Cornell) prove a striking asymmetry: in the short run people regret *errors of action* (stumbling when trying something bold), **but over decades, 80%+ of deep human regret comes from errors of inaction**—living the script other people wrote for you while letting curiosity atrophy.

### Worked Case Study: Running a 32yo Career & Life Fork Through All 4 Filters

**Scenario**: You are 32, earning decent compensation maintaining an internal legacy platform, yet growth has stalled. You are debating whether to spend the next 6 months aggressively preparing for AI/distributed-systems roles (including English-speaking global teams) while starting a personal life/tech vlog—despite fear of rejection and looking awkward online.

| Decision Filter | Output When Applied Coldly |
| :--- | :--- |
| **1. Door Classification** | **100% Type 2 (Two-Way Door)**: Preparing while employed and publishing vlogs has capped downside (`0` lost salary) and uncapped upside. |
| **2. Zero-Base Sunk Cost Check** | *"If hired fresh today, would I choose 3 more years of purely legacy maintenance?"* -> **No.** Comfort is inertia, not strategy. |
| **3. 10-10-10 Horizon** | *10 days*: Awkward rustiness in interviews and camera speaking. *10 months*: Sharper engineering moat + 10 recorded life memories. *10 years*: Compounded compensation and global career mobility. |
| **4. Age-80 Projection** | At 80, zero chance of regretting trying hard at 32; high chance of regretting letting ages 32–37 slip away in passive defensive comfort. |

---

## 5. Building Intrinsic Confidence: The Self-Trust Ledger (底层自信的工程学)

Many people think confidence comes from loud self-praise in a mirror (*"I am amazing!"*). Engineers have built-in bullshit detectors: if you tell yourself *"I am disciplined and unstoppable"* right after hitting snooze four times and scrolling short videos until 2 AM, your subconscious rejects the claim instantly.

**Real confidence is simply self-trust—your empirical reputation with yourself.**

### How Self-Trust Degrades vs. Compounds

Every time you make an internal promise (*"Starting Monday I'll study 2 hours every night, work out 6x/week, and cook every meal"*) and abandon it by Wednesday, you write a **default record** into your internal credit ledger. After fifty broken grandiose plans, when a crisis hits and you say *"I'll figure this out,"* your own nervous system doesn't believe you—triggering chronic anxiety.

### The Non-Zero Floor Protocol (Rebuilding an AAA Self-Trust Rating)

1. **Shrink Promises Until Failure Is Nearly Impossible**:
   - Instead of promising *"90 minutes of interview/AI study every single night"* (which breaks the first time production pages you at 8 PM), set a **Two-Tier Floor/Target Contract**:
     - *Ideal Day Target*: 60–90 minutes deep practice.
     - *Chaos Day Non-Zero Floor*: **15 minutes** (read 1 system design section or review 5 flashcards before bed).
2. **Protect Streak Integrity Over Heroic Spikes**:
   - Keeping a modest 15-minute promise on a brutal, exhausting Tuesday builds **10x more self-trust** than a manic 6-hour Sunday binge followed by two weeks of quitting.
3. **Renegotiate Explicitly, Never Ghost Yourself**:
   - If priorities genuinely change, consciously update the contract in writing (*"Pausing video editing this week due to release crunch; resuming Saturday 10 AM"*). Intentional rescoping preserves self-trust; silent abandonment erodes it.
4. **Keep a Weekly "Done & Survived" Log**:
   - Our brains have a negativity bias ("Velcro for failures, Teflon for wins"). Keep a running `wins.md` file recording hard problems solved, uncomfortable conversations handled cleanly, workouts completed when tired, and promises kept. Reviewing objective evidence of your competence is the fastest antidote to impostor syndrome.

### Copy-Pasteable Quarterly Identity & Self-Trust Audit

Run this 15-minute review once per quarter in 2027 to ensure your self-worth stays diversified and your self-trust compounds:

```markdown
## Quarterly Portfolio Identity & Self-Trust Audit — 2027 Q[_]

### 1. Five-Pillar Health Check (Rate 1-10, Never Let 1 Pillar Monopolize >45%)
- **Portable Engineering Craft & AI Leverage**: ___ / 10 (Key skill compounded: __________)
- **Physical Vitality, Sleep & Nutrition**: ___ / 10 (Training consistency: __________)
- **Personal Creation (Writing / Vlog / Projects)**: ___ / 10 (Artifacts shipped: __________)
- **Deep Relationships & Community**: ___ / 10 (Meaningful 1-on-1s held: __________)
- **Liquid Financial Runway & Autonomy**: ___ / 10 (Months of calm runway: __________)

### 2. Peer-Comparison Hygiene Check
- Which social feed, group chat, or comparison trigger drained my focus this quarter?
- Action to mute, unfollow, or reframe it:

### 3. Next 90-Day Non-Zero Floor Promises (Pick Max 3)
1. [Craft] Ideal: 60m/day | Chaos-Day Floor: 15m/day
2. [Body] Ideal: 4x/wk training | Chaos-Day Floor: 15m walk + pushups
3. [Life] Ideal: 1 edited vlog/month | Chaos-Day Floor: Capture 3 honest 10s clips/week
```

---

## Next Step in the Curriculum

Inner resilience does not exist in a vacuum—our deepest joys and sharpest stressors come from other people. Continue to **[04-RELATIONSHIPS-BOUNDARIES-AND-MEANING.md](04-RELATIONSHIPS-BOUNDARIES-AND-MEANING.md)** to master Nonviolent Communication (NVC), secure attachment, handling Chinese family/parental pressure via Separation of Tasks (课题分离), investing in 30s friendships, and designing weekly rituals that make ordinary adult life feel rich.
