# Internationalization

## What Is It?

Internationalization (i18n) is making your app work for people around the world — different languages, currencies, date formats, number formats, text directions, and cultural conventions. Localization (l10n) is the actual work of adapting for a specific locale (translating text, formatting dates for Germany, etc.). As a developer, i18n is building the infrastructure that makes localization possible. You're creating the framework; translators fill in the content.

## Why Should You Care?

Going global is a business growth strategy, and developers make it possible or impossible. If your app hardcodes English strings, American date formats, and USD prices into the code, adding another language means rewriting huge chunks of the app. If you plan for i18n from the start, adding a new language is mostly a translation exercise. Even if your app is English-only today, building with i18n patterns saves enormous pain later.

## How It Works (The Business Flow)

### Text Translation

The core of i18n — all user-facing text comes from translation files, not hardcoded strings.

```
// WRONG: Hardcoded
<h1>Welcome back!</h1>

// RIGHT: Translation key
<h1>{t('welcome_back')}</h1>
```

Translation files:

```json
// en.json
{ "welcome_back": "Welcome back!" }

// zh.json
{ "welcome_back": "欢迎回来！" }

// de.json
{ "welcome_back": "Willkommen zurück!" }
```

### Locale Detection & Selection

How the app decides which language to show:

1. **URL-based**: `/en/about`, `/zh/about` — language in the URL path
2. **Subdomain**: `en.yourapp.com`, `zh.yourapp.com`
3. **Browser preference**: Read the `Accept-Language` header
4. **User setting**: User picks their language in profile settings
5. **Cookie/Storage**: Remember the user's last choice

Priority usually goes: User setting > URL > Cookie > Browser > Default.

### Date, Time, and Number Formatting

These vary wildly by locale:

| Format   | US (en-US) | Germany (de-DE) | China (zh-CN) | Japan (ja-JP) |
| -------- | ---------- | --------------- | ------------- | ------------- |
| Date     | 03/01/2026 | 01.03.2026      | 2026/03/01    | 2026年3月1日  |
| Number   | 1,234.56   | 1.234,56        | 1,234.56      | 1,234.56      |
| Currency | $1,234.56  | 1.234,56 €      | ¥1,234.56     | ¥1,234        |
| Time     | 3:30 PM    | 15:30           | 15:30         | 15:30         |

Use the `Intl` API (built into JavaScript) to format these correctly.

### Currency Handling

Currency is NOT just "add a dollar sign":

1. Store amounts in the smallest unit (cents) as integers — never floats
2. Store the currency code alongside the amount (USD, EUR, CNY)
3. Display using the locale's formatting rules
4. Exchange rates are external data — fetch from a service (Open Exchange Rates, fixer.io)
5. Currency conversion should happen server-side with clearly stated rates

### Pluralization

Different languages have different plural rules:

- **English**: 1 item, 2 items (2 forms)
- **Chinese**: 1 个项目 (1 form — no plural distinction)
- **Arabic**: 0 items, 1 item, 2 items, few items, many items, other items (6 forms!)

Your i18n library must handle this. ICU MessageFormat is the standard:

```
{count, plural, =0 {No items} one {1 item} other {{count} items}}
```

### Right-to-Left (RTL) Languages

Arabic, Hebrew, Farsi, and Urdu are written right-to-left. This affects:

- Text alignment flips
- Layout mirrors (sidebar on the right, back buttons on the right)
- Icons may need to flip (directional arrows)
- CSS uses `direction: rtl` and logical properties (`margin-inline-start` instead of `margin-left`)

## Key Terms You'll Hear

| Term                    | What It Means                                                                                             |
| ----------------------- | --------------------------------------------------------------------------------------------------------- |
| **i18n**                | Internationalization — building the system to support multiple locales                                    |
| **l10n**                | Localization — adapting the product for a specific locale                                                 |
| **Locale**              | A combination of language + region (en-US, zh-CN, pt-BR). Determines formatting rules                     |
| **Translation Key**     | An identifier that maps to translated text (e.g., `welcome_back`)                                         |
| **Translation File**    | A file (JSON, YAML, PO) containing all translations for a locale                                          |
| **ICU MessageFormat**   | A standard for handling complex translation patterns (plurals, gender, select)                            |
| **RTL**                 | Right-to-Left — languages like Arabic and Hebrew that read right to left                                  |
| **Locale Fallback**     | If `zh-TW` translation is missing, fall back to `zh`, then to `en`                                        |
| **String Extraction**   | Automatically finding translatable strings in code and generating translation files                       |
| **TMS**                 | Translation Management System — a platform where translators work (Crowdin, Phrase, Lokalise)             |
| **Machine Translation** | Using AI to generate initial translations (Google Translate, DeepL). Usually needs human review           |
| **Pseudo-Localization** | Replacing English text with accented characters (Ŵéĺçöḿé) to visually test i18n without real translations |
| **CLDR**                | Unicode Common Locale Data Repository — the industry-standard database of locale rules, plurals, and formats |
| **BiDi Isolation**      | Wrapping embedded LTR/RTL substrings (`<bdi>`, Unicode isolates) so bidirectional text doesn't scramble   |
| **Logical Properties**  | Direction-agnostic CSS properties (`margin-inline-start`, `padding-block-end`) that auto-flip in RTL      |
| **Unicode Normalization** | Converting visually identical character sequences (NFC vs NFD) into a canonical byte representation     |
| **Collation**           | Locale-specific rules for sorting and comparing strings (`Intl.Collator`)                                 |

## Common Patterns

### Pattern 1: JSON Translation Files

One JSON file per locale, bundled with the app. Loaded at build time or on demand.

**When it's used:** Most web apps. Frameworks like Next.js, React (react-i18next, next-intl) use this.

**Trade-off:** Simple to implement. But updating translations requires a code deployment.

### Pattern 2: Remote Translation (CMS-Driven)

Translations are stored in a CMS or TMS and fetched at runtime. Translators update text without a deploy.

**When it's used:** Large apps with frequent copy changes, marketing-heavy content.

**Trade-off:** Runtime dependency on the translation service. Need caching strategy.

### Pattern 3: Locale-Based Routing

Each locale has its own URL path. The locale is part of the route, not just a cookie.

```
/en/pricing
/zh/pricing
/de/pricing
```

**When it's used:** SEO-important sites (search engines index different language versions separately).

**Trade-off:** More routing complexity. But best for SEO and shareability.

### Pattern 4: Separate Builds per Locale

Each locale gets its own build (or bundle). Only the relevant translations are included.

**When it's used:** High-performance apps where bundle size matters.

**Trade-off:** Smaller bundles per locale but longer build times. More complex deployment.

## Gotchas & Edge Cases

- **Text expansion**: German text is ~30% longer than English. Chinese is ~30% shorter. Your UI must handle both. Buttons that say "Submit" in English might say "Formular absenden" in German. Don't set fixed widths on text elements.
- **Don't concatenate strings**: `"Hello " + name + ", you have " + count + " messages"` — this breaks in languages where word order is different. Use template variables: `"Hello {name}, you have {count} messages"`.
- **Images with text**: If your images contain text (banners, diagrams), they need separate versions per locale. Better: use CSS text overlays on images.
- **Sorting and comparison**: Alphabetical order is different in different languages. Use `Intl.Collator` for locale-aware sorting.
- **Input validation**: Email addresses can contain international characters (IDN). Names can have accents, diacritics, and characters from any script. Don't validate with ASCII-only regex.
- **Timezone is not locale**: A French speaker in New York needs French text but US Eastern time. Don't assume locale = timezone.
- **Legal content**: Privacy policies, terms of service, and cookie banners may need to be in the local language by law (GDPR requires it in the user's language).
- **Numbers in translations**: "You have 5 messages" — the number 5 should be formatted according to the locale (5 in English, ٥ in Arabic). Most i18n libraries handle this.

## Industry War Stories & Non-Obvious Best Practices

### 1. ICU MessageFormat Pluralization & Gender Select Rules

Developers coming from English or Chinese often write code like:

```javascript
// BROKEN: Assumes only singular (1) vs plural (everything else)
const label = count === 1 ? `${count} file` : `${count} files`;
```

This fails catastrophically in Slavic, Baltic, and Semitic languages defined in the Unicode CLDR:

- **Russian / Polish / Ukrainian (4 plural categories: `one`, `few`, `many`, `other`)**: In Russian, numbers ending in 1 (except 11) use `one` (`1 файл`, `21 файл`); numbers ending in 2–4 (except 12–14) use `few` (`2 файла`, `24 файла`); 0, 5–20, and numbers ending in 5–9 or 0 use `many` (`5 файлов`, `11 файлов`); fractions use `other` (`1.5 файла`).
- **Arabic (6 plural categories: `zero`, `one`, `two`, `few`, `many`, `other`)**: Has a dedicated dual form (`two`) for exactly 2 items, distinct forms for 3–10 (`few`), 11–99 (`many`), and 100+ (`other`).

Furthermore, many languages (French, Spanish, Russian, Hebrew, Arabic) inflect verbs and adjectives based on the grammatical gender of the subject, and sentences often combine **both** gender and pluralization. Splitting a sentence into fragments (`t('user_invited') + count + t('guests')`) makes it impossible for translators to conjugate the sentence properly.

**Best Practice:** Always pass full sentences to **ICU MessageFormat** so translators control all plural and gender branches inside a single translation key:

```icu
{gender, select,
  female {
    {count, plural,
      =0 {{host} не пригласила гостей.}
      one {{host} пригласила # гостя.}
      few {{host} пригласила # гостей.}
      many {{host} пригласила # гостей.}
      other {{host} пригласила # гостя.}
    }
  }
  male {
    {count, plural,
      =0 {{host} не пригласил гостей.}
      one {{host} пригласил # гостя.}
      few {{host} пригласил # гостей.}
      many {{host} пригласил # гостей.}
      other {{host} пригласил # гостя.}
    }
  }
  other {
    {count, plural,
      =0 {{host} не пригласил(а) гостей.}
      other {{host} пригласил(а) # гостей.}
    }
  }
}
```

### 2. Bidirectional (BiDi) Isolation & Logical CSS Properties

When adapting an interface for Right-to-Left (RTL) scripts like Arabic (`ar`), Hebrew (`he`), or Persian (`fa`), two subtle production bugs appear: layout hardcoding and Unicode Bidirectional Algorithm (UBA) corruption.

#### Logical CSS Properties vs. Physical Directions

If your CSS uses `margin-left: 16px`, `text-align: left`, or `right: 0`, switching `<html dir="rtl">` leaves margins and badges on the wrong side unless you maintain messy `[dir="rtl"]` overrides. Modern CSS solves this natively with **logical properties** mapped to `inline-start` (left in LTR, right in RTL) and `inline-end` (right in LTR, left in RTL):

```css
/* WRONG: Physical properties break in RTL */
.sidebar-item {
  margin-left: 12px;
  padding-right: 8px;
  border-left: 3px solid var(--accent);
  text-align: left;
}

/* RIGHT: Logical properties automatically mirror when dir="rtl" */
.sidebar-item {
  margin-inline-start: 12px;
  padding-inline-end: 8px;
  border-inline-start: 3px solid var(--accent);
  text-align: start;
}
```

#### BiDi Text Scrambling on Embedded LTR Data

Even when `<html dir="rtl">` is set, embedding Left-to-Right (LTR) strings—such as phone numbers (`+1 (415) 555-0199`), email addresses, file paths (`/var/log/nginx.log`), or English usernames with punctuation—inside an RTL sentence causes the browser's BiDi algorithm to misinterpret neutral characters (`+`, `-`, `/`, `@`, parentheses) as belonging to the surrounding RTL flow. As a result, `+1 (415) 555-0199` visually renders backward as `555-0199 (415) 1+`.

```html preview title="BiDi Text Scrambling on Embedded LTR Data"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>BiDi Text Scrambling on Embedded LTR Data</title>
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
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>BiDi Text Scrambling on Embedded LTR Data</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 508" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="15-internationalization-0-0-title 15-internationalization-0-0-desc">
        <title id="15-internationalization-0-0-title">BiDi Text Scrambling on Embedded LTR Data</title>
        <desc id="15-internationalization-0-0-desc">Architecture diagram for BiDi Text Scrambling on Embedded LTR Data illustrating relationships across RTL Arabic Sentence + Embedded LTR Phone/Email 'اتصل بـ +1 (415) 555-0199 الآن', Wrapped in BiDi Isolate? ( or dir='ltr</desc>
        <defs>
          <pattern id="15-internationalization-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="15-internationalization-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="15-internationalization-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="15-internationalization-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="15-internationalization-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#15-internationalization-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 480,124 V 141 Q 480,144 483,144 H 483 Q 486,144 486,147 V 188" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#15-internationalization-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 449,256 V 268 Q 449,276 441,276 H 362 Q 354,276 354,284 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-internationalization-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 515,256 V 284 Q 515,292 523,292 H 606 Q 614,292 614,300 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#15-internationalization-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,124 V 141 Q 480,144 483,144 H 483 Q 486,144 486,147 V 188"/>
        <rect class="dd-mask" x="390" y="283" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="402" y="292" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="540" y="273" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="564" y="282" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES ()</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: RTL Arabic Sentence + Embedded LTR Phone/Email">
          <rect class="dd-mask" x="372" y="48" width="216" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="48" width="216" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="75" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">RTL Arabic Sentence +</text>
          <text class="dd-txt-ink" x="480" y="90" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Embedded LTR Phone/Email</text>
          <text class="dd-txt-muted" x="480" y="108" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&#x27;اتصل بـ +1 (415) 555-0199 الآن&#x27;</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Wrapped in BiDi Isolate?">
          <rect class="dd-mask" x="376" y="188" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="376" y="188" width="212" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="384" y="194" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="404" y="203" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="482" y="225" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Wrapped in BiDi Isolate?</text>
          <text class="dd-txt-muted" x="482" y="243" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">( or dir=&#x27;ltr&#x27;)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: BiDi Algorithm Treats &#x27;+&#x27; and &#x27;()&#x27; as RTL Neutrals, Isolated Directiona">
          <rect class="dd-mask" x="240" y="336" width="228" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="240" y="336" width="228" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="354" y="362" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">BiDi Algorithm Treats &#x27;+&#x27;</text>
          <text class="dd-txt-ink" x="354" y="377" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">and &#x27;()&#x27; as RTL Neutrals</text>
          <text class="dd-txt-muted" x="354" y="395" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Renders Corrupted: &#x27;555-0199 (415)</text>
          <text class="dd-txt-muted" x="354" y="408" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">1+&#x27;</text>
          <rect class="dd-mask" x="508" y="344" width="212" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="508" y="344" width="212" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="614" y="370" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Isolated Directional Run</text>
          <text class="dd-txt-muted" x="614" y="388" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Renders Correctly: &#x27;+1 (415)</text>
          <text class="dd-txt-muted" x="614" y="401" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">555-0199&#x27;</text>
        </g>
        <line class="dd-rule" x1="40" y1="456" x2="920" y2="456" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="472" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="484" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="484" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="492" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

**Best Practice:**
- Wrap dynamic user-generated variables (usernames, product titles) in `<bdi>` (Bidirectional Isolate) elements so their script direction never bleeds into surrounding punctuation.
- Wrap inherently LTR technical tokens (phone numbers, URLs, code snippets, serial numbers, credit card masks) in `<span dir="ltr" class="unicode-bidi-isolate">`.
- In plain-text contexts (emails, push notifications, CSVs where HTML tags aren't available), wrap dynamic substrings with Unicode Directional Isolate characters: `U+2068` (First Strong Isolate, `⁨`) and `U+2069` (Pop Directional Isolate, `⁩`).

### 3. Locale-Aware Collation, The Turkish Dotted/Dotless-I Bug, and Unicode Normalization

Assuming string operations like `.toLowerCase()`, `.toUpperCase()`, `===`, and `.sort()` are universal is a classic cause of production outages.

#### The Turkish-I Bug (`tr-TR` and `az-AZ`)

In English, lowercase `i` maps to uppercase `I`. In Turkish and Azerbaijani, there are **two distinct letters**:
- Dotless `ı` (`U+0131`) ↔ Uppercase `I` (`U+0049`)
- Dotted `i` (`U+0069`) ↔ Uppercase `İ` (`U+0130`)

If backend or frontend code normalizes enum keys, HTTP headers, or SQL keywords using locale-sensitive casing on a machine running under the Turkish locale:

```javascript
// In Turkish locale (tr-TR):
'id'.toLocaleUpperCase('tr-TR'); // Returns "İD" (U+0130 + D), NOT "ID"!
'IMAGE'.toLocaleLowerCase('tr-TR'); // Returns "ımage" (U+0131 + mage), NOT "image"!
```

Lookup checks like `header.toUpperCase() === 'AUTHORIZATION'` or `role.toLowerCase() === 'admin'` silently return `false`, locking Turkish users out of apps.
- **Rule:** Use locale-invariant casing (`.toLowerCase()` / `.toUpperCase()` in JS, `String.toLowerCase(Locale.ROOT)` in Java, `strings.ToLower` in Go) for internal identifiers, protocol headers, and database enums; use `.toLocaleLowerCase(locale)` **only** for human-facing display text.

#### Unicode Normalization (`NFC` vs. `NFD`)

Accented characters like `é` or `ö` and Japanese kana voiced marks (`が`) can be encoded in Unicode in two byte-incompatible ways:
- **NFC (Canonical Composition)**: A single code point `é` (`U+00E9`, 1 character length). Used by Windows, Linux, Android, and web keyboards.
- **NFD (Canonical Decomposition)**: Base letter `e` (`U+0065`) followed by combining acute accent `◌́` (`U+0301`, 2 code units!). **macOS (HFS+/APFS) normalizes filenames to NFD.**

```javascript
const nfc = 'café'; // 'café' (length: 4)
const nfd = 'café'; // 'café' (length: 5)

console.log(nfc === nfd); // false! S3 keys, DB unique constraints, and search fail!
console.log(nfc.normalize('NFC') === nfd.normalize('NFC')); // true
```

If a user uploads `résumé.pdf` from a Mac, the NFD filename won't match an NFC search query or database lookup unless your API ingestion layer normalizes all incoming strings with `str.normalize('NFC')`.

#### Locale-Aware Collation

Standard `array.sort()` in JavaScript sorts by UTF-16 code units (`"Z" < "a"`, `"ä"` comes after `"z"`). Even worse, different locales sort the same letters differently:
- In **German (`de-DE`)**, `ä` sorts right next to `a`.
- In **Swedish (`sv-SE`)**, `ä` is a distinct letter at the very end of the alphabet after `z` (`x, y, z, å, ä, ö`).
- In **Chinese (`zh-CN`)**, users expect sorting by Pinyin pronunciation (`Intl.Collator('zh-CN-u-co-pinyin')`) rather than random Unicode CJK code point order.

Always reuse a pre-instantiated `Intl.Collator(locale, { sensitivity: 'base', numeric: true })` instance for sorting lists in UI tables.

## Quick Reference

| Aspect                | Implementation                                                                 |
| --------------------- | ------------------------------------------------------------------------------ |
| Text                  | Translation keys + JSON files per locale                                       |
| Dates                 | `Intl.DateTimeFormat` with locale parameter and explicit `timeZone`            |
| Numbers               | `Intl.NumberFormat` with locale parameter                                      |
| Currency              | Store in smallest integer unit (cents) + ISO 4217 code, format via `Intl`      |
| Plurals & Gender      | Full-sentence ICU MessageFormat (`plural`, `select`, `selectordinal`)          |
| RTL & BiDi            | CSS logical properties (`margin-inline-start`), `<bdi>` / `dir="ltr"` isolates |
| String Normalization  | Normalize user input and filenames with `.normalize('NFC')` at API boundary    |
| Sorting (Collation)   | `new Intl.Collator(locale, { numeric: true }).compare`                         |
| URL routing           | `/[locale]/path` pattern                                                       |
| Fallback              | Specific locale → language → default locale                                    |
