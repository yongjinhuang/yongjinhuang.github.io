# Practical French Foundations for Engineers: Deterministic Phonetics, Cognates & Rabat/Europe Fluency

> **Target Profile**: Zero-background learners who already speak English and Mandarin, and want the highest-ROI path to reading any French menu or sign aloud accurately, navigating Paris, Geneva, or Brussels with poise, and flowing effortlessly through Rabat's bilingual French-Darija cafés, trains, pharmacies, and social circles.

---

## 1. The 40% Free-Vocabulary Hack: Why You Already Know 4,000+ French Words

Starting French from zero as an English-speaking software engineer is **nothing like starting Japanese or Russian from zero**. Because of a single historical event—the **1066 Norman Conquest of England**—French was the official language of England's courts, science, law, cuisine, and literature for three centuries. Over **`10,000` French words were copied directly into English**, making modern English roughly **`40% to 45%` French in vocabulary**!

Even better: your daily engineering vocabulary is almost pure French (`architecture`, `système`, `interface`, `base de données`, `solution`, `optimiser`, `authentification`, `performance`, `mémoire`, `erreur`, `différence`, `préférence`, `impossible`). You do not need to memorize those words from scratch—you only need **8 deterministic suffix transformation rules** and a **phonetic re-compiler**.

### The 8 Lossless English-to-French Lexical Compiler Rules

| Pattern Rule | English Suffix / Form | French Equivalent | Instant Vocabulary Unlocks (Spelled Nearly Identically!) |
| :--- | :--- | :--- | :--- |
| **1. Identical `-tion`** | `-tion` (over `1,200` words!) | **`-tion`** *(feminine: `la`)* | `la réservation`, `l'information`, `la station`, `la situation`, `la connexion`, `l'attention` |
| **2. Abstract `-ty -> -té`** | `-ty` | **`-té`** *(feminine: `la`)* | `la qualité`, `l'université`, `la sécurité`, `la liberté`, `la priorité`, `la spécialité` |
| **3. Adverb `-ly -> -ment`** | `-ly` | **`-ment`** | `exactement`, `normalement`, `absolument`, `directement`, `finalement`, `probablement` |
| **4. Adjective `-ous -> -eux`** | `-ous` | **`-eux`** (m) / **`-euse`** (f) | `curieux`, `sérieux`, `délicieux`, `généreux`, `nerveux`, `dangereux` |
| **5. Technical `-ic -> -ique`** | `-ic` / `-ical` | **`-ique`** | `logique`, `magique`, `automatique`, `romantique`, `pratique`, `la musique`, `électrique` |
| **6. Capable `-able / -ible`** | `-able` / `-ible` | **`-able` / `-ible`** | `possible`, `incroyable` *(incredible)*, `confortable`, `adorable`, `responsable`, `flexible` |
| **7. State `-ance / -ence`** | `-ance` / `-ence` | **`-ance` / `-ence`** *(fem.)* | `la différence`, `l'expérience`, `la préférence`, `l'importance`, `la patience`, `la distance` |
| **8. Circumflex `^` = Deleted `s`** | Old French `s` kept in English! | **`ê / ô / î / û`** | `la forêt` *(forest)*, `l'hôpital` *(hospital)*, `l'hôtel` *(hotel, cf. hostel)*, `l'île` *(island)*, `la fête` *(feast)*, `le coût` *(cost)* |

### Warning: The 6 High-Risk *Faux Amis* (False Friends) to Memorize Today

| French Word | What English Brain Guesses (WRONG!) | True French Meaning | How to Actually Say the English Word in French |
| :--- | :--- | :--- | :--- |
| **`Je suis excité(e)`** | `"I am excited!"` *(Danger: sexual meaning!)* | **Sexually aroused!** *(Never say at dinner!)* | **`J'ai trop hâte !`** *(I can't wait!)* or **`Je suis super content !`** |
| **`actuellement`** | `"actually"` | **Currently / Right now** | `"Actually"` = **`en fait`** *(used in every 3rd sentence!)* |
| **`attendre`** | `"to attend"` | **To wait for** (`Attends !` = Wait!) | `"To attend"` = **`assister à`** (`assister à une réunion`) |
| **`la librairie`** | `"the library"` | **The bookstore** | `"The library"` = **`la bibliothèque`** |
| **`sensible`** | `"sensible / logical"` | **Sensitive / Emotional** | `"Sensible / Reasonable"` = **`raisonnable`** |
| **`le préservatif`** | `"food preservative"` | **Condom!** *(Classic pharmacy trap)* | `"Food preservative"` = **`le conservateur`** |

---

## 2. Deterministic French Pronunciation: Compiling Spelling to Sound

English spelling is notoriously non-deterministic (`though`, `through`, `rough`, `thought` map `ough` to 4 unrelated sounds). **French spelling-to-sound is `95%` deterministic.** Once you load five clean phonetic rules into RAM, you can pronounce virtually any French word on a Paris boulevard or Rabat menu accurately on sight.

```html preview title="Deterministic French Pronunciation: Compiling Spelling"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Deterministic French Pronunciation: Compiling Spelling</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Steps · Sciences And Arts</p>
    <h1>Deterministic French Pronunciation: Compiling Spelling</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-practical-french-foundations-for-0-title 02-practical-french-foundations-for-0-desc">
        <title id="02-practical-french-foundations-for-0-title">Deterministic French Pronunciation: Compiling Spelling</title>
        <desc id="02-practical-french-foundations-for-0-desc">Steps diagram for 2. Deterministic French Pronunciation: Compiling Spelling illustrating relationships across Input Written French Phrase Example: Vous avez un grand café chaud, Rule 1: Compile Vowel Digraphs ou to oo, a</desc>
        <defs>
          <pattern id="02-practical-french-foundations-for-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-practical-french-foundations-for-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-practical-french-foundations-for-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-practical-french-foundations-for-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-practical-french-foundations-for-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-practical-french-foundations-for-0-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="88" y="188" width="184" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="272" y="188" width="184" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-store" data-role="rail" data-step="3" data-index="3" x="456" y="188" width="184" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="4" data-index="4" data-focal="true" x="640" y="188" width="184" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="640" y1="188" x2="824" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="640" y1="236" x2="824" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="5" data-index="5" x="824" y="188" width="184" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="6" data-index="6" x="1008" y="188" width="184" height="48" fill="rgba(45,49,66,0.09)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Input Written French…">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="180" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="180" y1="128" x2="180" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="180" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="180" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="168" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="180" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Input Written French…</text>
          <text class="dd-txt-muted" x="180" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Example: Vous avez un grand</text>
          <text class="dd-txt-muted" x="180" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">café chaud</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Rule 1: Compile Vowel…">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="364" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="364" y1="128" x2="364" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="364" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="364" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="352" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="364" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rule 1: Compile Vowel…</text>
          <text class="dd-txt-muted" x="364" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ou to oo, au to oh, é to</text>
          <text class="dd-txt-muted" x="364" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">crisp ay</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Rule 2: Check Syllabl…">
          <text class="dd-txt-muted" data-role="number" data-step="3" x="548" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-muted" x1="548" y1="128" x2="548" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="548" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="3" cx="548" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="536" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-ink" x="548" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rule 2: Check Syllabl…</text>
          <text class="dd-txt-muted" x="548" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">un and grand resonate</text>
          <text class="dd-txt-muted" x="548" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">through nose without tongue…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Rule 3: Apply CaReFuL…">
          <text class="dd-txt-accent" data-role="number" data-step="4" x="732" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-accent" x1="732" y1="128" x2="732" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="732" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="4" data-focal="true" cx="732" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="720" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-accent" x="732" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rule 3: Apply CaReFuL…</text>
          <text class="dd-txt-muted" x="732" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Drop final s, d, t unless C,</text>
          <text class="dd-txt-muted" x="732" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">R, F, L or followed by e</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Rule 4: Link Vowel Co…">
          <text class="dd-txt-muted" data-role="number" data-step="5" x="916" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">05</text>
          <line class="dd-line-muted" x1="916" y1="128" x2="916" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="916" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="5" cx="916" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="904" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a12 12 0 0 0 8.5 3a12 12 0 0 1 -8.5 15a12 12 0 0 1 -8.5 -15a12 12 0 0 0 8.5 -3" /><path d="M11 11a1 1 0 1 0 2 0a1 1 0 1 0 -2 0" /><path d="M12 12l0 2.5" /></svg>
          <text class="dd-txt-ink" x="916" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rule 4: Link Vowel Co…</text>
          <text class="dd-txt-muted" x="916" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Vous_avez becomes voo-za-vay</text>
          <text class="dd-txt-muted" x="916" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">on one smooth breath</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Rule 5: Gentle Phrase…">
          <text class="dd-txt-muted" data-role="number" data-step="6" x="1100" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">06</text>
          <line class="dd-line-muted" x1="1100" y1="128" x2="1100" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="1100" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="6" cx="1100" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="1088" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6.657 18c-2.572 0 -4.657 -2.007 -4.657 -4.483c0 -2.475 2.085 -4.482 4.657 -4.482c.393 -1.762 1.794 -3.2 3.675 -3.773c1.88 -.572 3.956 -.193 5.444 1c1.488 1.19 2.162 3.007 1.77 4.769h.99c1.913 0 3.464 1.56 3.464 3.486c0 1.927 -1.551 3.487 -3.465 3.487h-11.878" /></svg>
          <text class="dd-txt-ink" x="1100" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rule 5: Gentle Phrase…</text>
          <text class="dd-txt-muted" x="1100" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Even syllables landing</text>
          <text class="dd-txt-muted" x="1100" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">softly on final syllable ch…</text>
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

### Rule 1: Silent Final Consonants & The `CaReFuL` Exception

- **Default Rule**: Consonant letters at the very end of a French word (`-s`, `-t`, `-d`, `-x`, `-z`, `-p`, `-g`) are **100% SILENT**:
  - `Paris` -> **`pa-ree`**; `petit` -> **`puh-tee`**; `beaucoup` -> **`bo-koo`**; `froid` *(cold)* -> **`frwa`**; `prix` *(price)* -> **`pree`**.
- **The `CaReFuL` Exception**: Final **`C`**, **`R`**, **`F`**, and **`L`** are **USUALLY PRONOUNCED** (except `-er` verb endings like `parler` -> `par-lay`):
  - `le parc` -> **`park`**; `bonjour` -> **`bon-zhoor`**; `actif` -> **`ak-teef`**; `l'hôtel` -> **`lo-tel`**.
- **The Wake-Up `-e` Switch**: Adding a feminine `-e` at the end stays silent itself, **but wakes up the sleeping consonant right before it**:
  - Masc. `petit` (**`puh-tee`**) -> Fem. `petite` (**`puh-teet`**); Masc. `grand` (**`grahn`**) -> Fem. `grande` (**`grahnd`**); Masc. `français` (**`frahn-seh`**) -> Fem. `française` (**`frahn-sehz`**).

### Rule 2: Deterministic Vowel & Consonant Digraph Table (With Your Mandarin Superpower!)

| French Spelling | IPA | Exact Mouth Instruction & Native Shortcut | High-Frequency Examples |
| :--- | :---: | :--- | :--- |
| **`ou` / `où`** | `/u/` | Pure tight **"oo"** (`boot` with rounded lips) | `bonjour`, `vous`, `tout` *(all)*, `où` *(where)* |
| **`u`** *(alone)* | `/y/` | **Mandarin Superpower**: Identical to Pinyin **`ü`** in **`鱼 yú`** / **`去 qù`**! Say `"ee"` then round lips tight | `tu` *(you)*, `la rue` *(street)*, `super`, `bien sûr` *(of course)* |
| **`oi`** | `/wa/` | Crisp **"wah"** (like Mandarin `蛙 wā`) | `moi` *(me)*, `toi`, `bonsoir` *(good evening)*, `trois` *(3)* |
| **`au` / `eau`** | `/o/` | Pure rounded **"oh"** (never glide into `"oh-oo"`!) | `l'eau` *(water = **`lo`**!)*, `beau` *(beautiful = **`bo`**)*, `chaud` *(hot)* |
| **`é` / `-er` / `-ez`** | `/e/` | Crisp, smiling **"ay"** (no `"ee"` tail) | `un café`, `manger` *(to eat)*, `allez` *(go)*, `enchanté` |
| **`è` / `ê` / `ai` / `ei`** | `/ɛ/` | Open **"eh"** as in `bed` | `très` *(very)*, `le lait` *(milk = **`leh`**)*, `la fête`, `merci` |
| **`eu` / `œu`** | `/ø/` | Say `"eh"` (`bed`) while rounding your lips forward | `un peu` *(a little)*, `deux` *(2)*, `le cœur` *(heart)*, `je veux` |
| **`ch`** | `/ʃ/` | Always soft **"sh"** as in `shoe` (**never** English `"tch"`!) | `chaud` (**`sho`**), `le chat` *(cat = **`shah`**)*, `dimanche` |
| **`qu`** | `/k/` | Always plain **"k"** (**never** `"kw"`!): drop the `u` completely | `quatre` (**`katr`**), `qui` (**`kee`**), `quoi` (**`kwa`**), `quel` (**`kel`**) |
| **`gn`** | `/ɲ/` | Soft **"ny"** as in `canyon` | `la montagne`, `magnifique` (**`ma-nyee-feek`**) |
| **`h`** | — | **100% Silent Always**—pretend the letter does not exist | `l'hôtel` (**`lo-tel`**), `habiter` (**`a-bee-tay`**), `l'heure` (**`luhr`**) |

### Rule 3: The 3 Nasal Vowels + Liaison + Soft Throat `R`

1. **The 3 Nasal Vowels (`an/en`, `on`, `in/ain`)**: Whenever `n` or `m` ends a syllable (`bon`, `sans`, `vin`, `temps`), **do NOT lift your tongue tip to touch the roof of your mouth**! Keep your tongue flat on the floor of your mouth and let air resonate simultaneously through nose and mouth:
   - **`on / om` (`/ɔ̃/`)**: Nasalized `"oh"` -> `bon`, `non`, `pardon`, `combien`.
   - **`an / en / am / em` (`/ɑ̃/`)**: Nasalized open `"ah"` -> `sans` *(without)*, `dans` *(in)*, `le temps` *(time/weather)*, `en France`.
   - **`in / ain / ein / im` (`/ɛ̃/`)**: Nasalized `"eh"` -> `le vin` *(wine)*, `le pain` *(bread)*, `demain` *(tomorrow)*, `important`.
   - **De-Nasalization Switch**: If that `n/m` is followed by a vowel or doubled (`nn/mm`), nasalization turns OFF and you pronounce a normal `n`: `bon` (**`bohn`**) -> `bonne` (**`bun`**); `vin` -> `vinaigre`!
2. **Elision & Liaison (Why French Sounds Like One Liquid Word)**:
   - **Elision**: `je / le / la / de / ne / que` drop their vowel before another vowel: `je aime` -> **`j'aime`**; `le ami` -> **`l'ami`**; `ce est` -> **`c'est`**.
   - **Liaison**: Normally silent `-s / -x` wakes up as **`/z/`** before a vowel (`les_amis` -> **`lay-za-mee`**; `vous_avez` -> **`voo-za-vay`**; `deux_euros` -> **`duh-zuh-ro`**), and `-n` links across (`un_ami` -> **`uh-na-mee`**).
3. **The Effortless French `R` (`/ʁ/`)**: Keep your **tongue tip glued gently behind your bottom front teeth**! Never curl your tongue back like American `r`. Instead, lightly vibrate the back of your throat—like the soft friction of Mandarin **`喝 hē`** with vocal cords turned on (`merci`, `Rabat`, `très`).

---

## 3. Real Spoken French vs. Textbook French + The 6-Frame Grammar Engine

Textbooks teach 19th-century literary French (`"Nous ne savons pas"`). On the streets of Paris, Lyon, or Rabat, native speakers use three universal shortcuts and six conversational glue words:

- **Shortcut 1 — `On` Replaces `Nous` (`95%` of Spoken "We")**: Nobody says `"Nous allons au café"` among friends/family—everyone says **`"On va au café !"`** (`On` uses the super-simple singular `il/elle` verb form!).
- **Shortcut 2 — Spoken Negation Drops `ne`**: Written `Je ne sais pas` -> Spoken **`Je sais pas`** (or fast **`Chais pas`**); Written `Ce n'est pas grave` -> Spoken **`C'est pas grave`** *(No big deal)*.
- **Shortcut 3 — Fast Contractions & Glue**: `Tu as` -> **`T'as`** (`T'as faim ?` = Hungry?); `Il y a` -> **`Y'a`** (`Y'a du monde` = It's crowded). Sprinkle **`En fait`** *(Actually)*, **`Du coup`** *(So / As a result)*, **`Carrément !`** *(Totally / Definitely!)*, and **`Pas de souci`** *(No worries)*.

### The 6 Lego Verb Frames (Express Past, Present & Future Without Verb Tables!)

Master these **6 starter frames** + any base dictionary verb (`manger` = eat, `prendre` = take/order, `partir` = leave, `voir` = see, `payer` = pay, `aller` = go), and you bypass months of conjugation drills:

| Lego Frame | Pronunciation | Meaning & Power | Plug-and-Play Real Examples |
| :--- | :--- | :--- | :--- |
| **`Je voudrais + [noun / verb]`** | `zhuh voo-dreh` | **I would like...** *(Universal polite gold)* | `Je voudrais un café allongé.` / `Je voudrais réserver une table.` |
| **`Je vais / On va + [verb]`** | `zhuh veh / ohn vah` | **I'm going to / Let's...** *(100% of future!)* | `Je vais prendre le tajine.` *(I'll have the tagine.)* / `On va partir.` |
| **`Je peux / On peut + [verb] ?`** | `zhuh puh / ohn puh` | **Can I / Could we...?** | `On peut s'asseoir en terrasse ?` / `Je peux payer par carte ?` |
| **`Il faut + [verb]`** | `eel fo` | **We need to / Have to...** | `Il faut acheter un billet.` *(We need to buy a ticket.)* |
| **`Je viens de + [verb]`** | `zhuh vyehn duh` | **I just [did X]!** *(Instant recent past)* | `Je viens d'arriver à Rabat !` *(I just arrived in Rabat!)* |
| **`J'ai + [past token]`** | `zheh ...` | **I did / ate / saw...** (`pris / vu / mangé / adoré`) | `J'ai adoré ce plat !` *(I loved this dish!)* / `J'ai pas compris.` |

### Two Rapid Lookup Cheats: 85%-Accurate Noun Gender & Base-20 French Numbers

1. **Predict `le` (masc.) vs. `la` (fem.) From the Word's Suffix (Never Memorize Blindly)**:
   - **Almost Always Feminine (`la` / `une`)**: `-tion` (`la station`), `-té` (`la liberté`), `-ure` (`la voiture` = car, `la nature`), `-ette` (`la baguette`), `-ance / -ence` (`la différence`).
   - **Almost Always Masculine (`le` / `un`)**: `-ment` (`le bâtiment`, `le paiement`), `-age` (`le voyage`, `le fromage` — *only major exception: `la plage` = beach, `la page`*), `-eau` (`le château`, `le gâteau` — *exception: `l'eau`*), `-isme`, and borrowed English words (`le week-end`, `le parking`, `le café`).
2. **Surviving French Prices & Train Announcements (`Base-20` Arithmetic Above `69`)**:
   - Standard `1–10`: `un (1)`, `deux (2)`, `trois (3)`, `quatre (4)`, `cinq (5)`, `six (6)`, `sept (7 — silent p: "set"!)`, `huit (8 — "weet")`, `neuf (9)`, `dix (10 — "dees")`.
   - Tens `20–60`: `vingt (20 — "vehn")`, `trente (30)`, `quarante (40)`, `cinquante (50)`, `soixante (60)`.
   - **The Celtic Vigesimal Quirk (`70, 80, 90`)**: French switches to `base-20` arithmetic at `70`!
     - **`70`** = `soixante-dix` ($60 + 10$); **`75`** = `soixante-quinze` ($60 + 15$).
     - **`80`** = `quatre-vingts` ($4 \times 20$); **`85`** = `quatre-vingt-cinq` ($4 \times 20 + 5$).
     - **`90`** = `quatre-vingt-dix` ($4 \times 20 + 10$); **`99`** = `quatre-vingt-dix-neuf` ($4 \times 20 + 19$); **`100`** = `cent` (`sahn`). *(Fun fact: in Switzerland and Belgium, speakers sensibly say `septante (70)` and `nonante (90)`, while France and Morocco use the `base-20` forms above!)*

---

## 4. The 50 Core Survival, Café, Rabat & Social Patterns

In France and Francophone settings, **one cultural law overrides everything else**: **NEVER** launch into a question, order, or request without saying **`Bonjour`** (daytime) or **`Bonsoir`** (after 6 PM) first! Skipping `Bonjour`—even to ask `"Excuse me, where is platform 2?"`—feels to French ears like walking into someone's house without knocking.

```html preview title="The 50 Core Survival, Café, Rabat & Social Patterns"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The 50 Core Survival, Café, Rabat &amp; Social Patterns</title>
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
    <p class="eyebrow">Sequence · Sciences And Arts</p>
    <h1>The 50 Core Survival, Café, Rabat &amp; Social Patterns</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 468" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-practical-french-foundations-for-1-title 02-practical-french-foundations-for-1-desc">
        <title id="02-practical-french-foundations-for-1-title">The 50 Core Survival, Café, Rabat &amp; Social Patterns</title>
        <desc id="02-practical-french-foundations-for-1-desc">Sequence diagram for 4. The 50 Core Survival, Café, Rabat &amp; Social Patterns illustrating relationships across You (Polite Opening Protocol), Barista, Shopkeeper, or Agent.</desc>
        <defs>
          <pattern id="02-practical-french-foundations-for-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-practical-french-foundations-for-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-practical-french-foundations-for-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-practical-french-foundations-for-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-practical-french-foundations-for-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-practical-french-foundations-for-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="344" y1="108" x2="344" y2="392" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="566" y1="108" x2="566" y2="392" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: You to Barista, Shopkeeper, or Agent">
          <line class="dd-line-link" x1="344" y1="152" x2="566" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-practical-french-foundations-for-1-arrow-link)"/>
          <rect class="dd-mask" x="401" y="133" width="108" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="455" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BONJOUR MONSIEUR…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Barista, Shopkeeper, or Agent to You">
          <line class="dd-line-muted" x1="566" y1="200" x2="344" y2="200" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-practical-french-foundations-for-1-arrow)"/>
          <rect class="dd-mask" x="393" y="181" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="455" y="190" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BONJOUR ! JE VOUS É…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: You to Barista, Shopkeeper, or Agent">
          <line class="dd-line-link" x1="344" y1="248" x2="566" y2="248" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-practical-french-foundations-for-1-arrow-link)"/>
          <rect class="dd-mask" x="393" y="229" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="455" y="238" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">EXCUSEZ-MOI, JE VAI…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Barista, Shopkeeper, or Agent to You">
          <line class="dd-line-accent" x1="566" y1="296" x2="344" y2="296" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-practical-french-foundations-for-1-arrow-accent)"/>
          <rect class="dd-mask" x="393" y="277" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="455" y="286" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BIEN SÛR ! SUR PLAC…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: You to Barista, Shopkeeper, or Agent">
          <line class="dd-line-link" x1="344" y1="344" x2="566" y2="344" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-practical-french-foundations-for-1-arrow-link)"/>
          <rect class="dd-mask" x="393" y="325" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="455" y="334" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SUR PLACE, MERCI BE…</text>
        </g>
        <rect class="dd-mask" x="264" y="32" width="160" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="264" y="32" width="160" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="272" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="288" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="344" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">You</text>
        <text class="dd-txt-muted" x="344" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Polite Opening Protocol</text>
        <rect class="dd-mask" x="480" y="32" width="172" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="480" y="32" width="172" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="488" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="502" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
        <text class="dd-txt-ink" x="566" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Barista, Shopkeeper,</text>
        <text class="dd-txt-ink" x="566" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">or Agent</text>
        <line class="dd-rule" x1="40" y1="416" x2="920" y2="416" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="432" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="448" x2="68" y2="448" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#02-practical-french-foundations-for-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="451" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="448" x2="212" y2="448" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#02-practical-french-foundations-for-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="451" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="448" x2="352" y2="448" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-practical-french-foundations-for-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="451" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

### A. The Politeness Shield & Everyday Openers (`#01–#12`)

| # | French Pattern | Phonetic Guide | Real-Life Meaning & Context (`vous` = polite/stranger; `tu` = friend/family) |
| :---: | :--- | :--- | :--- |
| **01** | **`Bonjour ! / Bonsoir !`** | `bohn-zhoor / bohn-swahr` | Mandatory human handshake before *every* shop, taxi, elevator, or counter chat |
| **02** | **`Excusez-moi de vous déranger...`** | `ex-kü-zay mwa duh voo day-rahn-zhay` | `"Sorry to bother you..."` — magically unlocks helpfulness from any stranger |
| **03** | **`S'il vous plaît` / `S'il te plaît`** | `seel voo pleh / seel tuh pleh` | Please (formal/plural vs. close friend/partner) |
| **04** | **`Merci beaucoup !` -> `Je vous en prie`** | `mehr-see bo-koo -> zhuh voo-zahn pree` | Thank you very much! -> You're very welcome (polite reply; casual: **`De rien`**) |
| **05** | **`Pardon !`** | `par-dohn` | Excuse me (squeezing past people on the metro/street, or `"Sorry, what?"`) |
| **06** | **`Comment ça va ?` -> `Ça va super, et toi ?`** | `koh-mahn sa va -> sa va sü-pehr, ay twa` | How's it going? -> Going great, and you? |
| **07** | **`Enchanté !`** | `ahn-shahn-tay` | Nice to meet you! (Warm, classy, universal—used in both formal and casual intros) |
| **08** | **`C'est pas grave / Pas de souci !`** | `seh pa grahv / pa duh soo-see` | No big deal / No worries at all! |
| **09** | **`D'accord !` / `Ça marche !`** | `da-kor / sa marsh` | Got it / Sounds good! (*`D'accord`* & *`Ça marche`* are used non-stop in Rabat!) |
| **10** | **`Bien sûr !` / `Avec plaisir !`** | `byehn sür / a-vek pleh-zeer` | Of course! / With pleasure! |
| **11** | **`Bonne journée !` / `Bonne soirée !`** | `bun zhoor-nay / bun swah-ray` | Have a lovely day / evening! (Always drop this as you walk out of any shop/café) |
| **12** | **`À tout à l'heure !` / `À demain !`** | `ah too-ta luhr / ah duh-mehn` | See you later today! / See you tomorrow! |

### B. Café, Bakery, Restaurant & Rabat Terrace Mastery (`#13–#26`)

| # | French Pattern | Phonetic Guide | Real-Life Meaning & Ordering Pro-Tip |
| :---: | :--- | :--- | :--- |
| **13** | **`Une table pour deux, s'il vous plaît.`** | `ün tabl poor duh, seel voo pleh` | A table for two, please (`en terrasse` = outside; `à l'intérieur` = inside) |
| **14** | **`On peut voir la carte ?`** | `ohn puh vwahr la kart` | Could we see the menu? (*Note*: `le menu` means fixed-price set meal; `la carte` = full menu!) |
| **15** | **`Un café` vs. `Un café allongé`** | `uhn ka-fay / ka-fay a-lohn-zhay` | Warning: ordering `"un café"` brings a tiny strong espresso shot! Ask for **`allongé`** for an Americano |
| **16** | **`Un café crème` / `Un thé à la menthe`** | `ka-fay krem / tay a la mahnt` | Espresso with steamed milk / Moroccan fresh mint tea |
| **17** | **`Je vais prendre...`** | `zhuh veh prahndr...` | `"I'll have..."` — the #1 native restaurant ordering phrase (never say `"Je veux"` = I want!) |
| **18** | **`Qu'est-ce que vous me conseillez ?`** | `kes-kuh voo muh kohn-seh-yay` | What do you recommend? |
| **19** | **`Sur place ou à emporter ?`** | `sür plas oo a ahm-por-tay` | For here or to go? (Every bakery/coffee counter will ask you this!) |
| **20** | **`Une carafe d'eau, s'il vous plaît.`** | `ün ka-raf do, seel voo pleh` | Free tap water pitcher in France! (*In Morocco, ask for bottled mineral water*: **`Une bouteille d'eau minérale plate`**, e.g., *Sidi Ali*, or sparkling *Oulmès*!) |
| **21** | **`Sans sucre / Peu sucré, s'il vous plaît.`** | `sahn sükr / puh sü-kray` | Without sugar / Lightly sweetened, please (essential for mint tea or juice!) |
| **22** | **`C'était vraiment délicieux !`** | `seh-teh vreh-mahn day-lee-syuh` | That was truly delicious! |
| **23** | **`L'addition, s'il vous plaît.`** | `la-dee-syohn, seel voo pleh` | The check, please (servers will never bring the bill until you ask—sitting is never rushed!) |
| **24** | **`Je peux payer par carte / sans contact ?`** | `zhuh puh peh-yay par kart / sahn kohn-takt` | Can I pay by card / Apple Pay tap? (Note: keep cash `MAD` handy for small Rabat cafés/taxis) |
| **25** | **`Gardez la monnaie, merci !`** | `gar-day la moh-neh, mehr-see` | Keep the change, thank you! |
| **26** | **`Santé !` / `Bon appétit !`** | `sahn-tay / bohn-na-pay-tee` | Cheers! / Enjoy your meal! |

### C. Rabat/Europe Rail (*ONCF Al Boraq*), Pharmacy & Navigation (`#27–#38`)

| # | French Pattern | Phonetic Guide | Real-Life Meaning & Context |
| :---: | :--- | :--- | :--- |
| **27** | **`Où se trouve... ?` / `Où sont les toilettes ?`** | `oo suh troov / oo sohn lay twa-let` | Where is...? / Where are the restrooms? |
| **28** | **`Un billet aller-retour pour Rabat-Agdal.`** | `uhn bee-yeh a-lay ruh-toor...` | A round-trip ticket to Rabat-Agdal (*`aller simple`* = one-way; works on *Al Boraq* & *SNCF*) |
| **29** | **`C'est sur quelle voie / quel quai ?`** | `seh sür kel vwa / kel kay` | Which track / platform is it on? |
| **30** | **`C'est loin à pied ?`** | `seh lwehn a pyay` | Is it far on foot? (`Tout droit` = straight; `à droite` = right; `à gauche` = left) |
| **31** | **`Combien ça coûte ?` / `C'est combien ?`** | `kohm-byehn sa koot / seh kohm-byehn` | How much does that cost? / How much is it? |
| **32** | **`Je regarde juste, merci !`** | `zhuh ruh-gard zhüst, mehr-see` | I'm just browsing, thank you! |
| **33** | **`Vous avez quelque chose pour le mal de tête / l'estomac ?`** | `voo-za-vay kel-kuh shoz poor...` | Do you have something for a headache / stomach? (*Moroccan & French pharmacists are clinical pros—ask the green-cross `Pharmacie` first for minor ailments!*) |
| **34** | **`J'ai une réservation au nom de...`** | `zheh ün ray-zehr-va-syohn o nohn duh` | I have a reservation under the name... |
| **35** | **`Quel est le mot de passe du Wi-Fi ?`** | `kel eh luh mo duh pas dü wee-fee` | What's the Wi-Fi password? (Pronounced **`wee-fee`** in French!) |
| **36** | **`Mon téléphone n'a plus de batterie.`** | `mohn tay-lay-fon na plü duh ba-tree` | My phone battery is dead (`un chargeur` = a charger) |
| **37** | **`Vous parlez anglais ?`** | `voo par-lay ahn-gleh` | Do you speak English? (Always ask *after* `Bonjour, excusez-moi`!) |
| **38** | **`Pouvez-vous l'écrire, s'il vous plaît ?`** | `poo-vay voo lay-kreer, seel voo pleh` | Could you write it down, please? |

### D. Warm Social, Family & Partner-World Connection (`#39–#50`)

| # | French Pattern | Phonetic Guide | Real-Life Meaning & Emotional Nuance |
| :---: | :--- | :--- | :--- |
| **39** | **`J'apprends le français petit à petit.`** | `zha-prahn luh frahn-seh puh-tee-ta puh-tee` | I'm learning French little by little (instantly wins smiles and patience!) |
| **40** | **`Tu peux parler un peu plus lentement ?`** | `tü puh par-lay uhn puh plü lahnt-mahn` | Could you speak a tiny bit slower? |
| **41** | **`Comment on dit [...] en français ?`** | `koh-mahn ohn dee [...] ahn frahn-seh` | How do you say [...] in French? |
| **42** | **`C'est super gentil de ta / votre part !`** | `seh sü-pehr zhahn-tee duh ta / votr par` | That is so kind of you! (*Note*: `gentil` has a silent `l` -> **`zhahn-tee`**!) |
| **43** | **`J'adore cet endroit / cette ville !`** | `zha-dor set ahn-drwa / set veel` | I love this place / this city! (Rabat's ocean breeze, Oudayas kasbah, cafés) |
| **44** | **`J'ai trop hâte !`** | `zheh tro aht` | I'm so excited / I can't wait! (Your safe, idiomatic replacement for `"I'm excited!"`) |
| **45** | **`Ça me fait super plaisir d'être ici.`** | `sa muh feh sü-pehr pleh-zeer detr ee-see` | It makes me so happy to be here! (Warm line when welcomed into someone's home) |
| **46** | **`C'est magnifique / génial / incroyable !`** | `ma-nyee-feek / zhay-nyal / ehn-krwa-yabl` | That's gorgeous / awesome / incredible! |
| **47** | **`Qu'est-ce que tu en penses ?`** | `kes-kuh tü ahn pahns` | What do you think about it? |
| **48** | **`Franchement, tout à fait d'accord.`** | `frahnsh-mahn, too-ta feh da-kor` | Honestly, I completely agree. |
| **49** | **`Tu me manques !`** | `tü muh mahnk` | **I miss you!** *(Literally "You are missing from me"—note the reversed subject-object!)* |
| **50** | **`Merci pour l'accueil chaleureux !`** | `mehr-see poor la-kuhy sha-luh-ruh` | Thank you for the warm welcome! |

---

## 5. Paris French vs. Rabat French & Your 10-Minute Practice Loop

When you travel between Europe and Morocco, you will notice a pleasant acoustic bonus: **educated Rabat French is often easier for learners to catch than fast Parisian street slang!**

- **Parisian Youth Slang (*Verlan*)**: Young Parisians sometimes invert syllables backwards (`bizarre -> zarbi`, `fou` [crazy] -> `ouf`, `louche` [shady] -> `chelou`, `femme -> meuf`). Know them passively so Netflix shows (*Call My Agent / Dix pour cent*, *Lupin*) make sense, no need to force them yourself.
- **Rabat & Casablanca Bilingual Rhythm**: Moroccan French speaks with clear, melodic vowels and naturally weaves warm Darija punctuation right into French sentences (`"Ça marche, on se voit demain inshallah !"`, `"Hamdullah, tout s'est bien passé"`, `"Yallah, on y va !"`).
- **Your `Tue & Thu` 20-Minute French Loop**:
  1. **Ear Input (`8 min`)**: Watch half an episode of *Easy French* (street interviews with dual FR/EN subtitles) or listen to *InnerFrench* podcast (clear, intelligent topics spoken at comfortable `B1` cadence).
  2. **Read-Aloud Compiler Check (`6 min`)**: Pick 6 sentences, apply the `CaReFuL` + Nasal + Liaison pipeline out loud, then play native audio to verify zero visual English bugs crept in.
  3. **Live Café / Social Island Drill (`6 min`)**: Speak 5 patterns from Section 4 (`Je vais prendre...`, `On peut s'asseoir en terrasse ?`, `J'ai trop hâte !`) out loud at natural conversational speed.

Next, step into the language of warmth, humor, and family belonging in Morocco: **[03-CONVERSATIONAL-MOROCCAN-DARIJA-WARMTH.md](03-CONVERSATIONAL-MOROCCAN-DARIJA-WARMTH.md)**.
