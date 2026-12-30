# Quantitative Trading Interview Preparation Guide

## Overview

Quantitative trading interviews in 2026 remain among the most demanding in the finance and technology industries. Firms like Jane Street, Citadel Securities, Two Sigma, DE Shaw, Hudson River Trading, Jump Trading, Optiver, SIG (Susquehanna), and Virtu Financial are competing aggressively for top talent. The bar is extraordinarily high: candidates must demonstrate deep mathematical reasoning, fast mental computation, genuine market intuition, and strong programming skills -- often all within a single interview loop.

This guide provides rigorous, interview-ready material across the core domains tested at elite quantitative trading firms. Every section includes detailed theory, worked examples, Python code, and real interview-style problems with solutions.

---

## Types of Quant Roles

```html preview title="Types of Quant Roles"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Types of Quant Roles</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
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
      font-family: var(--font-sans);
      background: var(--color-paper);
      color: var(--color-ink);
      padding: 20px 24px 18px;
    }
    .frame {
      max-width: 1260px;
      width: 100%;
      min-width: 0;
      margin: 0 auto;
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    .eyebrow {
      color: var(--color-muted);
      margin-bottom: 6px;
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
      margin-bottom: 16px;
    }
    svg { width: 100%; min-width: 1260px; display: block; }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
    }
  </style>
</head>
<body>
  <div class="frame">
    <p class="eyebrow">Architecture · Frontier Tech</p>
    <h1>Types of Quant Roles</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1260 244" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-readme-0-0-title 00-readme-0-0-desc">
        <title id="00-readme-0-0-title">Types of Quant Roles</title>
        <desc id="00-readme-0-0-desc">Architecture diagram for Types of Quant Roles illustrating relationships across QUANT TRADER - Manages live risk &amp; PnL - Market making or directional positions - Fast mental math &amp; game theory / EV - Firms: Jane Street, </desc>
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
        <rect class="dd-zone" x="72" y="48" width="1116" height="128" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="128" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="148" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">QUANTITATIVE TRADING…</text>
          <rect class="dd-mask" x="88" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="88" y="76" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="96" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="112" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="204" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">QUANT TRADER</text>
          <text class="dd-txt-muted" x="204" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Manages live risk &amp; PnL · - Market</text>
          <text class="dd-txt-muted" x="204" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">making or directional positions…</text>
          <text class="dd-wm-accent" x="312" y="154" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="372" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="76" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="488" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">QUANT RESEARCHER</text>
          <text class="dd-txt-muted" x="488" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Develops alpha signals &amp;</text>
          <text class="dd-txt-muted" x="488" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">statistical models · - Backtests str…</text>
          <rect class="dd-mask" x="656" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="656" y="76" width="232" height="84" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="664" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="682" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">INPUT</text>
          <text class="dd-txt-ink" x="772" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">QUANT DEVELOPER</text>
          <text class="dd-txt-muted" x="772" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Builds ultra-low-latency C++</text>
          <text class="dd-txt-muted" x="772" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">trading systems · - Exchange connect…</text>
          <rect class="dd-mask" x="940" y="76" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="940" y="76" width="232" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="948" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="962" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1056" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SYSTEMATIC TRADER / PM</text>
          <text class="dd-txt-muted" x="1056" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- End-to-end strategy owner · -</text>
          <text class="dd-txt-muted" x="1056" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Signal generation + portfolio constr…</text>
        <line class="dd-rule" x1="40" y1="192" x2="1220" y2="192" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="208" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="220" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="228" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="220" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="228" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="275" y="220" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="228" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

| Role              | Math Intensity | Coding Intensity | Market Knowledge | Typical Backgrounds       |
| ----------------- | -------------- | ---------------- | ---------------- | ------------------------- |
| Quant Trader      | Very High      | Medium           | Very High        | Math, Physics, CS         |
| Quant Researcher  | Very High      | High             | High             | PhD Math/Stats/Physics/CS |
| Quant Developer   | Medium         | Very High        | Medium           | CS, CE, Physics           |
| Systematic Trader | High           | High             | Very High        | Math, Physics, Finance    |

---

## Interview Formats

### 1. Mental Math Round (10-30 minutes)

Rapid-fire arithmetic, estimation, and quick probability calculations. Firms like Optiver and SIG are famous for timed mental math tests. You may be given 80 questions in 8 minutes.

### 2. Probability & Statistics (30-60 minutes)

Open-ended probability puzzles, conditional expectation problems, and distribution questions. Expect to derive results on a whiteboard.

### 3. Brain Teasers & Logic Puzzles (20-45 minutes)

Classic puzzles testing logical reasoning, creative problem solving, and ability to think under pressure. Jane Street and SIG favor these heavily.

### 4. Market Making Games (30-60 minutes)

Simulated trading games where you quote bid/ask spreads on an unknown quantity. Tests EV calculation, risk management, and Bayesian updating in real time.

### 5. Coding Challenges (45-90 minutes)

Algorithm and data structure problems, often with a quantitative flavor. May include implementing a pricing model, backtesting engine, or order book simulator.

### 6. Strategy / Research Presentation (30-60 minutes)

Present a trading strategy or research finding. Tests depth of quantitative thinking, awareness of market realities, and communication skills.

### 7. Fit / Behavioral (20-30 minutes)

Teamwork, intellectual curiosity, competitive drive. Quant firms value people who are genuinely passionate about markets and puzzles.

---

## Table of Contents

| #   | File                                                                       | Topic                       | Key Concepts                                          |
| --- | -------------------------------------------------------------------------- | --------------------------- | ----------------------------------------------------- |
| 0   | [00-README.md](00-README.md)                                               | This guide                  | Overview, study plan, firm profiles                   |
| 0   | [00-ROADMAP.md](00-ROADMAP.md)                                             | Complete learning roadmap   | Zero-to-expert progression                            |
| 1   | [01-PROBABILITY-AND-STATISTICS.md](01-PROBABILITY-AND-STATISTICS.md)       | Probability & Statistics    | Combinatorics, distributions, Markov chains, puzzles  |
| 2   | [02-BRAIN-TEASERS-AND-MENTAL-MATH.md](02-BRAIN-TEASERS-AND-MENTAL-MATH.md) | Brain Teasers & Mental Math | Arithmetic shortcuts, Fermi estimation, logic puzzles |
| 2   | [02-MATHEMATICAL-FOUNDATIONS.md](02-MATHEMATICAL-FOUNDATIONS.md)           | Mathematical Foundations    | Linear algebra, calculus, optimization                |
| 3   | [03-STOCHASTIC-CALCULUS.md](03-STOCHASTIC-CALCULUS.md)                     | Stochastic Calculus         | Brownian motion, Ito's lemma, Black-Scholes, Greeks   |
| 4   | [04-MARKET-MICROSTRUCTURE.md](04-MARKET-MICROSTRUCTURE.md)                 | Market Microstructure       | Order books, spreads, market making, HFT              |
| 12  | [12-HFT-LOW-LATENCY.md](12-HFT-LOW-LATENCY.md)                             | HFT & Low Latency           | Systems architecture, co-location                     |
| 16  | [16-REGULATORY-ETHICS.md](16-REGULATORY-ETHICS.md)                         | Regulation & Ethics         | Reg NMS, MiFID II, compliance                         |

---

## Quick Reference: What Each Firm Tests

| Firm               | Mental Math | Probability | Brain Teasers |  Coding  | Market Making | Stochastic Calc |
| ------------------ | :---------: | :---------: | :-----------: | :------: | :-----------: | :-------------: |
| Jane Street        |   \*\*\*    |  \*\*\*\*   |   \*\*\*\*    |  \*\*\*  |    **\***     |      \*\*       |
| Citadel Securities |   \*\*\*    |  \*\*\*\*   |    \*\*\*     | \*\*\*\* |   \*\*\*\*    |     \*\*\*      |
| Two Sigma          |    \*\*     |  \*\*\*\*   |     \*\*      |  **\***  |     \*\*      |     \*\*\*      |
| DE Shaw            |    \*\*     |  \*\*\*\*   |    \*\*\*     |  **\***  |     \*\*      |    \*\*\*\*     |
| HRT                |  \*\*\*\*   |   \*\*\*    |     \*\*      |  **\***  |    \*\*\*     |      \*\*       |
| Jump Trading       |  \*\*\*\*   |   \*\*\*    |     \*\*      |  **\***  |    \*\*\*     |      \*\*       |
| Optiver            |   **\***    |  \*\*\*\*   |   \*\*\*\*    |   \*\*   |    **\***     |       \*        |
| SIG                |   **\***    |  \*\*\*\*   |    **\***     |   \*\*   |    **\***     |       \*        |
| Virtu              |   \*\*\*    |   \*\*\*    |     \*\*      |  **\***  |   \*\*\*\*    |      \*\*       |
| AQR                |     \*      |   **\***    |      \*       | \*\*\*\* |      \*       |    \*\*\*\*     |

_Scale: _ = light, **\*** = extremely heavy\*

---

## 4-Week Study Plan

### Week 1: Foundations

- **Days 1-2**: Probability fundamentals (01-PROBABILITY-AND-STATISTICS.md sections 1-4)
- **Days 3-4**: Distributions, CLT, order statistics (01 sections 5-7)
- **Days 5-6**: Classic probability puzzles (01 sections 8-9)
- **Day 7**: Review and practice problems

### Week 2: Speed & Puzzles

- **Days 1-2**: Mental math drills -- practice 30 minutes daily (02-BRAIN-TEASERS sections 1-2)
- **Days 3-4**: Brain teasers and logic puzzles (02 sections 3-4)
- **Days 5-6**: Fermi estimation and market puzzles (02 sections 5-6)
- **Day 7**: Timed practice -- simulate interview conditions

### Week 3: Financial Mathematics

- **Days 1-2**: Brownian motion and Ito's lemma (03-STOCHASTIC-CALCULUS sections 1-3)
- **Days 3-4**: Black-Scholes, Greeks, option pricing (03 sections 4-6)
- **Days 5-6**: Monte Carlo methods and advanced models (03 sections 7-8)
- **Day 7**: Coding implementations in Python

### Week 4: Markets & Integration

- **Days 1-2**: Order book mechanics, bid-ask spread (04-MARKET-MICROSTRUCTURE sections 1-3)
- **Days 3-4**: Market making, price impact, execution algorithms (04 sections 4-6)
- **Days 5-6**: HFT, exchange architecture, regulation (04 sections 7-9)
- **Day 7**: Full mock interview simulation

### Daily Routine

```
Morning (30 min):  Mental math speed drills
Midday (2 hours):  Deep study of scheduled topic
Evening (1 hour):  Practice problems under timed conditions
Before bed (15 min): Review flashcards of key formulas
```

---

## Common Mistakes to Avoid

1. **Memorizing without understanding** -- Interviewers will twist standard problems. You must understand the underlying principles to adapt.

2. **Ignoring mental math** -- Many candidates with PhDs fail because they cannot do 17 x 23 in their head within 5 seconds. Practice daily.

3. **Not communicating your thought process** -- Quant interviews heavily weight how you think, not just the final answer. Talk through your reasoning.

4. **Neglecting market intuition** -- Even for pure math roles, firms want people who care about markets. Read financial news, understand basic market mechanics.

5. **Over-engineering coding solutions** -- In quant coding rounds, clean and correct beats clever and complex. Use numpy/pandas fluently.

6. **Forgetting edge cases in probability** -- Always check: Does my answer make sense? Is it between 0 and 1? Does it satisfy boundary conditions?

7. **Not practicing under time pressure** -- The real interview is timed and stressful. Practice with a clock running.

8. **Skipping the "why"** -- When asked "how would you trade X?", always explain why the strategy works, what assumptions it relies on, and when it would fail.

---

## Recommended Resources

| Resource                                                              | Type    | Best For                    |
| --------------------------------------------------------------------- | ------- | --------------------------- |
| _A Practical Guide to Quantitative Finance Interviews_ (Xinfeng Zhou) | Book    | Probability, brain teasers  |
| _Heard on the Street_ (Timothy Crack)                                 | Book    | Classic interview questions |
| _Fifty Challenging Problems in Probability_ (Mosteller)               | Book    | Deep probability practice   |
| _Options, Futures, and Other Derivatives_ (Hull)                      | Book    | Derivatives theory          |
| _Stochastic Calculus for Finance I & II_ (Shreve)                     | Book    | Rigorous stochastic calc    |
| _Trading and Exchanges_ (Harris)                                      | Book    | Market microstructure       |
| _Algorithmic Trading and DMA_ (Johnson)                               | Book    | Execution algorithms        |
| Quantitative Research and Trading (blog by E. Chan)                   | Blog    | Practical strategies        |
| Brainstellar.com                                                      | Website | Brain teaser practice       |
| QuantGuide.io                                                         | Website | Interview prep platform     |
| Project Euler                                                         | Website | Math + coding problems      |

---

## Final Advice

The best quant traders combine three things: mathematical depth, computational speed, and market intuition. You need all three. A PhD in math who cannot estimate 847/23 quickly will struggle. A fast mental calculator who does not understand conditional expectation will fail probability rounds. A brilliant coder who has never thought about bid-ask spreads will bomb market making games.

Start with your weakest area. Practice daily. Simulate interview conditions. The firms listed above are hiring people who are genuinely exceptional -- your preparation must be exceptional too.

Good luck.
