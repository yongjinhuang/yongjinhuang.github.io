# Global MNCs in China, USD Remote Roles & Tech Visas Playbook

> **Strategic Objective**: Decouple your engineering compensation and career longevity from single-market domestic headcount cycles by mastering three global channels: **Tier-1 Foreign MNC R&D Centers in China**, **Direct USD Async Remote Contracts**, and **High-Optionality Global Tech Visas**.

---

## 1. Foreign MNC Engineering Centers in China (2027 Landscape)

Despite selective headquarters consolidations between 2023 and 2026, foreign multinational corporations (MNCs) in Shanghai, Beijing, Shenzhen, and Suzhou remain one of the highest risk-adjusted career seats in the world: **first-world total compensation paired with Tier-1 China infrastructure, statutory 15–20 days paid annual leave, commercial family medical coverage, and age-neutral IC tracks.**

### Tiered Foreign Engineering Center Matrix

| Tier & Category | Representative Companies (Primary China Hubs) | Core Technical Demand in 2027 | Typical Senior / Staff Total Comp | Cultural & Mobility Characteristics |
| :--- | :--- | :--- | :--- | :--- |
| **Tier-1 US Cloud, Silicon & Consumer Tech** | Microsoft (STCA Beijing/Suzhou/SH), Apple (Shanghai/SZ), NVIDIA (Shanghai), Tesla (Shanghai), Google (SH/BJ selective), Meta (SH hardware/infra) | AI infra, LLM data planes, GPU/CUDA & inference serving, supply-chain automation, distributed storage, observability | RMB 750k to 1.6M+ (Base + 15% Bonus + liquid USD RSUs) | Strong English requirement; internal transfer pathways (L-1B/L-1A to US, or internal transfer to SG/Vancouver/Dublin) after 12–24 months |
| **Global FinTech, Payments & E-Commerce** | PayPal (Shanghai), eBay (Shanghai), Coupang (Shanghai/BJ), Airwallex (Shanghai/SZ), Grab (BJ/Regional), Wise (SG/Remote), Stripe (SG hub) | High-QPS billing ledgers, risk/fraud ML pipelines, multi-currency clearing, idempotent payment gateways (Java / Go / Python) | RMB 650k to 1.35M | High bar on distributed consistency, database contention tuning, and production incident discipline; APAC-friendly overlap |
| **Global Retail, SaaS & Vertical Tech** | Autodesk (Shanghai/BJ), Lululemon Digital (SH), Adidas Digital (SH), Nike Tech (SH), Booking/Agoda (SH/Bangkok), Zoom/RingCentral | Cloud-native SaaS platforms, Kubernetes platform engineering, internal AI developer copilots, full-stack React + microservices | RMB 500k to 950k | 40-hour sustainable workweeks, strong engineering craftsmanship, ideal runway for side-building a B2B Micro-SaaS |
| **European Industrial, Auto & Enterprise** | SAP (Shanghai Labs), Bosch, Siemens, Mercedes-Benz R&D (BJ/SH), Porsche Digital (SH), Ericsson | Industrial AI agents, IoT/edge telemetry, enterprise ERP extensions, cloud platform governance | RMB 450k to 800k | Highest job stability and PTO generosity (15–25 days), lower equity upside, occasional EU relocation opportunities |

### Calculating Real Compensation: The Effective Hourly Yield

Never compare a domestic 996 "RMB 900k package" against a foreign MNC "RMB 750k package" on gross headline numbers alone. Domestic packages frequently bundle illiquid paper options, year-end discretionary bonuses that evaporate during org restructurings, and 60-hour workweeks. Always evaluate offers via **Risk-Adjusted Effective Hourly Yield**:

$$Y_{\text{hourly}} = \frac{\text{After-Tax Cash} + (p_{\text{vest}} \times \text{Liquid USD Equity}) + \text{Employer Housing/Medical Benefits}}{52 \times H_{\text{weekly}} - 8 \times D_{\text{PTO}}}$$

Where $p_{\text{vest}} \approx 0.95$ for public NASDAQ RSUs vs. $p_{\text{vest}} \in [0.05, 0.25]$ for unquoted domestic startup options. An MNC role paying RMB 800k liquid at $H_{\text{weekly}} = 40$ with $D_{\text{PTO}} = 18$ yields roughly **45% more per hour** than a domestic role paying RMB 950k nominal at $H_{\text{weekly}} = 60$ with $D_{\text{PTO}} = 5$—while preserving 15+ prime cognitive hours every week to compound your own Micro-SaaS.

### The Partner/Vendor-to-Direct-FTE Conversion & Lateral Bridge Protocol

If you are already building mission-critical AI infrastructure or internal platforms for a Tier-1 global tech giant through an engineering partner or consulting engagement, you hold an asymmetric advantage over cold external applicants—**if and only if you manage your positioning deliberately**:

1. **Operate as a Platform Owner, Never a Ticket Taker**: Volunteer to write the architectural RFCs, define the OpenTelemetry semantic conventions, and own cross-service reliability SLAs. Full-time engineering managers convert or refer engineers who reduce *their* cognitive load.
2. **Build Clean, NDA-Safe Portfolio Signal**: Never expose internal codenames, proprietary schemas, or confidential business metrics outside the firewall. Instead, abstract the *architectural pattern* on your resume and public technical blog:
   - *Weak/Risky*: "Worked on internal project X APIs using FastAPI and LangChain."
   - *Staff/Safe*: "Architected unified multi-agent LLM gateway serving real-time Responses API SSE streams with isolated workspaces, Pydantic/DDL HITL guardrails, and end-to-end OpenTelemetry latency/cost attribution."
3. **Run Dual-Track Conversion**: Internally, align with full-time Staff engineers and hiring managers 6 months before headcount cycles open so they know you want a direct badge conversion or global hub transfer. Externally, leverage that exact Tier-1 enterprise AI platform credibility to interview directly with peer MNCs (Microsoft, NVIDIA, PayPal, Coupang, Autodesk) where external FTE bands carry no vendor conversion cap.

---

## 2. Sourcing Real Async USD Remote Engineering Roles

Between 80% and 90% of "Remote" listings on LinkedIn are **US-Only Remote** (requiring US W-2 work authorization for state payroll compliance). Applying to US-only W-2 roles from Shanghai wastes hundreds of hours. You must target **Global-First / Remote-Anywhere / International Contractor** companies—typically seed-to-Series-B YC startups, developer-tool companies, AI infrastructure vendors, and profitable bootstrapped SaaS businesses.

### High-Signal Remote Job Channels & Search Mechanics

| Platform / Channel | Signal-to-Noise | Exact Filtering & Sourcing Strategy | Typical Comp Band (USD) |
| :--- | :---: | :--- | :--- |
| **HiringCafe (`hiring.cafe`)** | **Very High** | Scrapes company ATS boards (Ashby, Linear, Greenhouse, Lever) directly. Filter Location = `Anywhere in the World` or `APAC`, Workplace = `Remote`, Keywords = `("FastAPI" OR "Golang") AND ("LLM" OR "OpenTelemetry" OR "Distributed")` | USD 90k to 190k |
| **YC Work at a Startup** | **Very High** | Filter `Remote -> Yes (International / Outside US)`, `Role -> Backend / Full-Stack / AI`, Batch `W24–W27`, Team size `5–40`. Message the founder directly via the integrated YC inbox | USD 100k to 180k + 0.1%–0.5% equity |
| **Hacker News `Who is Hiring`** | **High** | Published on the 1st business day of every month. Search the thread with regex for `REMOTE` excluding `REMOTE (US only)`: look for `Remote (Global)`, `UTC+8`, `Async`, `Deel` | USD 110k to 200k |
| **Open-Source PR-First Inbound** | **Highest (40%+ reply)** | Target funded OSS AI infra companies (LangChain, LiteLLM, Arize Phoenix, PostHog, Supabase, Trigger.dev, Dify, Hatchet). Fix 2 non-trivial bugs or streaming/OTel issues before emailing the CTO | USD 130k to 220k |
| **Wellfound & RemoteOK** | **Medium** | Filter strictly by `Verified Salary` + `Accepts Remote Outside US`. Skip agency middleman listings; apply only when the hiring company is named | USD 70k to 150k |

### Why Global Startups Hire a 9-YoE Polyglot Engineer Over Two Juniors

A US Series A founder who just raised USD 12M faces a brutal math problem: hiring one mid-level SF engineer costs USD 210k base + payroll taxes + office overhead, and that engineer may only touch Python prompts or React UI.

When you pitch yourself as **a single self-managed Staff-caliber builder** who has:
- Scaled distributed billing APIs to 5,000+ QPS in Go/Python,
- Built production LLM gateways, SSE streaming, LangGraph agents, and OpenTelemetry pipelines, and
- Shipped clean React + TanStack Query consoles end-to-end,

hiring you as a USD 130k–170k international contractor via Deel saves the founder money *and* cuts cross-team coordination latency in half.

### The High-Conversion Founder Cold Outreach Template

Never send "Dear Hiring Manager, please find attached my CV." Send a 110-word **Proof-of-Work technical note** directly to the CTO or Founder:

```text
Subject: [Company] SSE agent streaming + OTel tracing — quick architectural note

Hi [Founder First Name],

Saw [Company] is scaling [specific product/repo] after your [seed/Series A / recent launch].
I tested [specific workflow / OSS repo] today and noticed [1 concrete technical observation, e.g., retry behavior on tool-call stream disconnects or trace context propagation].

Over 9+ years (Shopee high-QPS billing, plus architecting a multi-agent LLM gateway & HITL Studio Copilot in Python/FastAPI, Go, and React/TanStack Query), I've solved this exact control-plane problem in production.

Put together a 1-page diagram on how I'd harden [specific bottleneck] in your stack: [link to clean public Gist / Notion / portfolio doc].

Open to a 15-min call around your morning PT (my evening UTC+8) if you're hiring senior/staff builders globally via Deel?

Best,
[Your Name] | [GitHub URL] | [Portfolio URL]
```

### Global Resume Transformation: Eliminating Domestic CV Anti-Patterns

Global hiring managers spend **6 to 8 seconds** on an initial resume scan. Domestic Chinese CV conventions routinely trigger instant rejection in US, European, and Singaporean ATS pipelines:

| Dimension | Domestic Chinese CV Habit (Avoid Globally) | Global MNC / USD Remote Standard (Adopt) |
| :--- | :--- | :--- |
| **Length & Personal Metadata** | 3–4 pages; includes headshot photo, age (`32岁`), marital status, hometown, political status | **Strict 1 page** (max 2 pages for Staff+); **zero** photo, age, birth date, or marital status (triggers anti-discrimination auto-reject in US/EU) |
| **Project Structure** | Separate "Work History" + repetitive 6-project "Project Experience" listing every CRUD module (`负责用户模块、订单模块`) | Unified reverse-chronological **Role + Quantified Impact Bullets**; group architectural wins directly under each company |
| **Impact Framing** | *"Used FastAPI, Redis, and K8s to build AI platform APIs and improve system stability"* | *"Architected multi-agent LLM data plane in FastAPI/K8s serving 1.2M daily requests with 99.95% availability and P99 TTFT < 420ms"* |
| **Tech Stack Signal** | Laundry list of 35 tools ("Familiar with Maven, Git, Postman, MyBatis, CentOS...") | Curated **12–15 high-signal production primitives** (`Go, Python, TypeScript, Java, FastAPI, React, PostgreSQL, Redis, Kafka, K8s, OpenTelemetry, LangGraph`) |
| **Verifiable Proof** | Closed-source claims only | Clickable links to live portfolio, architectural deep-dive blog posts, and clean GitHub repositories in header |

---

## 3. International Contractor Setup, Invoicing & Compliance

When a US, Singaporean, or European company hires you remotely while you reside in Mainland China, they do **not** open a Chinese subsidiary for one person. Instead, the engagement uses either an **Employer of Record / Contractor Platform** or a **B2B Consulting Agreement**.

```html preview title="International Contractor Setup, Invoicing & Compliance"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>International Contractor Setup, Invoicing &amp; Compliance</title>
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
    <p class="eyebrow">Steps · Product Growth</p>
    <h1>International Contractor Setup, Invoicing &amp; Compliance</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-global-mnc-and-usd-remote-playboo-0-title 01-global-mnc-and-usd-remote-playboo-0-desc">
        <title id="01-global-mnc-and-usd-remote-playboo-0-title">International Contractor Setup, Invoicing &amp; Compliance</title>
        <desc id="01-global-mnc-and-usd-remote-playboo-0-desc">Steps diagram for 3. International Contractor Setup, Invoicing &amp; Compliance illustrating relationships across Global Tech Company (US / SG / EU), Global Payroll Platform (Deel / Remote.com / Plane / Direct Wire), Cross-B</desc>
        <defs>
          <pattern id="01-global-mnc-and-usd-remote-playboo-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-global-mnc-and-usd-remote-playboo-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-global-mnc-and-usd-remote-playboo-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-global-mnc-and-usd-remote-playboo-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-global-mnc-and-usd-remote-playboo-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-global-mnc-and-usd-remote-playboo-0-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="192" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="416" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="640" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="640" y1="188" x2="864" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="640" y1="236" x2="864" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="864" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Global Tech Company">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="304" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="304" y1="128" x2="304" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="304" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="304" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="292" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="304" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Global Tech Company</text>
          <text class="dd-txt-muted" x="304" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(US / SG / EU)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Global Payroll Platform">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="528" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="528" y1="128" x2="528" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="528" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="528" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="516" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="528" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Global Payroll Platform</text>
          <text class="dd-txt-muted" x="528" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Deel / Remote.com / Plane / Direct</text>
          <text class="dd-txt-muted" x="528" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Wire)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Cross-Border Settlement">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="752" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="752" y1="128" x2="752" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="752" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="752" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="740" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="752" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cross-Border Settlement</text>
          <text class="dd-txt-muted" x="752" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Direct Bank Wire / Wise / HK</text>
          <text class="dd-txt-muted" x="752" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Corporate Acct)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Mainland Resident Engineer">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="976" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="976" y1="128" x2="976" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="976" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="976" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="964" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="976" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mainland Resident Engineer</text>
          <text class="dd-txt-muted" x="976" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Compliant RMB Cash Flow + USD</text>
          <text class="dd-txt-muted" x="976" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Reserve)</text>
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

### Operational & Legal Compliance Rules

1. **US Tax Withholding (`Form W-8BEN` vs `W-8BEN-E`)**:
   - Under IRS rules, foreign independent contractors who are **non-US citizens/non-residents performing 100% of their engineering services physically outside the United States** owe **0% US federal income tax withholding**.
   - You sign IRS **Form W-8BEN** (as an individual contractor on Deel/Plane) or **Form W-8BEN-E** (if contracting through your Hong Kong Limited Company). Never sign a W-9 (which is strictly for US tax persons).
2. **Foreign Exchange (`SAFE` USD-to-RMB Settlement) & Bank Card Safety**:
   - Mainland individuals have a statutory USD 50,000/year convenient foreign exchange settlement quota (`便利化结汇额度`). For legitimate software consulting income exceeding USD 50,000/year, major commercial banks (e.g., China Merchants Bank, Bank of China) allow **beyond-quota current-account service trade settlement** when you present the executed Deel/Client Contractor Agreement, monthly Invoices, and payment receipts.
   - **ABSOLUTE RED LINE**: Never convert USD salary or crypto payroll into RMB via peer-to-peer OTC merchants or underground FX channels (`地下钱庄` / C2C USDT off-ramps). Contaminated counterparty funds routinely trigger criminal judicial freezes (`冻卡`) across all domestic bank accounts. Keep 100% of funds on clean, auditable SWIFT/Deel/HK-bank rails.
3. **Domestic PRC Tax & Shanghai Social Insurance (`五险一金` Continuity)**:
   - PRC tax residents are legally subject to PRC Individual Income Tax (`个人所得税综合所得 / 经营所得`) on worldwide income. Maintain clean contract and invoice records and file annual reconciliation (`个税汇算清缴`) honestly.
   - To preserve continuous Shanghai medical insurance, pension years, and `居转户` / residency continuity while working remotely, register directly via Shanghai's official **Flexible Employment (`灵活就业参保`)** channel on *Suishenban* (`随申办`) or pay through your own compliant domestic micro-entity. Never use illegal third-party `社保挂靠` shell agencies, which face strict regulatory audits.

### Pricing Your USD Contractor Rate & Compliant Invoice Template

When converting from salaried employment to an international contractor agreement, **never divide a salaried base directly by 12**—contractors fund their own paid time off, medical/pension contributions, hardware, and contract transition buffer. Use the **1.25x Contractor Parity Formula**:

$$R_{\text{monthly}} = \frac{\text{Target Equivalent FTE Base} \times 1.25}{12}, \qquad R_{\text{hourly}} = \frac{\text{Target Equivalent FTE Base} \times 1.25}{1,840 \text{ billable hours}}$$

- *Example*: Targeting a USD 130,000 FTE equivalent base translates to **~USD 13,500/month retainer** or **~USD 88/hour** for full-time dedicated contracting.

When invoicing a foreign client directly (or generating supporting documentation for bank cross-border service-trade FX settlement), include these exact fields on every monthly PDF invoice:

```text
INVOICE #: INV-2027-03
DATE: 2027-03-31 | DUE DATE: Net 15 (2027-04-15)

FROM (Contractor):
[Your Full Legal Pinyin Name / HK Company Name]
[Residential or Registered Address] | Tax Status: Non-US Person (Form W-8BEN on file)

BILL TO (Client):
[Client Legal Entity Name, e.g., Acme AI Inc.]
[Client Registered Corporate Address, Delaware / San Francisco, USA]

DESCRIPTION OF SERVICES (100% Performed Outside the United States):
- Software Architecture & AI Platform Engineering Services (March 1 – March 31, 2027)
  Pursuant to Master Services Agreement dated 2027-01-15
  1 Month Retainer (Fixed Monthly Fee) ............................ USD 13,500.00

TOTAL AMOUNT DUE: USD 13,500.00
PAYMENT INSTRUCTIONS: [SWIFT / BIC, Account Number, Bank Name & Branch Address]
```

### Critical Red Flags & Legal Guardrails in Remote Contracting

1. **Never Overlap Conflicting Full-Time Employment ("Overemployment" IP Risk)**: Domestic employment contracts and MNC agreements contain strict **Invention Assignment, Non-Compete, and Exclusivity clauses**—and NEVER touch company laptops, VPNs, or working hours for outside work. Keep transitions clean, or obtain explicit written carve-outs for non-competing personal software projects.
2. **Reject Unpaid "Build Us a Feature" Take-Homes**: A 2-to-4 hour bounded system design or coding exercise on synthetic data is normal. A startup asking you to spend 25 unpaid hours building a feature directly inside their production codebase is extracting free labor—propose a **paid 1-week trial sprint (USD 1,500 to 2,500)** instead.
3. **Avoid Zero-Cash "Equity/Token Only" Offers**: Legitimate global startups have venture capital or customer revenue to pay USD 8,000 to 16,000+/month cash. Treat startup options as a call option worth zero until liquidity.

---

## 4. Global Tech Visa & Residency Optionality Matrix (2026–2027)

Even if your optimal base today is living in Shanghai while earning MNC or USD income, **holding a second residency or work-visa pathway removes geographic single-point failure**. Below is the realistic 2027 decision framework for a 32-year-old engineer with a top-tier Chinese Bachelor's degree (Double First-Class / World Top-100 ranked university) and 9+ years of experience.

```html preview title="Global Tech Visa & Residency Optionality Matrix"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Global Tech Visa &amp; Residency Optionality Matrix</title>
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
      max-width: 1172px;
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
    svg { display: block; width: 100%; min-width: 1172px; }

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
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>Global Tech Visa &amp; Residency Optionality Matrix</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1172 656" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-global-mnc-and-usd-remote-playboo-1-title 01-global-mnc-and-usd-remote-playboo-1-desc">
        <title id="01-global-mnc-and-usd-remote-playboo-1-title">Global Tech Visa &amp; Residency Optionality Matrix</title>
        <desc id="01-global-mnc-and-usd-remote-playboo-1-desc">Architecture diagram for 4. Global Tech Visa &amp; Residency Optionality Matrix (2026–2 illustrating relationships across 32yo SWE, 9+ YoE, Top-100 B.S. Degree, Primary Mobility Goal?, Hong Kong TTPS Cat B or QMAS Fast appro</desc>
        <defs>
          <pattern id="01-global-mnc-and-usd-remote-playboo-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-global-mnc-and-usd-remote-playboo-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-global-mnc-and-usd-remote-playboo-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-global-mnc-and-usd-remote-playboo-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-global-mnc-and-usd-remote-playboo-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-global-mnc-and-usd-remote-playboo-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 576,104 V 121 Q 576,124 579,124 H 579 Q 582,124 582,127 V 168" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-global-mnc-and-usd-remote-playboo-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 525,232 V 244 Q 525,252 517,252 H 186 Q 178,252 178,260 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-global-mnc-and-usd-remote-playboo-1-arrow)"/>
        <path class="dd-line-muted" d="M 555,232 V 260 Q 555,268 547,268 H 454 Q 446,268 446,276 V 360" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-global-mnc-and-usd-remote-playboo-1-arrow)"/>
        <path class="dd-line-muted" d="M 586,232 V 276 Q 586,284 594,284 H 708 Q 716,284 716,292 V 360" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-global-mnc-and-usd-remote-playboo-1-arrow)"/>
        <path class="dd-line-muted" d="M 617,232 V 292 Q 617,300 625,300 H 710 a 6,6 0 0,1 12,0 H 972 Q 980,300 980,308 V 368" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-global-mnc-and-usd-remote-playboo-1-arrow)"/>
        <path class="dd-line-muted" d="M 647,232 V 308 Q 647,316 655,316 H 710 a 6,6 0 0,1 12,0 H 974 a 6,6 0 0,1 12,0 H 1100 Q 1108,316 1108,324 V 460 Q 1108,468 1100,468 H 580 Q 572,468 572,476 V 512" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-global-mnc-and-usd-remote-playboo-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 576,104 V 121 Q 576,124 579,124 H 579 Q 582,124 582,127 V 168"/>
        <rect class="dd-mask" x="302" y="233" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="352" y="242" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LOW-COST BACKUP…</text>
        <rect class="dd-mask" x="450" y="249" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="500" y="258" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HIGH APAC NET S…</text>
        <rect class="dd-mask" x="601" y="265" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="651" y="274" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FASTEST G7 PERM…</text>
        <rect class="dd-mask" x="748" y="281" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="798" y="290" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WLB FLOOR + SCH…</text>
        <rect class="dd-mask" x="792" y="475" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="840" y="484" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HIGHEST GLOBAL…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 32yo SWE, 9+ YoE, Top-100 B.S. Degree">
          <rect class="dd-mask" x="468" y="48" width="216" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="468" y="48" width="216" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="576" y="73" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">32yo SWE, 9+ YoE, Top-100</text>
          <text class="dd-txt-ink" x="576" y="88" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">B.S. Degree</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Primary Mobility Goal?">
          <rect class="dd-mask" x="480" y="168" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="480" y="168" width="196" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="488" y="174" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="508" y="183" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="578" y="211" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Primary Mobility Goal?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Hong Kong TTPS Cat B or QMAS, Singapore Employment Pass (COMPASS), Japa">
          <rect class="dd-mask" x="64" y="368" width="228" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="64" y="368" width="228" height="72" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="178" y="394" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hong Kong TTPS Cat B or QMAS</text>
          <text class="dd-txt-muted" x="178" y="412" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Fast approval, strict HK substance</text>
          <text class="dd-txt-muted" x="178" y="425" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">needed for renewal</text>
          <rect class="dd-mask" x="332" y="360" width="228" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="332" y="360" width="228" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="446" y="386" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Singapore Employment Pass</text>
          <text class="dd-txt-ink" x="446" y="401" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(COMPASS)</text>
          <text class="dd-txt-muted" x="446" y="419" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Employer-sponsored, ~15% effective</text>
          <text class="dd-txt-muted" x="446" y="432" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">tax</text>
          <rect class="dd-mask" x="600" y="360" width="232" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="600" y="360" width="232" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="716" y="386" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Japan HSP 80+ Points /</text>
          <text class="dd-txt-ink" x="716" y="401" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">J-Skip</text>
          <text class="dd-txt-muted" x="716" y="419" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">English-track Tokyo tech + 12-month</text>
          <text class="dd-txt-muted" x="716" y="432" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PR</text>
          <rect class="dd-mask" x="872" y="368" width="216" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="872" y="368" width="216" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="980" y="395" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Germany EU Blue Card / NL</text>
          <text class="dd-txt-ink" x="980" y="410" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">HSM</text>
          <text class="dd-txt-muted" x="980" y="428" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">21-to-33 month PR in Germany</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: MNC Shanghai/SG 12m Tenure">
          <rect class="dd-mask" x="464" y="512" width="224" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="464" y="512" width="224" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="576" y="538" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">MNC Shanghai/SG 12m Tenure</text>
          <text class="dd-txt-muted" x="576" y="556" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">then US L-1B / L-1A Transfer</text>
        </g>
        <line class="dd-rule" x1="40" y1="604" x2="1132" y2="604" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="620" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="632" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="640" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="632" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="640" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="632" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="640" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Side-by-Side Tech Visa Comparison (2027 Rules)

| Pathway | Eligibility for 32yo / 9+ YoE Profile | Employer Offer Required First? | Time to Permanent Residency (PR) | Effective Tax Rate | Critical Reality Check & Renewal Trap |
| :--- | :--- | :---: | :--- | :--- | :--- |
| **Hong Kong TTPS (`高才通` Cat B / Cat A)** | **Cat B**: Bachelor's degree from HK ImmD's eligible Top-100 universities list (includes top mainland universities like SYSU, Fudan, SJTU, ZJU, etc.) + >= 3 yrs work exp in past 5 yrs; **Cat A**: Annual taxable income >= HKD 2.5M | **No** (for initial 2-year/3-year grant) | **7 years** continuous ordinary residence | 15%–17% standard ceiling | **Do NOT trigger TTPS prematurely!** It is a once-in-a-lifetime entry grant. Renewal at Year 2 strictly requires **verifiable HK employment at market salary** or **substantive HK company operations** (real office, MPF, audited revenue). Shell companies are rejected. |
| **Singapore Employment Pass (EP + COMPASS)** | Qualifying monthly salary rises with age: at age 32–34, budget **SGD 8,000–9,500+/mo** minimum + **40 points on COMPASS** (Top-100 degree gives 20 pts; AI/Cloud Shortage List gives +20 bonus pts) | **Yes** | Discretionary (2–4+ years; competitive quota for non-Malaysian Chinese) | **8%–14%** at SGD 150k–220k/yr | Best net-after-tax cash savings in APAC outside US; high rent (SGD 3,200–4,500/mo for 1BR), PR approval is opaque so treat SG primarily as a wealth-accumulation & regional HQ hub. |
| **Japan HSP (`高度人才` 80-Pt Track) & J-Skip** | **HSP 80+ pts**: Age 30–34 (10 pts) + 7+ yrs exp (15 pts) + B.S. (10 pts) + QS/THE Top-300 Univ bonus (10 pts) + Offer >= JPY 10M (40 pts) = **85 points**! (J-Skip requires 10+ yrs exp + JPY 20M) | **Yes** | **1 Year** (at 80+ HSP points!) | ~25%–33% (incl. social insurance & resident tax) | Fastest G7 Permanent Residency on Earth. Target English-working-language Tokyo firms (**Woven by Toyota, PayPay, Rakuten, Mercari, Indeed Tokyo, Money Forward**). JPY purchasing power is lower than USD, so negotiate JPY 12M–18M+ bands. |
| **Germany EU Blue Card / Netherlands HSM** | Recognized university degree + signed tech contract meeting statutory Blue Card / HSM salary floor (~EUR 48k–65k+, target EUR 85k–115k for Senior SWE) | **Yes** | **Germany**: **21 months** (with B1 German) or **27 months** (A1 German); **NL**: 5 years | **38%–45%** (NL 30%/27% ruling partially offsets for 5 yrs) | Net disposable cash is often **lower** than Shanghai MNC or USD remote roles due to heavy taxation and housing shortages in Munich/Berlin/Amsterdam. Choose EU for lifestyle security and passport, not rapid cash accumulation. |
| **US L-1B (Specialized Knowledge) / L-1A** | 12+ continuous months employed full-time at a qualifying foreign subsidiary of a US MNC (e.g., Shanghai, Singapore, or Vancouver office) | **Yes** (Internal MNC transfer) | 4–8+ years (EB-2/EB-3 China backlog; EB-1C via L-1A or EB-1A cuts wait) | 28%–36% (State-dependent; 0% state tax in WA/TX) | Bypasses the ~20% H-1B lottery bottleneck completely. Caution: L-1B ties you to that single employer until green card EAD or H-1B dual-track selection arrives. |

---

## 5. Tactical Interview Preparation Adjustments for Global Roles

Interviewing for foreign MNCs and US remote startups differs sharply from domestic Chinese `八股文` (rote framework trivia, JVM bytecode minutiae, or obscure MySQL B+Tree page-header memorization):

1. **Algorithmic Bar**: Expect **clean, communicative LeetCode Mediums** (graphs, sliding windows, heaps, concurrency-safe LRU/rate-limiters) where **explaining invariants, edge cases, and complexity out loud in calm English** accounts for 50% of the scorecard—unlike domestic OAs demanding obscure dynamic programming tricks in silence.
2. **Pragmatic System Design**: Instead of drawing a generic 20-box diagram, interviewers probe **operational ownership and trade-off clarity**:
   - *"How did you drop database connections from 4,000 to 1,000 while raising billing QPS to 5,000 without losing transactional consistency?"*
   - *"When an upstream LLM provider stalls mid-SSE stream after 3 tool calls, how does your gateway handle client reconnects, partial token accounting, and idempotency keys?"*
3. **Behavioral Ownership (Staff Calibration)**: Prepare 5 crisp **STAR + Trade-Off** stories in English covering:
   - Driving alignment across teams without formal authority,
   - Pushing back on an unsafe architectural shortcut with quantified evidence,
   - Leading a blameless production postmortem that permanently eliminated a failure class.

### High-Frequency Global Interview Prompts for AI Platform & Backend Engineers (2027)

Practice delivering structured 4-minute answers (Context -> Bottleneck -> Architecture & Trade-offs -> Quantified Result) for each of these real MNC and YC-startup prompts:

| Round Type | Representative Global Interview Prompt | What Staff Interviewers Actually Grade |
| :--- | :--- | :--- |
| **AI Infra System Design** | *"Design a multi-tenant LLM gateway supporting streaming tool calls, per-workspace rate/cost budgets, and automatic provider failover under < 5ms proxy overhead."* | SSE backpressure & disconnect handling, atomic token reservation (`freeze -> settle`), circuit-breaker state transitions, OpenTelemetry trace propagation |
| **Distributed Ledger / DB** | *"Design a usage-based billing and credit wallet service handling 5,000 RPS with zero double-charging across webhook retries and concurrent agent runs."* | Idempotency keys, optimistic vs pessimistic row locking, hot-wallet shard splitting, asynchronous reconciliation jobs |
| **Agent Safety & HITL** | *"How do you allow an internal enterprise copilot to propose RBAC and SQL schema mutations without risking privilege escalation or destructive DDL?"* | Deterministic AST parsing (`sqlglot` / Pydantic), strict separation between LLM proposal and policy engine enforcement, auditable human-approval state machine |
| **Production Debugging** | *"Walk me through the hardest production latency or connection-pool incident you diagnosed personally. How did you isolate signal from noise?"* | Methodical elimination using metrics/traces before guessing, connection pool math (`max_connections` vs pod replicas), permanent guardrail added afterward |
| **Cross-Team Influence** | *"Tell me about a time you convinced a product or partner team to change an architectural direction they were already committed to."* | Empathy for business deadlines, framing pushback via quantified risk + concrete alternative options rather than ego or rigid perfectionism |

> **Next Step**: Once you can source global roles, your primary conversion lever—both in interviews and on the job—is how you write and speak as a technical leader. Proceed to **[02-STAFF-ENGLISH-COMMUNICATION-AND-RFCS.md](02-STAFF-ENGLISH-COMMUNICATION-AND-RFCS.md)**.
