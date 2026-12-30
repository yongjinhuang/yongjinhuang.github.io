# Everyday PRC Civil & Labor Law Self-Defense for Engineers (程序员职场劳动法、租房合同与消费维权实战)

In [01-CARING-FOR-AGING-PARENTS-HEALTH-AND-HEART.md](01-CARING-FOR-AGING-PARENTS-HEALTH-AND-HEART.md), we fortified your parents' health and fraud defenses. Now we turn to **your own adult legal shield** across the three contractual arenas where thirty-something engineers in China lose the most money and sleep: **employment & layoffs (`劳动合同与竞业限制`)**, **Tier-1 apartment leases (`租房押金与二房东陷阱`)**, and **high-ticket consumer or service disputes (`消费与医疗维权`)**.

Software engineers often approach real-world disputes with two opposite failure modes: either **naive trust** (*"HR smiled and promised verbally they won't enforce the non-compete"*) or **emotional confrontation** (*"arguing angrily with frontline customer service for two hours with zero receipts"*). Under PRC civil and labor procedure, the core operating principle is **`谁主张，谁举证` (he who asserts must prove)** — modified in specific labor disputes where records sit exclusively under employer control (`用人单位掌握管理证据举证责任倒置`). Think of everyday legal literacy as **static contract auditing before runtime** plus **immutable structured logging during execution**.

---

## Table of Contents

1. [PRC Labor Contract Law Decoded: N, N+1, and 2N Severance Math](#1-prc-labor-contract-law-decoded-n-n1-and-2n-severance-math)
2. [Five Classic Tech Layoff Traps & Clean Counter-Moves](#2-five-classic-tech-layoff-traps-clean-counter-moves)
3. [Spotting Predatory Non-Compete Traps Before Signing & At Exit](#3-spotting-predatory-non-compete-traps-before-signing-at-exit)
4. [Apartment Lease Self-Defense: Ownership, Sublessors & Deposits](#4-apartment-lease-self-defense-ownership-sublessors-deposits)
5. [Consumer, Telecom & Medical Dispute Escalation Ladder](#5-consumer-telecom-medical-dispute-escalation-ladder)

---

## 1. PRC Labor Contract Law Decoded: N, N+1, and 2N Severance Math

When tech companies restructure, cut business lines, or use aggressive PIPs (`绩效改进计划`) to push out senior engineers without compensation, `90%` of your leverage comes from knowing the exact statutory formulas in the **PRC Labor Contract Law (`《中华人民共和国劳动合同法》`)** cold.

### Exact Variable Definitions (N and W)
- **Tenure Years ($N$, Art. 47)**: Calculated by full years worked at the current employer (including continuous transferred seniority across group affiliates `关联公司工龄连续计算`).
  - Remainder `>= 6 months` rounds **up** to `1.0` year (`例如 3年7个月 -> N = 4`).
  - Remainder `< 6 months` counts as `0.5` year (`例如 3年4个月 -> N = 3.5`).
- **Monthly Compensation Base ($W$, Art. 47 & Implementing Regulations Art. 27)**:
  - $W$ is **NOT** your bare "basic wage (`基本工资`)" written on page 2 of a split-salary contract!
  - By law, $W$ equals your **pre-tax all-in average monthly monetary compensation over the 12 full calendar months prior to termination (`离职前12个月应得税前平均工资`)** — including base salary, post/grade pay, monthly/quarterly bonuses, prorated `13th-month / annual bonus`, meal/transport allowances, and overtime pay, **before** deducting employee social insurance, housing provident fund, and personal income tax!
  - **The `3x` Municipal Cap (`三倍社平封顶与12年上限`)**: Only when your actual $W$ exceeds **3 times the local municipality's prior-year average employee wage** (for example, Shanghai's `3x` cap sits near `RMB 36,900–37,500/month`) is statutory economic severance capped at $W_{\text{cap}} = 3 \times \bar{W}_{\text{city}}$ and $N \le 12$. *(Note: During mutual negotiated exits `协商一致解除`, high-earning Staff/Senior engineers routinely negotiate uncapped `N+1` or `N+2` in exchange for fast, zero-friction sign-off!)*

| Termination Scenario | Statutory Formula | Legal Basis & Critical Practical Nuance |
| :--- | :--- | :--- |
| **Mutual Negotiated Exit Initiated by Company (`公司提出协商一致解除`)** | **`N`** *(Market norm: `N+1` or `N+2`)* | **Art. 36 & 46(2)**: Fastest, cleanest path; ensure the agreement explicitly records **"proposed by Employer (`由用人单位提出，双方协商一致解除`)"** so you remain `100%` eligible for **Unemployment Insurance (`失业保险金`)**! |
| **Unilateral Non-Fault Dismissal (`无过失性辞退：不胜任 / 客观情况重大变化`)** | **`N + 1`** *(or `N` with 30-day written notice)* | **Art. 40**: Extremely strict burden of proof on employer! For "incompetence (`不能胜任工作` / PIP)", employer MUST prove `(1) objective pre-acknowledged KPI criteria -> (2) failed evaluation -> (3) formal training OR role transfer -> (4) failed a SECOND evaluation`! Skipping any step makes unilateral firing **unlawful (`2N`)**! Note: the `+1` notice pay (`代通知金`) uses **last month's actual uncapped wage** |
| **Unlawful Unilateral Dismissal (`违法解除劳动合同`)** | **`2N`** *(or demand **Contract Reinstatement `继续履行`**)* | **Art. 48 & 87**: Triggered when HR fires you straight off one PIP, fabricates "gross misconduct (`严重违纪`)" without democratically enacted/signed handbook rules (`未经民主程序公示签收的规章制度`), or locks your badge during probation without proving failure of explicit **onboarding-signed probation conditions (`录用条件`)**! |
| **Constructive Dismissal for Employer Default (`被迫解除劳动合同`)** | **`N`** | **Art. 38 & 46(1)**: If employer withholds wages, fails to pay full social insurance (`未足额缴纳社保`), or cuts pay unilaterally, send a formal EMS *Notice to Cure (`限期补发/补缴催告函`)* first before invoking Art. 38 |
| **Voluntary Personal Resignation (`个人原因辞职`)** | **`0`** | **Art. 37**: **NEVER sign a pre-filled form ticked "Personal Reasons / Career Planning / Family Reasons (`个人原因申请离职`)"** during a layoff — signing forfeits `100%` of severance and blocks unemployment benefits! |

### Don't Forget Unused Statutory Annual Leave (`未休法定年假 300% 工资折算`)
Under the *Regulations on Paid Annual Leave for Employees*:
- Statutory annual leave (`法定年休假`, distinct from extra company welfare days `福利年假`) depends on **cumulative career working years across all employers (`累计工龄`, proven by total social-insurance months or archive)**: `1 to <10 years = 5 days`; `10 to <20 years = 10 days`; `>=20 years = 15 days`.
- Unused statutory days at exit must be paid out at **`300%` of your uncapped daily wage** (`W_actual / 21.75`; since `100%` was already paid in monthly salary, the employer owes the incremental **`200%` cash payout**!).

### Overtime Multipliers & Spotting Fake "Flexible Hours" Clauses (`加班费与工时制陷阱`)
Under **PRC Labor Law Art. 44**, standard working-hour employees (`标准工时制：每日8小时、每周40小时`) earn statutory overtime multipliers calculated against their contractually agreed wage base:
- **Weekday evening overtime (`工作日延时加班`)**: **`150%`** hourly pay (cannot be erased with compensatory time off `调休`!).
- **Weekend rest-day overtime (`休息日加班`)**: Employer must either arrange `1:1` compensatory rest (`补休/调休`) OR pay **`200%`** daily/hourly wage.
- **Statutory Public Holidays (`法定休假日加班` — e.g., Lunar New Year's Eve through Day 3, Oct 1–3, May 1–2)**: **`300%`** cash payout mandatory (`法定节假日加班绝不可用调休抵扣加班费`!).
- **The Unapproved "Flexible Hours" Bluff (`未经审批的不定时工时制无效`)**: Many tech offers insert *"Employee agrees to Flexible Working Hours (`不定时工作制`), with all overtime already included in salary."* In PRC judicial practice, `不定时工作制` is **legally void** unless the company holds an **active written administrative approval certificate (`特殊工时行政许可决定书`) issued by the local District Human Resources & Social Security Bureau (`区人社局`) specifically covering your exact job title**!
- **Admissible Overtime Evidence Chain**: Simply staying at the office desk until `22:00` is weak proof; arbitrators look for **employer-assigned overtime (`用人单位安排加班的证据`)**: `(1) OA/Feishu overtime tickets`, `(2) evening/weekend Slack/Feishu/WeChat messages from your manager assigning urgent deployments or on-call fixes`, and `(3) release duty rosters + production git/Jira timestamps`.

### Worked Severance Calculation: Senior Engineer Negotiated Exit (`裁员赔偿精算实例`)

Suppose you are a 32-year-old engineer in Shanghai with **`11` cumulative career working years** (`法定年假 10 天`, `6` days unused this year), **`3` years and `8` months** tenure at your current company ($N = 4.0$), a monthly base of `RMB 42,000`, plus a `RMB 120,000` annual bonus paid 4 months ago ($W_{\text{actual}} = 42,000 + 120,000 / 12 = \text{RMB } 52,000/\text{month}$), while the local `3x` municipal average wage cap is `RMB 36,921`:

```text
[STATUTORY FLOOR vs. MARKET NEGOTIATED PACKAGE BREAKDOWN]

1. Statutory Capped Economic Severance (Art. 47, if strictly capped at 3x):
   - N = 4.0 (3 years 8 months >= 6m rounds up to 4.0)
   - Statutory Severance (N)     = 4.0 x RMB 36,921          = RMB 147,684
   - 1-Month Notice Pay (+1)     = 1.0 x RMB 42,000 (uncapped)= RMB  42,000
   - Unused Statutory Leave (6d) = (52,000 / 21.75) x 6 x 200%= RMB  28,690
   -> Statutory Floor Total                                   = RMB 218,374 (100% Tax-Free!)

2. Uncapped Negotiated Mutual Exit (Market Norm for Clean Immediate Sign-Off):
   - Uncapped N+1                = 5.0 x RMB 52,000          = RMB 260,000
   - Unused Statutory Leave (6d) =                             RMB  28,690
   -> Negotiated Package Total                                = RMB 288,690 (100% Tax-Free under approx. RMB 443k ceiling!)

3. If Employer Fires Unlawfully on Single Failed PIP (Art. 87 Punitive 2N):
   - 2N Punitive Damages (Shanghai capped 2 x 4.0 x 36,921)  = RMB 295,368 (or Demand Reinstatement + Full Back-Pay!)
```

> **Why Knowing Both Numbers Matters**: Walking into an HR room with this exact 10-line breakdown printed in your notebook transforms an emotional confrontation into a calm CFO-level settlement discussion.

---

## 2. Five Classic Tech Layoff Traps & Clean Counter-Moves

```html preview title="Five Classic Tech Layoff Traps & Clean Counter-Moves"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Five Classic Tech Layoff Traps &amp; Clean Counter-Moves</title>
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
    <p class="eyebrow">Architecture · Life Wellness</p>
    <h1>Five Classic Tech Layoff Traps &amp; Clean Counter-Moves</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 812" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-adult-legal-literacy-work-rent-an-0-title 02-adult-legal-literacy-work-rent-an-0-desc">
        <title id="02-adult-legal-literacy-work-rent-an-0-title">Five Classic Tech Layoff Traps &amp; Clean Counter-Moves</title>
        <desc id="02-adult-legal-literacy-work-rent-an-0-desc">Architecture diagram for 2. Five Classic Tech Layoff Traps &amp; Clean Counter-Moves illustrating relationships across Sudden HR Restructuring Talk Pressure to Sign Before 18:00 Today, Step 1: Never Sign On the Spot Request </desc>
        <defs>
          <pattern id="02-adult-legal-literacy-work-rent-an-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-adult-legal-literacy-work-rent-an-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-adult-legal-literacy-work-rent-an-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-adult-legal-literacy-work-rent-an-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-adult-legal-literacy-work-rent-an-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-adult-legal-literacy-work-rent-an-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 480,108 V 128 H 484 V 172" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-adult-legal-literacy-work-rent-an-0-arrow)"/>
        <path class="dd-line-accent" d="M 476,260 V 274 Q 476,280 482,280 H 482 Q 488,280 488,286 V 324" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-adult-legal-literacy-work-rent-an-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 446,392 V 404 Q 446,412 438,412 H 352 Q 344,412 344,420 V 472" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-adult-legal-literacy-work-rent-an-0-arrow)"/>
        <path class="dd-line-muted" d="M 514,392 V 420 Q 514,428 522,428 H 608 Q 616,428 616,436 V 472" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-adult-legal-literacy-work-rent-an-0-arrow)"/>
        <path class="dd-line-muted" d="M 348,560 V 572 Q 348,580 356,580 H 435 Q 443,580 443,588 V 640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-adult-legal-literacy-work-rent-an-0-arrow)"/>
        <path class="dd-line-muted" d="M 620,560 V 588 Q 620,596 612,596 H 525 Q 517,596 517,604 V 640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-adult-legal-literacy-work-rent-an-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 476,260 V 274 Q 476,280 482,280 H 482 Q 488,280 488,286 V 324"/>
        <rect class="dd-mask" x="345" y="419" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="395" y="428" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES: LOCKOUT TR…</text>
        <rect class="dd-mask" x="515" y="409" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="565" y="418" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO: NORMAL ACCE…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Sudden HR Restructuring Talk">
          <rect class="dd-mask" x="364" y="48" width="232" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="48" width="232" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sudden HR Restructuring Talk</text>
          <text class="dd-txt-muted" x="480" y="92" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pressure to Sign Before 18:00 Today</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Step 1: Never Sign On the Spot">
          <rect class="dd-mask" x="364" y="172" width="232" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="364" y="172" width="232" height="88" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="198" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 1: Never Sign On the</text>
          <text class="dd-txt-ink" x="480" y="213" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Spot</text>
          <text class="dd-txt-muted" x="480" y="231" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Request Written Proposal via Email ·</text>
          <text class="dd-txt-muted" x="480" y="244" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Record In-Person Meeting Audio Legal…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Does Employer Lock Feishu or Badge?">
          <rect class="dd-mask" x="372" y="324" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="372" y="324" width="216" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="380" y="330" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="400" y="339" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="362" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Does Employer Lock Feishu</text>
          <text class="dd-txt-ink" x="480" y="377" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">or Badge?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Step 2: Shoot Continuous Timestamped Video, Step 2: Preserve Personal P">
          <rect class="dd-mask" x="228" y="472" width="232" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="228" y="472" width="232" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="344" y="498" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 2: Shoot Continuous</text>
          <text class="dd-txt-ink" x="344" y="513" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Timestamped Video</text>
          <text class="dd-txt-muted" x="344" y="531" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Send Email plus EMS Normal Attendance</text>
          <text class="dd-txt-muted" x="344" y="544" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Notice · Prevent Fabricated Absentee…</text>
          <rect class="dd-mask" x="500" y="472" width="232" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="472" width="232" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="616" y="498" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 2: Preserve Personal</text>
          <text class="dd-txt-ink" x="616" y="513" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pay and Tax Proof</text>
          <text class="dd-txt-muted" x="616" y="531" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Download IIT App, Social Insurance,</text>
          <text class="dd-txt-muted" x="616" y="544" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Payslips · Zero Copying of Source Co…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Step 3: Calm Written Negotiation">
          <rect class="dd-mask" x="364" y="640" width="232" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="640" width="232" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="666" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Step 3: Calm Written</text>
          <text class="dd-txt-ink" x="480" y="681" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Negotiation</text>
          <text class="dd-txt-muted" x="480" y="699" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Anchor on Uncapped N+1 plus 200%</text>
          <text class="dd-txt-muted" x="480" y="712" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Leave Payout · Verify Severance Tax…</text>
        </g>
        <line class="dd-rule" x1="40" y1="760" x2="920" y2="760" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="776" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="788" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="796" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="788" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="796" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="265" y="788" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="796" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

1. **Trap 1 — "Sign Personal Resignation or We Will Tank Your Background Check (`背调威胁`)"**:
   - **Reality**: Legitimate third-party background-check vendors (`轩渡 / 全景求是 / First Advantage`) verify objective tenure dates, title, and whether there was fraud/corruption. Fabricating false slurs violates **PRC Civil Code Art. 1024 (Right to Reputation `名誉权`)** and exposes the ex-employer to civil damages. Moreover, recording a one-on-one workplace conversation to which *you yourself are a party* (without planting hidden bugs in others' offices) is **lawful admissible civil evidence** in PRC labor arbitration!
2. **Trap 2 — Overnight Account Lockout (`突然断飞书/删门禁，3天后按旷工无偿开除`)**:
   - **Immediate Counter-Move**: The exact morning your Feishu/email/badge stops working, shoot an **unbroken smartphone video (`一镜到底视频`)** capturing the date/time, office entrance, badge reader error, and login screen rejection. Within two hours, send both an email and a **China Post EMS letter (`邮政EMS法院专递标准：快递面单备注栏写明《关于要求提供劳动条件及正常出勤的声明函》，拍照留底+保存签收截图`)** to HR and company registered address. That single RMB 20 EMS envelope completely neutralizes any "3-day absenteeism (`旷工三日违纪`)" fabrication.
3. **Trap 3 — Unilateral Pay Cut or Forced Cross-Province Relocation (`变相逼退：单方降薪30%或调去外地`)**:
   - **Counter-Move**: Under Art. 35, altering workplace or salary requires **written mutual agreement**. Deliver a polite written *Letter of Objection (`不同意单方调岗降薪异议书`)* within **3 business days**, continue reporting to your original seat and performing duties diligently, and **never silently accept reduced paychecks for over 30 days** without written protest!
4. **Trap 4 — Severance Tax Ignorance (`离职补偿金免税额度漏算`)**:
   - Under Ministry of Finance & STA tax rules (`财税〔2018〕164号`), lump-sum severance (`一次性补偿收入`) **up to `3x` the local prior-year average annual wage** (e.g., approx. `RMB 440,000+` tax-free threshold in Shanghai/Beijing!) is **100% exempt from Personal Income Tax (`免征个税`)**! Make sure HR files it under **`解除劳动合同一次性补偿金`** in the IIT system rather than lumping it into ordinary monthly salary (`正常工资薪金` taxed up to `45%`).
5. **Trap 5 — Accidental IP / Trade-Secret Self-Sabotage (`离职前私拷代码反被刑事立案`)**:
   - **Iron Law**: When preserving labor evidence (contracts, salary slips, bonus emails, Feishu overtime approvals, `个人所得税 App` records), **NEVER `git clone`, AirDrop, email, or upload a single line of company source code, model weights, architecture docs, or customer lists to personal devices**. Desperate companies routinely audit DLP logs during layoffs to counter-sue under confidentiality breaches!

### Zero-Cost PRC Labor Arbitration in 4 Steps (`劳动仲裁零门槛实操指南`)
Most engineers fear labor arbitration (`劳动人事争议仲裁`) simply because they have never seen inside the process. In reality, `70%+` of companies settle for cash during pre-hearing mediation once they receive the official tribunal summons:
1. **Zero Filing Fee & 1-Year Statute (`完全免费 + 一年仲裁时效`)**: Under *PRC Labor Dispute Mediation and Arbitration Law Art. 27 & 53*, labor arbitration charges **`RMB 0`**! You have `1 full year` from termination to file, and for straightforward clear-cut claims under `RMB 100,000`, you can represent yourself cleanly without paying `10%–15%` contingency lawyer fees (or spend `RMB 500` once for a labor lawyer solely to review your written petition `代书费`).
2. **Pick the Best Jurisdiction (`管辖地选择`)**: File at the **District Labor Dispute Arbitration Commission (`区劳动人事争议仲裁委员会`)** either where you **physically worked (`劳动合同履行地`, e.g., Xuhui/Pudong Shanghai)** OR where the company is registered (`注册地`) — always pick your actual work city so an out-of-town shell entity has to fly HR to you!
3. **Prepare the 4-Item Filing Packet (2 Copies + 1 for Yourself)**:
   - `劳动仲裁申请书` (stating concrete numbered claims `仲裁请求`: exact `2N` or `N+1` amount, `200%` unused statutory leave payout, and issuance of clean stamped `离职证明` — **Labor Contract Law Art. 50 & 89 forbids writing any punitive remarks on a separation certificate!**).
   - Photocopy of your front/back `身份证`.
   - Company registration printout (`国家企业信用信息公示系统` free PDF showing Unified Social Credit Code & legal representative).
   - Indexed **Evidence Schedule (`证据目录清单`)**: `(E1) Labor contract`, `(E2) 12-month bank salary ledger (银行工资流水盖章版) + IIT App record`, `(E3) Unlawful lockout video / EMS notice / termination email`.
4. **Statutory Timeline**: Tribunal decides acceptance within `5 days` and renders an award within **`45 days` (`+15 days` max extension)**.

### Copy-Pasteable Template: Normal Attendance & Anti-Unilateral-Change Notice (`正常出勤及异议函模板`)

If an employer suddenly disables your accounts (`断网踢群`) or issues a unilateral pay-cut/relocation notice, send this exact text via **email + China Post EMS (`邮政特快专递`)** on the same day:

```text
致：[公司工商注册全称] 人力资源部及法定代表人

本人 [姓名]（身份证号：[18位号码]，岗位：[高级软件工程师]），于 [XXXX年XX月XX日] 入职贵司。

1. 【针对突然关闭系统权限/门禁】：本人于 [XXXX年XX月XX日 09:30] 按时到达办公场所正常出勤，
   发现贵司单方关闭本人企业邮箱/飞书/办公门禁权限，导致本人无法正常获取工作指令。现郑重声明：
   本人不存在任何旷工或自动离职意愿，随时待命提供正常劳动，请贵司立即恢复本人办公条件及系统权限。
   因贵司单方停工停职期间产生的工资损失，贵司依法应按原工资标准全额支付。

2. 【针对单方降薪/恶意异地调岗】：本人已收到贵司于 [日期] 发出的单方调岗/调薪通知。根据
   《中华人民共和国劳动合同法》第三十五条规定，变更劳动合同约定的工作地点、岗位及劳动报酬须经
   双方协商一致并采用书面形式。本人明确【不同意】上述单方变更，将继续在原岗位按原标准正常履职。

特此函告，请贵司依法合规处理。

声明人（手写签名）：___________
日期：202X年XX月XX日
（本函同步通过电子邮箱及中国邮政EMS快递单号 [11XXXXXXXXXXX] 送达留证）
```

---

## 3. Spotting Predatory Non-Compete Traps Before Signing & At Exit

Over the past five years, blanket **Non-Compete Agreements (`竞业限制协议`)** have become the #1 legal landmine for mid-to-senior Chinese tech engineers (`入职全员盲签，离职秋后算账索赔百万`).

| Clause Dimension | Fair / Standard Market Clause | Predatory Landmine Clause (`高危霸王条款`) | Your Pre-Signing & Exit Defense |
| :--- | :--- | :--- | :--- |
| **Duration (`期限`)** | `6 to 12 months` post-exit (Statutory ceiling under Art. 24 is **`24 months` max**; anything beyond 24m is void) | Full `24 months` for mid-level IC engineers with rapidly depreciating tech stacks | Request narrowing to `6–12 months` before signing offer, or negotiate full waiver upon separation |
| **Monthly Compensation (`竞业经济补偿金`)** | **`30% to 50%` of prior 12-month all-in average monthly pay** (Supreme Court Interpretation I Art. 36 sets `30%` as default floor if unspecified, never below minimum wage) | Stipulating `"20% of basic wage"` (e.g., paying RMB 3,500/month while forbidding a RMB 60,000/month engineer from working across the entire AI/cloud industry!) | Verify whether base is `离职前12个月平均总收入` vs artificially low `基本工资`; document gross disproportion |
| **Liquidated Damages (`违约金条款`)** | `2x to 3x` total compensation actually received, plus return of paid compensation | **`10x to 20x` prior annual total compensation (`动辄 RMB 1,000,000–3,000,000`)** regardless of whether only RMB 15,000 compensation was ever paid | Under Civil Code Art. 585, if sued, formally petition the arbitrator/court to **reduce excessive liquidated damages (`请求调低过高违约金`)** based on low actual compensation & non-executive status |
| **Competitor Scope (`竞业范围`)** | Named list of 5–10 direct business-line competitors | *"Top 100 internet/AI firms + all domestic/overseas subsidiaries, investees, and outsourcing vendors"* | Note that outsourcing/shell co-employment (`通过第三方外包/劳务派遣曲线入职竞对`) is routinely pierced via social-insurance/office-IP/video surveillance investigations! |

### Two Non-Negotiable Non-Compete Survival Rules
1. **At Exit — Never Leave Without a Stamped Written Waiver (`离职必拿盖章版《不启动/解除竞业限制通知书》`)**:
   - Many contracts contain an **"automatic activation upon exit unless Company notifies otherwise"** clause (`离职自动生效条款`). Verbal HR assurances (*"We won't enforce it"*) carry zero weight; if HR doesn't pay you for 2 months, they can still suddenly wire 2 months' back-pay in Month 2.5 and sue you! Insist that your *Severance Agreement (`解除劳动合同协议书`)* or separation packet includes an explicit stamped clause: **“甲方确认自离职之日起不启动/解除乙方的竞业限制义务，乙方无需履行竞业限制，甲方亦无需支付竞业限制经济补偿。”**
2. **The 3-Month Non-Payment Escape Hatch (`三个月未付补偿法定解除权`)**:
   - Under *Supreme People's Court Labor Dispute Interpretation (I) Art. 38*, if your non-compete WAS activated and the ex-employer fails to pay monthly compensation for **three cumulative months** due to employer reasons, **you do NOT become free automatically** — you must send a formal **EMS + email *Notice of Termination of Non-Compete Agreement (`解除竞业限制通知书`)* (`留存快递回执`)** to legally extinguish the obligation!

---

## 4. Apartment Lease Self-Defense: Ownership, Sublessors & Deposits

Renting in Shanghai, Beijing, Shenzhen, or Hangzhou involves RMB 50,000–120,000 per year in cash exposure. Run this **5-Point Pre-Signing Verification (`签约前五步验真`)** before transferring one fen of deposit:

1. **Defeating Runaway Sublessors (`严防黑二房东卷款跑路`, Civil Code Art. 716–718)**:
   - **Direct Owner Lease**: Inspect the landlord's original **`身份证` + `不动产权证` (or official `随申办 / 不动产登记电子证照` real-time screen, never a static Photoshop screenshot!)**. Ensure the bank account receiving rent belongs to the **named property owner** (or holds a signed spousal/co-owner authorization).
   - **Sublease / Managed Apartment (`二房东 / 托管公寓`)**: You MUST inspect `(a) the Master Lease between Owner and Sublessor`, `(b) the Owner's explicit written consent to sublease (原房东书面同意转租证明)`, and `(c) the Master Lease expiration date`. By PRC Civil Code Art. 717, **any sublease period exceeding the sublessor's remaining master lease term is legally unenforceable against the true owner (`超过原承租剩余期限的转租部分对大房东不具约束力`)**!
   - **Red-Alert Signal**: Any sublessor offering a `25%` discount if you pay **12 months upfront (`年付立减高额诱饵`)** while they pay the real owner monthly (`高收低租资金池`) is running a classic Ponzi cash-pool scam about to collapse. Stick strictly to **`押一付一` or `押一付三`**.
2. **Sale Does Not Break Lease (`买卖不破租赁`, Civil Code Art. 725)**:
   - If your landlord decides to sell the apartment mid-lease, **they have zero statutory right to evict you early** (`租赁物在承租人按照租赁合同占有期限内发生所有权变动的，不影响租赁合同的效力`)! Add two sentences to the lease remarks (`补充条款`): *"Tenant cooperates with buyer viewings only upon 24-hour advance notice, max twice weekly between 10:00 and 19:00; if Landlord requests early termination due to sale, Landlord refunds full deposit plus pays 2 months' rent liquidated damages."*
3. **The 4-Minute Move-In Walk-Through Video (`交房当天一镜到底验房视频`)**:
   - Before unpacking a single suitcase, record one continuous 4K smartphone video showing: `water/electricity/gas meter numbers (水电燃表底数)`, `every wall corner, floorboard scratch, mattress/sofa underside, window screen`, and `live operation of AC cooling, water heater ignition, toilet flush, and under-sink pipes`. Send the video + meter photos into the WeChat group with the landlord and type: *"Move-in baseline condition and meter readings confirmed on [Date]."* At move-out, zero bad-faith "you scratched the floor" deposit deductions can survive.
4. **Natural Aging vs. Tenant Damage (`自然老化维修责任归房东`, Civil Code Art. 710 & 712)**:
   - Write explicitly into the lease addendum: *"Natural wear-and-tear (`自然损耗`) and structural/core failures of air conditioners, water heaters, refrigerators, washing machines, range hoods, and concealed plumbing are repaired or replaced at Landlord's expense; if Landlord fails to repair urgent water/power/heating faults within 48 hours of notice, Tenant may hire licensed repair and deduct receipted cost from next rent (Art. 713)."*
5. **Spotting Toxic Formaldehyde Flip-Rooms (`远离“串串房”白血病/呼吸道陷阱`)**:
   - Speculators buy dilapidated old apartments, slap on ultra-cheap density-board wardrobes (`劣质颗粒板衣柜`), industrial glue wallpaper, and brand-new off-brand AC units (`五级能效杂牌空调`), and rent them out `48 hours` after renovation (`零通风直租`).
   - **3 Visual Tell-Tales**: `(a) Instagram-style bright white/cream fresh renovation inside an old 1990s walk-up with zero prior electricity usage history on State Grid`, `(b) pungent sweet/acrid smell inside closed wardrobe drawers`, and `(c) unbranded plastic-film mattress + brand-new thin polyester curtains`. If in doubt, close windows for 12 hours at `>25°C` and test with a calibrated **MBTH spectrophotometric formaldehyde reagent box (`酚试剂分光光度检测盒`, RMB 30)** — if `> 0.08 mg/m³` (`GB/T 18883-2022` national indoor standard), walk away immediately; under PRC judicial precedent, leasing an uninhabitable formaldehyde-exceeding apartment entitles the tenant to **immediate contract rescission + full deposit/rent refund (`解除合同并退一赔损失`)**!

### What If a Landlord Refuses to Return Your Deposit? (`微信在线小额诉讼25元追回押金SOP`)
When a bad-faith landlord or agency ghosts at move-out or fabricates `RMB 4,000` "wall repainting & wear fees" despite your clean move-in/move-out comparison videos:
- Never trespass or seize furniture. Send one final polite WeChat + SMS notice: *"Per Lease Clause X and Civil Code Art. 577, handover and utility settlement completed on [Date]. Please refund the RMB [Amount] deposit before 18:00 this Friday; otherwise I will submit an online filing to the District People's Court (`标的额含诉讼费与逾期利息`) this weekend."*
- If unpaid, open WeChat Mini-Program **`人民法院在线服务` (Online People's Court -> `我要立案 -> 审判立案`)**:
  - Upload your lease PDF (which already contains the landlord's `身份证号` + property address — **housing lease disputes fall under Exclusive Jurisdiction `不动产专属管辖` of the District Court where the apartment sits!**), payment receipts, and handover video screenshots.
  - Claims under `50%` of provincial average annual wage (`约 RMB 50,000–65,000` in Tier-1 cities) enter **Small-Claims Summary Procedure (`小额诉讼程序：一审终审`)** — court filing fee is just **`RMB 25`**, court-appointed pre-litigation mediators (`诉前调解员`) call the landlord directly from a court landline within `7–14 days`, and over `85%` of landlords transfer the full deposit immediately upon getting the court's call!

### Copy-Pasteable Template: Five Apartment Lease Addendum Clauses (`租房合同补充条款模板`)

Paste or handwrite these five protective clauses directly into the **`补充约定` (Addendum)** box before transferring deposit:

```text
【房屋租赁合同补充约定（与主合同具同等效力，冲突处以本补充约定为准）】
1. 权属与合规保证：甲方保证系本房屋合法产权人（或持有产权人书面同意转租授权且原租期晚于本合同到期日），
   房屋无查封及甲醛超标（符合 GB/T 18883-2022 标准），并配合乙方办理居住证登记及个税住房租金专项附加扣除。
2. 维修与自然损耗：租赁期内房屋主体、隐蔽水电管线及空调、热水器、冰箱、洗衣机、油烟机等大件设施因自然老化
   产生的故障由甲方承担维修或更换费用；紧急水电故障甲方48小时内未响应的，乙方可先行请正规师傅维修凭票抵扣房租。
3. 买卖不破租赁与看房边界：租赁期内如甲方出售房屋，本合同继续有效；乙方仅在提前24小时预约前提下配合看房
   （每周不超过2次，每次不超过30分钟）；若甲方因售房要求提前解约，须全额退还押金并另赔付乙方2个月租金。
4. 交房基线确认：双方以交房当日微信群共同确认的《入住验房视频及水电燃表底数照片》作为退租唯一比对基准；
   正常居住产生的墙面轻微痕迹及家具自然折旧不扣减押金，退租无需支付高价指定深度保洁费（保持日常干净即可）。
5. 押金退还时限：合同期满或协商解除交接钥匙当日，结清水电燃费用后，甲方须于24小时内原路无息全额退还押金。
```

---

## 5. Consumer, Telecom & Medical Dispute Escalation Ladder

Never waste emotional energy arguing with powerless Tier-1 call-center scripts. Assemble your **3-Piece Evidence Packet (`实名电子发票销售方企业全称 + 订单商品宣传快照/聊天承诺截图 + 现场/开箱一镜到底视频`)** and route directly to the statutory regulator that holds administrative KPI authority over that industry:

```html preview title="Consumer, Telecom & Medical Dispute Escalation Ladder"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Consumer, Telecom &amp; Medical Dispute Escalation Ladder</title>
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
      max-width: 1268px;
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
    svg { display: block; width: 100%; min-width: 1268px; }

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
    <h1>Consumer, Telecom &amp; Medical Dispute Escalation Ladder</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1268 484" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="02-adult-legal-literacy-work-rent-an-1-title 02-adult-legal-literacy-work-rent-an-1-desc">
        <title id="02-adult-legal-literacy-work-rent-an-1-title">Consumer, Telecom &amp; Medical Dispute Escalation Ladder</title>
        <desc id="02-adult-legal-literacy-work-rent-an-1-desc">Architecture diagram for 5. Consumer, Telecom &amp; Medical Dispute Escalation Ladder illustrating relationships across Merchant Refuses Lawful Refund or Repair, Extract Exact Corporate Name Check Seller Legal Entity on Tax </desc>
        <defs>
          <pattern id="02-adult-legal-literacy-work-rent-an-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="02-adult-legal-literacy-work-rent-an-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="02-adult-legal-literacy-work-rent-an-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="02-adult-legal-literacy-work-rent-an-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="02-adult-legal-literacy-work-rent-an-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#02-adult-legal-literacy-work-rent-an-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 252,208 H 272 V 212 H 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-adult-legal-literacy-work-rent-an-1-arrow)"/>
        <path class="dd-line-accent" d="M 572,204 H 586 Q 592,204 592,210 V 210 Q 592,216 598,216 H 664" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#02-adult-legal-literacy-work-rent-an-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 888,179 H 900 Q 908,179 908,171 V 100 Q 908,92 916,92 H 996" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-adult-legal-literacy-work-rent-an-1-arrow)"/>
        <path class="dd-line-muted" d="M 888,200 H 916 Q 924,200 924,208 V 216 Q 924,224 932,224 H 988" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-adult-legal-literacy-work-rent-an-1-arrow)"/>
        <path class="dd-line-muted" d="M 888,221 H 932 Q 940,221 940,229 V 324 Q 940,332 948,332 H 996" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#02-adult-legal-literacy-work-rent-an-1-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 572,204 H 586 Q 592,204 592,210 V 210 Q 592,216 598,216 H 664"/>
        <rect class="dd-mask" x="891" y="73" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="941" y="82" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RETAIL, E-COMME…</text>
        <rect class="dd-mask" x="948" y="270" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="998" y="279" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SUBLEASE, PROPE…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Merchant Refuses Lawful Refund or Repair">
          <rect class="dd-mask" x="48" y="180" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="180" width="204" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="150" y="205" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Merchant Refuses Lawful</text>
          <text class="dd-txt-ink" x="150" y="220" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Refund or Repair</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Extract Exact Corporate Name">
          <rect class="dd-mask" x="344" y="172" width="228" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="344" y="172" width="228" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="458" y="198" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Extract Exact Corporate Name</text>
          <text class="dd-txt-muted" x="458" y="216" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Check Seller Legal Entity on Tax</text>
          <text class="dd-txt-muted" x="458" y="229" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">E-Invoice · Save Chat Screenshots a…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Select Statutory Regulator">
          <rect class="dd-mask" x="664" y="160" width="224" height="96" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="664" y="160" width="224" height="96" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="672" y="166" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="692" y="175" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="776" y="219" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Select Statutory Regulator</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: National 12315 App or Mini-Program, MIIT 12381, Post 12305, or NFRA 123">
          <rect class="dd-mask" x="996" y="48" width="204" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="996" y="48" width="204" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1098" y="74" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">National 12315 App or</text>
          <text class="dd-txt-ink" x="1098" y="89" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mini-Program</text>
          <text class="dd-txt-muted" x="1098" y="107" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">File Complaint Against Invoice</text>
          <text class="dd-txt-muted" x="1098" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Entity Jurisdiction</text>
          <rect class="dd-mask" x="988" y="172" width="224" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="988" y="172" width="224" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1100" y="198" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MIIT 12381, Post 12305, or</text>
          <text class="dd-txt-ink" x="1100" y="213" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">NFRA 12378</text>
          <text class="dd-txt-muted" x="1100" y="231" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Triggers Mandatory 48h Executive</text>
          <text class="dd-txt-muted" x="1100" y="244" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Escalation</text>
          <rect class="dd-mask" x="996" y="296" width="204" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="996" y="296" width="204" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1098" y="322" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">12345 Municipal Hotline</text>
          <text class="dd-txt-muted" x="1098" y="340" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Routes to District Housing or</text>
          <text class="dd-txt-muted" x="1098" y="353" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Market Supervision</text>
        </g>
        <line class="dd-rule" x1="40" y1="432" x2="1228" y2="432" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="448" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="460" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="468" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="460" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="468" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

| Dispute Domain | Exact Official Channel | Why It Works & Key Filing Tip |
| :--- | :--- | :--- |
| **Retail, E-Commerce, Electronics, Gyms (`消费欺诈/退换货推诿`)** | **`全国12315平台` App / WeChat Mini-Program** *(Market Supervision Bureau `市场监管局`)* | Don't search the brand nickname — look up the **exact Unified Social Credit Code / Corporate Name (`统一社会信用代码/销售方全称`)** on your `电子发票` (e.g., filing against the registered district of JD/Tmall/Apple/merchant triggers mandatory official mediation) |
| **Mobile Carriers Hidden Plans / Port-Out Blocks (`运营商乱扣费/携号转网受阻`)** | **First call carrier (`10086/10000/10010`) for ticket ID -> If unresolved in 24h, file on `工信部电信用户申诉受理中心` (`12381` / WeChat `工信微报`)** | MIIT complaint ratios directly penalize provincial telecom executives; hidden recurring charges vanish within 24 hours |
| **Lost, Crushed, or Stalled Express Parcels (`快递丢件毁损只赔运费`)** | **`国家邮政局申诉网站` (`ss.spb.gov.cn` / WeChat `邮政业消费者申诉` / `12305`)** | Cite Civil Code Art. 832 (carrier strict liability for parcel damage/loss unless force majeure; unhighlighted fine-print "3x freight cap" standard clauses can be challenged under Art. 496–497!) |
| **Insurance Claims Stall or Bank Mis-Selling (`保险拒赔拖延/银行飞单误导`)** | **`12378` Financial Consumer Protection Hotline** *(NFRA `国家金融监督管理总局`)* | Forces headquarters compliance review rather than local branch stonewalling |
| **Hospital Care Dispute (`医疗纠纷与病历保全`)** | Hospital **`医务处/患者服务部`** + **`12320 / 12345 卫健委`** | Stay 100% calm (**zero physical disruption `严禁医闹`, which turns victims into public-order offenders**); immediately exercise your statutory right under *Medical Dispute Prevention Regulations* to **photocopy objective medical records and jointly seal (`共同封存病历原件/电子病历镜像`)** on site |

---

## Next Step in the Curriculum

Workplace contracts and apartment leases protect your earned income; the final module protects your **entire net worth and physical survival** against asymmetric disasters. Proceed to [03-FINANCIAL-RED-LINES-AND-EMERGENCY-READINESS.md](03-FINANCIAL-RED-LINES-AND-EMERGENCY-READINESS.md) to master the three wealth-destroying legal red lines, the 10-minute car accident SOP, high-rise fire survival, and your family's Emergency Continuity Binder.
