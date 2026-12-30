# Human Body Operating Manual: Health Common Sense at Age 32+

Most software engineers treat their bodies the way early-stage startups treat production infrastructure: zero observability, deferred maintenance, caffeinated hotfixes at 2:00 AM, and an implicit assumption that hardware never degrades. Throughout your twenties, an enormous **biological margin of safety** absorbs that abuse without throwing visible exceptions.

Around age 32, the underlying curve shifts. Recovery latency increases, post-lunch brain fog becomes predictable, waist circumference creeps upward even while body weight stays flat, neck and lower-back stiffness linger for days, and annual corporate checkup reports start accumulating subtle arrows (`脂肪肝`, `高尿酸`, `血脂边缘升高`, `甲状腺结节`). None of this means your hardware is broken. It means you have exited the warranty period where neglect was free, and entered the decade where **deliberate systems engineering** determines whether you operate at peak cognitive and physical output at age 45, 60, and 80.

---

## 1. Why Age 32 Is the Physiological Inflection Point

Aging is neither a cliff at 60 nor a linear slide; it is a set of compounding biological trajectories whose slopes steepen quietly in your early thirties if left unmanaged:

| Biological System                                     | Age 22 Baseline (Default Buffer)                             | Age 32+ Untrained Trajectory                                                                        | Engineering Countermeasure                                                               |
| :---------------------------------------------------- | :----------------------------------------------------------- | :-------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------- |
| **Skeletal Muscle Mass**                              | Peak anabolic sensitivity; effortless maintenance            | Loses **3% to 8% per decade** after 30 (early sarcopenia), shrinking your primary glucose sink      | 2 to 3 weekly compound resistance sessions + $1.4\text{--}1.8\text{ g/kg}$ daily protein |
| **Cardiorespiratory Capacity** ($\text{VO}_{2\max}$) | High stroke volume and capillary density                     | Declines **$\sim 10\%$ per decade** when sedentary; strongest single predictor of all-cause mortality | Weekly Zone 2 aerobic base + periodic high-output intervals                              |
| **Metabolic & Hepatic Flexibility**                   | High peripheral insulin sensitivity; rapid glycogen disposal | Rising visceral fat and hepatic fat (`非酒精性脂肪肝`) even at normal BMI ("TOFI" phenotype)        | Eliminate liquid fructose, sequence meals (`菜 -> 肉 -> 饭`), walk 10 min post-meal      |
| **Intervertebral Discs & Fascia**                     | High nucleus pulposus proteoglycan hydration                 | Avascular discs lose water content; cumulative sitting shear stresses C5-C7 and L4-S1               | Ergonomic geometry + 45-minute posture cycling + deep cervical/core stabilization        |
| **Sleep Architecture**                                | Robust Slow-Wave Sleep (N3) even after erratic schedules     | N3 deep sleep amplitude declines naturally; late caffeine and alcohol fragment recovery             | Circadian light anchoring, 8-to-10-hour caffeine cutoff, cool dark bedroom               |
| **Vascular Endothelium**                              | Compliant arterial walls; minimal plaque burden              | Silent cumulative exposure to `ApoB` particles and borderline blood pressure ($130/85\text{ mmHg}$) | Track `ApoB`, `Lp(a)`, and home BP early; cut sodium via potassium-enriched salt         |

### The "TOFI" Trap in East Asian Software Engineers

A critical epidemiological blind spot for Chinese and East Asian adults is relying on Western BMI cutoffs. At the **exact same BMI** (for example, $22.5\text{ kg/m}^2$ — well inside the "normal" window), East Asians carry significantly higher **visceral adipose tissue (VAT)** and intrahepatic lipid than Caucasians. This phenotype is known clinically as **TOFI (Thin Outside, Fat Inside)**:

$$\text{BMI} = \frac{\text{Weight (kg)}}{\left[\text{Height (m)}\right]^2} \quad \text{vs.} \quad \text{WHtR (Waist-to-Height Ratio)} = \frac{\text{Waist Circumference (cm)}}{\text{Height (cm)}}$$

- **Chinese Adult BMI Cutoffs**: Normal is $18.5\text{--}23.9\text{ kg/m}^2$; Overweight begins at **$24.0\text{ kg/m}^2$**; Obesity at **$28.0\text{ kg/m}^2$** (stricter than WHO's $25.0$ and $30.0$).
- **Superior Metric — Waist-to-Height Ratio ($\text{WHtR}$)**: Measure horizontally across the navel after a normal exhale. Keep $\text{WHtR} < 0.50$ (for a $176\text{ cm}$ male, waist $< 88\text{ cm}$, and ideally $< 85\text{ cm}$ per Chinese metabolic syndrome criteria).

### Medicine 2.0 vs. Medicine 3.0 (Reactive Sick-Care vs. Proactive Engineering)

Traditional clinical care (**Medicine 2.0**, popularized as a framework by Dr. Peter Attia) excels at acute trauma, infections, and late-stage emergencies, but waits until a biomarker crosses a diagnostic disease threshold (e.g., Fasting Glucose $\ge 7.0\text{ mmol/L}$ for Type 2 Diabetes, or $70\%$ coronary stenosis for stenting) before intervening.

**Medicine 3.0** treats chronic disease the way Site Reliability Engineering (SRE) treats cascading failures: monitor leading indicators (`Fasting Insulin`, `ApoB`, `UACR`, `HbA1c`, `VO2max`, visceral fat) **10 to 20 years before symptom onset**, when lifestyle levers have $10\times$ the leverage of late-stage pharmacology. Your goal is not merely extending **Lifespan** (total years alive), but squaring the curve of **Healthspan** (years with sharp cognition, pain-free mobility, and metabolic freedom).

---

## 2. Evidence-Based Medicine (循证医学) vs. Folk Myths & Wellness Traps

When taking ownership of your health in your thirties, your first defensive filter is **scientific epistemology**. Health misinformation thrives because the human body exhibits two confounding phenomena:

1. **Self-Limiting Trajectories (`自限性疾病`)**: $90\%$ of upper respiratory viral infections resolve in 7 days on their own. Whatever tea, supplement, or folk remedy you took on Day 5 gets false causal credit on Day 7 (_post hoc ergo propter hoc_).
2. **Placebo & Regression to the Mean**: Chronic symptoms fluctuate naturally; people buy interventions at peak pain, then attribute the natural return toward baseline to the product.

### The Clinical Evidence Hierarchy

When evaluating any claim — whether from short-video influencers, family WeChat groups, or supplement ads — rank the evidence from highest to lowest reliability:

1. **Clinical Practice Guidelines & Systematic Reviews / Meta-Analyses of RCTs** (e.g., Cochrane, AHA/ACC, USPSTF, UpToDate, Chinese Medical Association `中华医学会` guidelines).
2. **Large Randomized Controlled Trials (RCTs)** with hard clinical endpoints (mortality, stroke, organ function) rather than surrogate marketing claims.
3. **Prospective Cohort Studies** (useful for long-term nutrition/epidemiology, but vulnerable to healthy-user bias).
4. **Animal / Cell-Culture (_In Vitro_) Studies** ("Compound X kills cancer cells in a Petri dish" — bleach also kills cancer cells in a Petri dish; $>90\%$ of murine findings fail in human trials).
5. **Expert Opinion, Celebrity Anecdotes, and Traditional Folk Lore (`偏方 / 祖传秘方`)**.

### High-Frequency Health Myths Debunked

| Common Myth (`常见误区`)                                                                                           | Physiological Reality                                                                                                                                                                                                                                                                        | Evidence-Based Replacement                                                                                                                                             |
| :----------------------------------------------------------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **"Drink milky-white bone broth (`大骨汤`) to supplement calcium"**                                                | Milky color comes from emulsified animal fat and purines, not calcium. Calcium in bone is locked as insoluble hydroxyapatite; a bowl of bone broth contains **$< 5\text{ mg/100 mL}$** calcium (vs. $105\text{--}120\text{ mg/100 mL}$ in milk) while spiking uric acid and triglycerides.   | Drink $300\text{ mL}$ milk / lactose-free milk (`舒化奶`), eat firm tofu (`北豆腐`, coagulated with calcium sulfate), leafy greens, and maintain Vitamin D3.           |
| **"Take OTC 'liver-protecting pills' (`护肝片`) or herbal tonics to cure fatty liver and stay up late"**           | Every oral supplement must be metabolized by the liver's CYP450 enzymes. In China, **herbal and dietary supplements (`中药/保健品`, e.g., `何首乌`, `土三七`) are a leading cause of Drug-Induced Liver Injury (DILI / `药物性肝损伤`)**.                                                    | Lose $5\text{--}10\%$ body weight, cut liquid sugar/alcohol, do Zone 2 + resistance training. Black coffee (unsweetened) has genuine hepatoprotective cohort evidence. |
| **"Drink piping hot water / soup (`趁热喝`) to warm the stomach"**                                                 | Esophageal mucosa burns silently above $60^\circ\text{C}$. Chronic consumption of beverages **$> 65^\circ\text{C}$** causes repeated mucosal thermal injury and hyperplasia, classified by WHO/IARC as a **Group 2A Probable Carcinogen** for esophageal cancer.                             | Let tea, coffee, hotpot food, and soup cool below $50\text{--}55^\circ\text{C}$ (comfortable to hold against the lip for 3 seconds) before swallowing.                 |
| **"Sleep 5 hours Mon–Fri and 'catch up' by sleeping until noon Sat–Sun"**                                          | Weekend oversleeping recovers acute drowsiness poorly, leaves metabolic/cognitive deficits intact, and induces **Social Jetlag** — shifting your circadian clock 3 hours east every Sunday night, causing Monday insomnia.                                                                   | Anchor wake time within $\pm 45\text{ minutes}$ 7 days a week; use a 20-minute early-afternoon nap (`午休`) before 14:30 if sleep-deprived.                            |
| **"Never take Ibuprofen or Acetaminophen for headaches/fever because 'painkillers are addictive (`止痛药上瘾`)'"** | Confuses non-opioid NSAIDs/analgesics (`布洛芬 / 对乙酰氨基酚`) with narcotic opioids (`吗啡 / 羟考酮`). NSAIDs have **zero central addiction potential** when used occasionally at standard doses, whereas suffering severe pain spikes cortisol and blood pressure.                        | Use targeted single-ingredient Ibuprofen or Acetaminophen promptly for acute fever, migraine, or dental pain while respecting daily dose ceilings.                     |
| **"Sweating heavily or drinking detox juices 'flushes toxins' (`排毒`) from the body"**                            | Sweat is $99\%$ water plus $\text{Na}^+$, $\text{Cl}^-$, and $\text{K}^+$ for thermoregulation. Actual metabolic waste and xenobiotics are cleared almost $100\%$ by your **liver** (bile/stool) and **kidneys** (urine). Juice cleanses strip fiber and dump pure fructose onto your liver. | Hydrate adequately ($30\text{--}35\text{ mL/kg}$ water), eat $25\text{--}35\text{ g}$ whole dietary fiber, avoid alcohol, and protect liver/renal function.            |

---

## 3. The 5-Pillar Architecture & Curriculum Map

Think of your health as a five-layer stack. Optimizing supplements or esoteric biohacks while sleeping 5.5 hours on a slumped chair with untreated insulin resistance is the equivalent of tuning compiler flags while the database server is out of disk space.

```html preview title="The 5-Pillar Architecture & Curriculum Map"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The 5-Pillar Architecture &amp; Curriculum Map</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Life Wellness</p>
    <h1>The 5-Pillar Architecture &amp; Curriculum Map</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 968" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-0-0-title 00-readme-0-0-desc">
        <title id="00-readme-0-0-title">The 5-Pillar Architecture &amp; Curriculum Map</title>
        <desc id="00-readme-0-0-desc">Architecture diagram for 3. The 5-Pillar Architecture &amp; Curriculum Map illustrating relationships across Pillar 1: Sleep and Circadian Biology (Process S + Process C, 7.5h Window, Morning Light), Pillar 2: Metabolism and</desc>
        <defs>
          <pattern id="00-readme-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="00-readme-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="00-readme-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="00-readme-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="00-readme-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#00-readme-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="348" y="48" width="228" height="144" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="360" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="426" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">LAYER 0: FOUNDATIONAL…</text>
        <rect class="dd-zone" x="200" y="268" width="524" height="144" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="212" y="272" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="278" y="281" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">LAYER 1: METABOLIC AN…</text>
        <rect class="dd-zone" x="336" y="520" width="256" height="144" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="348" y="524" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="414" y="533" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">LAYER 2: DAILY CHASSI…</text>
        <rect class="dd-zone" x="328" y="756" width="264" height="144" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="340" y="760" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="406" y="769" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">LAYER 3: OBSERVABILIT…</text>
        <path class="dd-line-accent" d="M 431,176 V 204 Q 431,212 423,212 H 330 Q 322,212 322,220 V 296" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#00-readme-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 493,176 V 220 Q 493,228 501,228 H 586 Q 594,228 594,236 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 289,396 V 424 Q 289,432 297,432 H 429 Q 437,432 437,440 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 558,396 V 440 Q 558,448 550,448 H 515 Q 507,448 507,456 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 355,396 V 456 Q 355,464 363,464 H 431 a 6,6 0 0,1 12,0 H 501 a 6,6 0 0,1 12,0 H 736 Q 744,464 744,472 V 676 Q 744,684 736,684 H 468 Q 460,684 460,692 V 784" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 630,396 V 472 Q 630,480 638,480 H 752 Q 760,480 760,488 V 692 Q 760,700 752,700 H 523 Q 515,700 515,708 V 784" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 464,648 V 708 Q 464,716 456,716 H 413 Q 405,716 405,724 V 784" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#00-readme-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 431,176 V 204 Q 431,212 423,212 H 330 Q 322,212 322,220 V 296"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Pillar 1: Sleep and Circadian Biology">
          <rect class="dd-mask" x="364" y="76" width="196" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="76" width="196" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="390" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="462" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pillar 1: Sleep and</text>
          <text class="dd-txt-ink" x="462" y="130" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Circadian Biology</text>
          <text class="dd-txt-muted" x="462" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Process S + Process C, 7.5h</text>
          <text class="dd-txt-muted" x="462" y="161" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Window, Morning Light)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Pillar 2: Metabolism and Organ Systems, Pillar 3: Strength and Cardio R">
          <rect class="dd-mask" x="216" y="296" width="212" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="216" y="296" width="212" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="224" y="302" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="240" y="311" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="322" y="335" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pillar 2: Metabolism and</text>
          <text class="dd-txt-ink" x="322" y="350" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Organ Systems</text>
          <text class="dd-txt-muted" x="322" y="368" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Glucose, ApoB, Blood Pressure,</text>
          <text class="dd-txt-muted" x="322" y="381" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Liver, Uric Acid, Gut)</text>
          <text class="dd-wm-accent" x="420" y="390" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="480" y="296" width="228" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="480" y="296" width="228" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="488" y="302" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="502" y="311" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="594" y="335" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pillar 3: Strength and</text>
          <text class="dd-txt-ink" x="594" y="350" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cardio Reserve</text>
          <text class="dd-txt-muted" x="594" y="368" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(3x45m Compound Lifting + Zone 2 +</text>
          <text class="dd-txt-muted" x="594" y="381" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Chinese Diet)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Pillar 4: Ergonomics and Non-Regenerative Sensors">
          <rect class="dd-mask" x="352" y="548" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="548" width="224" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="360" y="554" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="374" y="563" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="464" y="587" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pillar 4: Ergonomics and</text>
          <text class="dd-txt-ink" x="464" y="602" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Non-Regenerative Sensors</text>
          <text class="dd-txt-muted" x="464" y="620" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Cervical/Lumbar Discs, Meibomian</text>
          <text class="dd-txt-muted" x="464" y="633" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Glands, Teeth, Hearing)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Pillar 5: Preventive Checkups and Acute Triage">
          <rect class="dd-mask" x="344" y="784" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="344" y="784" width="232" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="352" y="790" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="366" y="799" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="460" y="823" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pillar 5: Preventive</text>
          <text class="dd-txt-ink" x="460" y="838" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Checkups and Acute Triage</text>
          <text class="dd-txt-muted" x="460" y="856" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Age 32+ Lab/CT/Endoscopy Upgrades,</text>
          <text class="dd-txt-muted" x="460" y="869" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Red Flags, First Aid)</text>
        </g>
        <line class="dd-rule" x1="40" y1="916" x2="920" y2="916" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="932" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="944" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="952" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="150" y="944" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="952" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="944" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="952" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

### Clickable Curriculum Table of Contents

Work through this vault sequentially or jump directly to the subsystem experiencing friction today:

1. **[00-README.md](00-README.md) — Human Body Operating Manual: Health Common Sense at Age 32+** _(Current Document)_
   - Physiological inflection at 32, East Asian TOFI phenotype, Medicine 3.0 mental model, evidence-based myth-busting, baseline self-audit, and 90-day rollout plan.
2. **[01-METABOLISM-CARDIO-ORGAN-SYSTEMS.md](01-METABOLISM-CARDIO-ORGAN-SYSTEMS.md) — How Your Body Actually Works: Metabolism, Heart, Liver, Gut & Hormones**
   - Post-lunch brain fog (`晕碳`) and insulin resistance (`HOMA-IR`), reversing fatty liver (`脂肪肝`), `ApoB` and hypertension mechanics, uric acid and gout (`痛风`), kidney hydration, the gut-brain axis, and cortisol regulation.
3. **[02-SLEEP-CIRCADIAN-AND-DESK-ERGONOMICS.md](02-SLEEP-CIRCADIAN-AND-DESK-ERGONOMICS.md) — Sleep Architecture, Circadian Biology & Desk-Engineer Spine/Eye Protection**
   - Adenosine + melatonin mechanics, caffeine half-life math, curing revenge bedtime procrastination (`报复性熬夜`), cervical/lumbar disc pressure physics, anti-tech-neck mobility routine, dry-eye (`睑板腺`) care, Bass brushing/flossing, and hearing protection.
4. **[03-EXERCISE-AND-CHINESE-DIET-NUTRITION.md](03-EXERCISE-AND-CHINESE-DIET-NUTRITION.md) — High-ROI Exercise & Everyday Chinese Diet Optimization**
   - Minimum Effective Dose training ($3 \times 45\text{ min}$ strength + Zone 2 cardio), decoding Chinese home cooking and takeout (`外卖`) traps, meal eating order (`菜 -> 肉 -> 饭`), hand-portion macros, low-sodium potassium salt, and evidence-graded supplements.
5. **[04-ANNUAL-CHECKUPS-TRIAGE-AND-FIRST-AID.md](04-ANNUAL-CHECKUPS-TRIAGE-AND-FIRST-AID.md) — Age 32+ Medical Checkup Upgrades (体检加项指南), Symptom Triage & Home Medicine Box**
   - Upgrading corporate checkups (low-dose chest CT, `ApoB`, `HbA1c`, `C13` H. pylori, thyroid/carotid ultrasound, painless gastroscopy/colonoscopy timing), adult vaccines (flu, HPV, Hep B), ER red flags vs. viral colds, and a complete evidence-based home medicine box.

---

## 4. Age-32 Baseline Self-Audit Scorecard

Before changing ten habits at once, benchmark your current physical telemetry across objective physiological and functional metrics:

| Audit Dimension          | Metric / Simple Field Test                             | Warning Zone (Needs Action)                               | Optimal Age-32 Target                                                    |
| :----------------------- | :----------------------------------------------------- | :-------------------------------------------------------- | :----------------------------------------------------------------------- |
| **Visceral Adiposity**   | Waist-to-Height Ratio ($\text{WHtR}$) at navel         | $\ge 0.50$ (or male waist $\ge 85\text{ cm}$)             | **$0.43\text{--}0.48$**                                                  |
| **Resting Heart Rate**   | Morning seated/supine HR (wearable 7-day avg)          | $> 75\text{ bpm}$                                         | **$52\text{--}65\text{ bpm}$**                                           |
| **Blood Pressure**       | Validated upper-arm cuff, seated after 5 min rest      | $\ge 130/80\text{ mmHg}$                                  | **$< 120/80\text{ mmHg}$**                                               |
| **Sleep Regularity**     | Average actual sleep duration & wake-time variance     | $< 6.5\text{ h/night}$ or $> 90\text{ min}$ weekend drift | **$7.0\text{--}8.0\text{ h/night}$**, $\pm 30\text{ min}$ anchor         |
| **Postprandial Clarity** | Cognitive alertness at 14:30 after lunch               | Heavy eyelid crash requiring sugar/coffee                 | Sustained focus without somnolence                                       |
| **Grip & Upper Pulling** | Dead hang from pull-up bar (bodyweight, pronated)      | $< 30\text{ seconds}$                                     | **$\ge 60\text{--}90\text{ seconds}$**                                   |
| **Lower-Body & Core**    | Bodyweight deep squat (heels flat) + Front plank       | Heels lift / lumbar pain; plank $< 45\text{ s}$           | Comfortable 60s bottom squat + **$90\text{--}120\text{ s}$** clean plank |
| **Cervical Alignment**   | Occiput-to-Wall Test (heels, glutes, scapulae on wall) | Back of skull cannot touch wall without chin tipping up   | Occiput touches wall effortlessly with level gaze                        |
| **Oral & Ocular Health** | Gum bleeding when flossing; afternoon eye burning      | Bleeding gums (`牙龈出血`); gritty dry eyes               | Zero bleeding on nightly floss; comfortable blink film                   |
| **Preventive Telemetry** | Last comprehensive blood + imaging checkup             | $> 18\text{ months}$ ago or basic corporate X-ray only    | Annual upgraded panel + baseline `C13` & `LDCT`                          |

---

## 5. Execution Protocol: The 90-Day Incremental Rollout

The single most common failure mode among engineers is **all-or-nothing over-optimization**: buying RMB 5,000 of gym gear, supplements, and meal-prep containers on Sunday night, attempting 6 workouts a week on 1,500 kcal, pulling a lower-back muscle in Week 2, hitting a project crunch in Week 3, and abandoning everything by Week 4.

Biological adaptation obeys **consistency over intensity**. Roll out changes in four 3-week sprints so each layer becomes automatic before adding cognitive load:

```html preview title="Execution Protocol: The 90-Day Incremental Rollout"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Execution Protocol: The 90-Day Incremental Rollout</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Steps · Life Wellness</p>
    <h1>Execution Protocol: The 90-Day Incremental Rollout</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-1-1-title 00-readme-1-1-desc">
        <title id="00-readme-1-1-title">Execution Protocol: The 90-Day Incremental Rollout</title>
        <desc id="00-readme-1-1-desc">Steps diagram for 5. Execution Protocol: The 90-Day Incremental Rollout illustrating relationships across Sprint 1 (Weeks 1 to 3) Fix Sleep Anchor, Cut Liquid Sugar, Calibrate Desk and Floss Nightly, Sprint 2 (Weeks 4 to</desc>
        <defs>
          <pattern id="00-readme-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="00-readme-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="00-readme-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="00-readme-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="00-readme-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#00-readme-1-1-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="192" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="416" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="640" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="640" y1="188" x2="864" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="640" y1="236" x2="864" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="864" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Sprint 1 (Weeks 1 to 3)">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="304" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="304" y1="128" x2="304" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="304" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="304" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="292" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="304" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sprint 1 (Weeks 1 to 3)</text>
          <text class="dd-txt-muted" x="304" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Fix Sleep Anchor, Cut Liquid Sugar,</text>
          <text class="dd-txt-muted" x="304" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· Calibrate Desk and Floss Nightly</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Sprint 2 (Weeks 4 to 6)">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="528" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="528" y1="128" x2="528" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="528" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="528" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="516" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="528" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sprint 2 (Weeks 4 to 6)</text>
          <text class="dd-txt-muted" x="528" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Adopt Veg-Meat-Carb Order, · 10-Min</text>
          <text class="dd-txt-muted" x="528" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Post-Meal Walks, 2x Zone 2</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Sprint 3 (Weeks 7 to 9)">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="752" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="752" y1="128" x2="752" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="752" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="752" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="740" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="752" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sprint 3 (Weeks 7 to 9)</text>
          <text class="dd-txt-muted" x="752" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Add 3x45m Compound Strength, · Hit</text>
          <text class="dd-txt-muted" x="752" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">1.5g/kg Daily Protein Target</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Sprint 4 (Weeks 10 to 12)">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="976" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="976" y1="128" x2="976" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="976" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="976" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="964" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="976" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sprint 4 (Weeks 10 to 12)</text>
          <text class="dd-txt-muted" x="976" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Run Upgraded Age-32 Checkup, ·</text>
          <text class="dd-txt-muted" x="976" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Stock Home Med Box and Vaccines</text>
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

### Five Golden Operating Rules for Busy Weeks

1. **Never Miss Twice (`绝不连续中断两次`)**: A production incident or business trip will inevitably disrupt a workout or dinner. One bad meal or missed gym session has zero measurable physiological impact; two weeks of abandonment resets neural habit loops. Scale down to a 15-minute bodyweight session rather than skipping completely.
2. **Automate the Environment, Never Rely on Willpower at 23:00**: Keep sugary drinks and ultra-processed snacks out of your apartment (`不在家里囤垃圾食品`), charge your phone outside bedroom arm's reach, keep dental floss right next to your toothbrush, and put a 500 mL water insulated flask directly under your monitor.
3. **Eliminate Asymmetric Downside Risks First**: Before chasing $2\%$ longevity marginal gains, eliminate catastrophic tail risks — always wear seatbelts (including rear seats in Didi/taxis), never drink heavy alcohol (`劝酒`), never ignore chest pressure or sudden neurological symptoms, never mix cephalosporins (`头孢`) or acetaminophen (`对乙酰氨基酚`) with alcohol, and keep smoke/CO detectors functional.
4. **Separate Diagnostic Facts from Health Anxiety (`疑病焦虑`)**: Discovering a `TI-RADS 2` thyroid cyst or mild fatty liver at age 32 is **good news** — observability caught a reversible or benign state early. Follow clinical stratification protocols rather than searching symptoms on unmoderated forums at midnight.
5. **Treat Health as Career Leverage**: A software engineer with stable blood glucose, pain-free posture, high $\text{VO}_{2\max}$, and 7.5 hours of restorative sleep produces higher-quality architectural judgment in 6 hours than an inflamed, sleep-deprived engineer produces in 12.

---

## 6. High-ROI Health Hardware & Services Worth Buying (vs. Traps to Skip)

Engineers love buying hardware to solve problems, yet wellness marketing is saturated with overpriced pseudoscience. Invest capital where clinical ergonomics and physics yield measurable daily returns:

| Domain                     | High-ROI Buy (Proven Daily Utility)                                                                                                                                                                                                                                                                                 | Money Pit / Health Trap to Skip                                                                                                                                                                                                                                                                                                                                             |
| :------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **Workstation & Spine**    | **27-inch+ 4K IPS/OLED Monitor + Hydraulic Monitor Arm** (frees desk depth, sets exact eye-level height); **Electric Sit-Stand Desk** (dual-motor, stable at standing height); **Adjustable Ergonomic Mesh Chair** (adjustable seat depth, 4D armrests, lumbar tension) + **$57^\circ$ Vertical Mouse** | **"Posture Corrector Straps" (`背背佳`)**: Passively pulls shoulders back while causing your deep postural muscles to atrophy further; **Aggressive Cervical Percussion Guns / Mall Massage Chairs**: Never use percussion guns (`筋膜枪`) on the neck — carotid artery dissection (`颈动脉夹层`) causing stroke in 30-year-olds is a documented medical emergency! |
| **Sleep & Indoor Air**     | **100% Blackout Curtains** + **Medium-Firm Pocket-Spring / Latex Mattress**; **HEPA Air Purifier** (for `PM2.5` & dust-mite allergies) + **NDIR** $\mathbf{CO_2}$ **/ Humidity Monitor** (alerts when bedroom $\text{CO}_2 > 1,000\text{ ppm}$)                                                         | **"Magnetic Therapy / Graphene / Negative-Ion Mattresses" (`磁疗/石墨烯床垫`)**: Pure pseudoscience sold at $10\times$ markup; **High-Dose Melatonin Gummies ($5\text{--}10\text{ mg}$ nightly)**: Supraphysiological hormone flooding; stick to light hygiene first.                                                                                               |
| **Oral, Ocular & Hearing** | **Sonic or Oscillating Electric Toothbrush with Pressure Sensor** + **PTFE/Waxed String Floss**; **Regulated $40^\circ\text{C}$ Heated Eye Mask** + **Single-Dose Preservative-Free Sodium Hyaluronate**; **Flagship ANC Headphones/Earbuds** (protects cochlea on subways/flights)                     | **Whitening Charcoal Powders / Acidic Lemon Rinses**: Abrade and demineralize tooth enamel permanently; **Cooling Vasoconstrictor Eye Drops** (`网红清凉去红血丝眼药水`): Rebound vasodilation and preservative corneal toxicity.                                                                                                                                   |
| **Kitchen & Diagnostics**  | **Low-Sodium Potassium-Enriched Salt (`低钠高钾盐`)** + **Oil Mist Sprayer Bottle** (caps stir-fry oil to $5\text{--}10\text{ g}$); **Validated Upper-Arm BP Monitor (Omron)** + **Digital Thermometer** + **Pulse Oximeter**                                                                            | **"Alkaline / Hydrogen-Rich / Small-Molecule Water Machines" (`碱性水/富氢水机`)**: Stomach acid ($\text{pH } 1.5$) neutralizes alkaline water in seconds; human blood $\text{pH}$ is tightly buffered at $7.35\text{--}7.45$ by lungs and kidneys regardless of water $\text{pH}$.                                                                                       |
| **Clinical Services**      | **Annual Public Grade-A Tertiary Hospital (`三甲医院`) Upgraded Checkup**; **Semi-Annual Ultrasonic Dental Scaling (`超声波洗牙`)**; **3 to 5 Sessions with a Certified Sports Physical Therapist (`运动康复师`)** or qualified strength coach to audit squat/deadlift/hinge mechanics                   | **Unlicensed Bone-Setting (`街边盲目正骨掰脖子`)**: High-velocity cervical thrust manipulation without prior imaging risks vertebral artery dissection and acute disc extrusion; **"Lymphatic Detox / Ovarian-Prostate Essential Oil Spa Packages"**: Zero anatomical basis.                                                                                        |

---

## 7. Navigating Grade-A Hospitals (`三甲医院`) Like an Engineer

In Chinese public Grade-A tertiary hospitals (`公立三甲医院`), outpatient doctors often must see 50 to 80 patients in a single morning, leaving **3 to 6 minutes per consultation**. Walking in unprepared ("Doctor, I haven't felt great lately") wastes half the window. Run a structured outpatient protocol:

### Step 1: Smart Triage Registration (`先挂普通/专病号开单，出结果再挂专家号`)

- For routine follow-ups, prescription refills, or ordering initial imaging/bloodwork (`开具彩超、CT、核磁、抽血单`), book an **Ordinary Outpatient or Disease-Specific Clinic (`普通号 / 专病门诊`, e.g., `脂肪肝门诊`, `肺结节门诊`, `睡眠门诊`)** via the hospital's official WeChat mini-program or Alipay — zero 3-week wait, exact same lab analyzers and CT scanners.
- Once all lab PDFs and radiology reports are finalized in the app, book a **Senior Specialist / Chief Physician (`副主任/主任医师专家号`)** so they spend $100\%$ of their time interpreting complete evidence and formulating your treatment plan.

### Step 2: The 60-Second "SBAR" Consultation Script

Prepare 4 bullet points on your phone notes before your number is called:

1. **Chief Complaint + Exact Timeline (`主诉与时间线`)**: _"Male, 32, software engineer. Intermittent dull epigastric burning for 3 weeks, mostly 2 hours after dinner and when lying flat at night."_
2. **Objective Telemetry & Prior Reports (`客观数据与既往对比`)**: _"Checkup 2 weeks ago showed `C13` breath test positive (`DOB = 18.4`), mild fatty liver (`ALT 46`), last year's ultrasound had normal gallbladder. No black stools, no weight loss."_
3. **Medications Tried & Drug Allergies (`已用药与过敏史`)**: _"Took 2 chewable hydrotalcite tablets (`达喜`) twice — relieved burning within 15 minutes. No antibiotic/PPI use in the past month. Allergic to penicillin (`青霉素过敏`)."_
4. **Clear Decision Question (`明确诉求`)**: _"Should I start a non-penicillin 14-day bismuth quadruple eradication regimen today, or schedule a baseline painless gastroscopy first?"_

Doctors immediately respect structured, objective histories — diagnostic precision skyrockets and miscommunication drops to near zero.

### Step 3: Longitudinal Personal Health Git Repo

Create one encrypted cloud/local folder (`Health-Telemetry/`) organized by year (`2026/`, `2027/`):

- Store every annual checkup PDF, immunization record, dental panoramic X-ray, endoscopy pathology report, and raw **DICOM chest CT files** (ask the hospital radiology self-service kiosk for the digital cloud link or DVD if monitoring any nodule).
- Comparing a $4\text{ mm}$ lung nodule across 3 consecutive annual DICOM scans proving **zero volume growth over 36 months** is far more reassuring than any single snapshot.

---

Proceed to **[01-METABOLISM-CARDIO-ORGAN-SYSTEMS.md](01-METABOLISM-CARDIO-ORGAN-SYSTEMS.md)** to understand the internal mechanics of your metabolic, cardiovascular, hepatic, renal, gut, and endocrine systems.
