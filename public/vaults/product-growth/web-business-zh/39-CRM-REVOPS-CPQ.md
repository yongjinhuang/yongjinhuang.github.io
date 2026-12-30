# CRM、营收运营（RevOps）与企业级 CPQ（从线索到回款）

## 这是什么？

**从线索到回款（Lead-to-Cash，L2C）** 系统将获客引擎（**CRM** 与 **RevOps 营收运营自动化**）与商业签约引擎（**CPQ —— 配置 Configure、定价 Price、报价 Quote**）及下游计费、权限开通（Provisioning）和 ERP 总账连接起来。相比固定月费的自助式 B2C 订阅，企业级 B2B 销售涉及集团母子公司层级、跨年阶梯递增合同（**Multi-Year Ramp Deals**）、期中增购共期对齐（**Co-Terming**）、多级折扣审批矩阵，以及业务库与 Salesforce / HubSpot 的双向同步。

从系统工程视角看，构建 RevOps 与 CPQ 的本质是设计一套事件驱动、金融级精度的状态机：让市场归因、产品遥测、销售动作、法务红线与账单计划保持严格一致，彻底杜绝双向 Webhook 回声死循环（Echo Loops）与期中折算的分币精度漂移。

## 为什么要懂？

B2B SaaS 从自助订阅迈向大客户销售（年客单价 $50,000–$5,000,000）时，固定 Stripe 套餐无法表达企业采购条款。采购方要求 **跨年阶梯协议（Ramp Deals）**（第 1 年 100 席位、第 2 年 250 席位、第 3 年 500 席位）、**期中增购共期对齐（Co-Termed Add-Ons）**（年中增购 100 席位且与主合同同日到期）及非标账期（Net-60、季付）。

若把 CRM 同步和 CPQ 当成简单 CRUD：
- **双向 Webhook 死循环** 会在数分钟内耗尽 Salesforce API 配额（Governor Limits），导致销售系统瘫痪。
- **缺失母子公司层级匹配（L2A）** 会把子公司（Instagram LLC）线索分给初级电销，而大客户总监正与母公司（Meta Platforms, Inc.）谈判百万美元级主协议，引发内部撞单。
- **粗糙的期中折算算法** 会算错增购发票、污染 ARR（年度经常性收入）口径并导致审计失败。

## 业务流程

### 1. 线索到回款（Lead-to-Cash）与 PQL 全生命周期

```html preview title="线索到回款（Lead-to-Cash）与 PQL 全生命周期"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>线索到回款（Lead-to-Cash）与 PQL 全生命周期</title>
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
      --motion-total: 4480ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="8" data-step-current="8" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>线索到回款（Lead-to-Cash）与 PQL 全生命周期</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 2120" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="39-crm-revops-cpq-0-0-title 39-crm-revops-cpq-0-0-desc">
        <title id="39-crm-revops-cpq-0-0-title">线索到回款（Lead-to-Cash）与 PQL 全生命周期</title>
        <desc id="39-crm-revops-cpq-0-0-desc">1. 线索到回款（Lead-to-Cash）与 PQL 全生命周期：Architecture图，展示 官网表单 / 工作区注册, 异步瀑布流富化 (Clearbit / ZoomInfo), 产品用量遥测 (数仓 / Reverse ETL), PQL 评分引擎 (席位增速与门禁触发) 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="39-crm-revops-cpq-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="39-crm-revops-cpq-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="39-crm-revops-cpq-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="39-crm-revops-cpq-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="39-crm-revops-cpq-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#39-crm-revops-cpq-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="256" y="48" width="428" height="284" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="268" y="52" width="156" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="346" y="63" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">1. 线索捕获与瀑布流富化</text>
        <rect class="dd-zone" x="340" y="408" width="260" height="268" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="352" y="412" width="156" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="430" y="423" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">2. L2A 集团层级匹配与…</text>
        <rect class="dd-zone" x="340" y="736" width="260" height="812" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="352" y="740" width="164" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="434" y="751" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">3. 商机推进与企业级 CPQ</text>
        <rect class="dd-zone" x="240" y="1608" width="460" height="444" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="252" y="1612" width="164" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="334" y="1623" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">4. 电子签、履约开通与回…</text>
        <path class="dd-line-muted" d="M 356,132 V 167 Q 356,172 361,172 H 361 Q 366,172 366,177 V 256" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 580,136 V 188 H 576 V 256" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 370,316 V 344 Q 370,352 378,352 H 429 Q 437,352 437,360 V 436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 572,316 V 360 Q 572,368 564,368 H 515 Q 507,368 507,376 V 436" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 472,496 V 529 Q 472,532 469,532 H 469 Q 466,532 466,535 V 600" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 478,660 V 696 H 482 V 764" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 462,824 V 854 Q 462,860 468,860 H 469 Q 475,860 475,866 V 928" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 469,1004 V 1040 H 472 V 1108" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#39-crm-revops-cpq-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 498,1180 V 1208 Q 498,1216 506,1216 H 712 Q 720,1216 720,1224 V 1384 Q 720,1392 712,1392 H 501 Q 493,1392 493,1400 V 1476" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 446,1180 V 1226 Q 446,1232 452,1232 H 452 Q 458,1232 458,1238 V 1300" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 470,1356 V 1400 Q 470,1408 462,1408 H 459 Q 451,1408 451,1416 V 1476" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 472,1532 V 1568 H 470 V 1636" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 470,1696 V 1800" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 431,1856 V 1884 Q 431,1892 423,1892 H 370 Q 362,1892 362,1900 V 1976" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 489,1856 V 1900 Q 489,1908 497,1908 H 590 Q 598,1908 598,1916 V 1976" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#39-crm-revops-cpq-0-0-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 469,1004 V 1040 H 472 V 1108"/>
        <rect class="dd-mask" x="542" y="1371" width="128" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="606" y="1382" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">&lt;= 15% 且 Net-30</text>
        <rect class="dd-mask" x="466" y="1259" width="116" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="524" y="1270" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">&gt; 15% 或非标条款</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 官网表单 / 工作区注册, 异步瀑布流富化, 产品用量遥测">
          <rect class="dd-mask" x="272" y="76" width="168" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="272" y="76" width="168" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="356" y="108" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">官网表单 / 工作区注册</text>
          <rect class="dd-mask" x="288" y="256" width="156" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="288" y="256" width="156" height="60" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <text class="dd-txt-ink" x="366" y="282" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">异步瀑布流富化</text>
          <text class="dd-txt-muted" x="366" y="300" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Clearbit / ZoomInfo)</text>
          <rect class="dd-mask" x="492" y="76" width="176" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="492" y="76" width="176" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="580" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">产品用量遥测</text>
          <text class="dd-txt-muted" x="580" y="119" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(数仓 / Reverse ETL)</text>
          <rect class="dd-mask" x="496" y="256" width="160" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="256" width="160" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="576" y="281" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">PQL 评分引擎</text>
          <text class="dd-txt-muted" x="576" y="299" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(席位增速与门禁触发)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 线索到客户 (L2A) 匹配">
          <rect class="dd-mask" x="360" y="436" width="224" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="360" y="436" width="224" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="461" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">线索到客户 (L2A) 匹配</text>
          <text class="dd-txt-muted" x="472" y="479" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(域名 + D&amp;B 邓白氏母子公司树)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 销售辖区与加权轮询, CRM 商机推进">
          <rect class="dd-mask" x="356" y="600" width="228" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="356" y="600" width="228" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="625" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">销售辖区与加权轮询</text>
          <text class="dd-txt-muted" x="470" y="643" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(15 分钟 Speed-to-Lead SLA)</text>
          <rect class="dd-mask" x="384" y="764" width="176" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="764" width="176" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="789" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">CRM 商机推进</text>
          <text class="dd-txt-muted" x="472" y="807" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(需求探索 -&gt; 技术赢单)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: CPQ 报价构建器">
          <rect class="dd-mask" x="360" y="928" width="224" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="360" y="928" width="224" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="954" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">CPQ 报价构建器</text>
          <text class="dd-txt-muted" x="472" y="972" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(SKU 捆绑、MDQ 阶梯、Co-Term</text>
          <text class="dd-txt-muted" x="472" y="987" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">折算)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 多维审批矩阵, Deal Desk + 销售 VP + 法务 + CFO">
          <rect class="dd-mask" x="388" y="1108" width="168" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="388" y="1108" width="168" height="72" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="396" y="1114" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="416" y="1123" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="472" y="1146" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">多维审批矩阵</text>
          <text class="dd-txt-muted" x="472" y="1164" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(折扣 / 账期 / 法务)</text>
          <rect class="dd-mask" x="356" y="1300" width="228" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="356" y="1300" width="228" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="1325" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Deal Desk + 销售 VP + 法务 +</text>
          <text class="dd-txt-ink" x="470" y="1340" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CFO</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: 自动批准">
          <rect class="dd-mask" x="404" y="1476" width="136" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="1476" width="136" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="1508" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">自动批准</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: 电子签名签署, Closed-Won 正式订单事件">
          <rect class="dd-mask" x="392" y="1636" width="156" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="1636" width="156" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="1662" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">电子签名签署</text>
          <text class="dd-txt-muted" x="470" y="1680" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(DocuSign / Ironclad)</text>
          <rect class="dd-mask" x="376" y="1800" width="188" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="1800" width="188" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="470" y="1832" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Closed-Won 正式订单事件</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: 权益下发, 计费与 ERP 同步">
          <rect class="dd-mask" x="256" y="1976" width="204" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="256" y="1976" width="204" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="358" y="2001" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">权益下发</text>
          <text class="dd-txt-muted" x="358" y="2019" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(席位上限、Feature Flags)</text>
          <rect class="dd-mask" x="512" y="1976" width="172" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="512" y="1976" width="172" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="598" y="2001" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">计费与 ERP 同步</text>
          <text class="dd-txt-muted" x="598" y="2019" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(发票、确收、佣金拆账)</text>
        </g>
        <line class="dd-rule" x1="40" y1="2068" x2="920" y2="2068" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="2084" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="2096" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="2104" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-optional" x="155" y="2096" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="175" y="2104" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
        <rect class="dd-box-focal" x="280" y="2096" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="2104" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>8</span> of 8</span>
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

### 2. 线索捕获与多源瀑布流富化（Waterfall Enrichment）

潜客提交表单或注册时，接入层采集首/末触点归因参数（`utm_source`、`utm_campaign`、`gclid`）及企业邮箱，并触发**异步瀑布流富化**：
1. **邮箱归一化与幂等去重**：剥离别名后缀（`alice+test@acme.com` $\rightarrow$ `alice@acme.com`），过滤个人免费邮箱域名（`gmail.com`、`qq.com`），生成幂等键。
2. **多供应商瀑布流查询**：优先请求 Clearbit（1,500ms 超时）；若缺失画像字段（`employee_count`、预估 ARR、行业、总部国家、邓白氏编码 `duns_number`），自动降级调用 ZoomInfo 与 Apollo。
3. **域名级缓存**：按企业主域名（`acme.com`）缓存富化结果 30 天，避免同一企业多名员工注册触发重复 API 调用。

### 3. 线索到客户（L2A）与邓白氏（D&B）母子公司层级匹配

跨国集团拥有数百个独立域名的子公司与收购品牌（如 Alphabet 旗下的 `youtube.com`、`deepmind.com`）。为防止多名销售跟进同一集团造成撞单，L2A 引擎利用 9 位 **邓白氏编码（D&B DUNS Number）** 解析企业族谱树：

```
全球终极母公司: Alphabet Inc. (DUNS: 00-123-4567) [全球战略 AE]
 ├── 境内母公司: Google LLC (DUNS: 00-234-5678) [北美西区 AE]
 │    └── 区域分支: Google Cloud EMEA (DUNS: 00-345-6789) [欧洲区 AE]
 └── 全资子公司: Looker Data Sciences, Inc. (DUNS: 00-888-9999)
```

确定性 L2A 匹配按四个优先级执行：
1. **精确域名与联系人匹配**：比对存量 Contact 邮箱及 Account 的 `website_domains` 数组。
2. **DUNS 编码精确匹配**：将富化得到的 `duns_number` 与存量 Account 的 `duns_number` 对齐。
3. **D&B 母公司族谱向上回溯**：若子公司 DUNS 未建档，沿族谱向上回溯（`parent_duns` $\rightarrow$ `domestic_ultimate_duns` $\rightarrow$ `global_ultimate_duns`）。命中父级 Account 后检查 `buying_policy`：**集团集采（Centralized）** 挂载至全球母公司并路由给全球战略 AE；**区域自治（Regional Autonomy）** 创建关联 `parent_account_id` 的子客户并路由给区域销售。
4. **法定名称清洗与地理校验**：剥离公司后缀（`Inc.`、`GmbH`、`股份有限公司`），结合 Jaro-Winkler 相似度与总部国家校验。

### 4. 销售辖区划分、加权轮询与 Speed-to-Lead SLA 路由

线索完成 L2A 归属后，路由状态机分配负责人：
- **战略点名客户优先（Named Account Override）**：命中战略白名单客户或其终极母公司时，直接指派给专属 AE。
- **多维辖区切片**：按 `地理大区`（AMER / EMEA / APAC）$\times$ `规模段`（SMB / Mid-Market / Enterprise）$\times$ `行业垂直线` 定位销售池。
- **日历感知加权轮询（Weighted Round-Robin）**：综合 **新人爬坡权重**（试用期 `0.5`，正式 `1.0`）、**日历休假状态**（跳过 PTO 请假或会议中的销售）及 **在途容量上限**（`New` 未跟进线索达 25 条时暂停派单）。
- **15 分钟黄金响应 SLA**：高意向线索落库即启动 **15 分钟工作时间计时器**——**T+10 分钟**未跟进发送高优告警；**T+15 分钟**违约则原子性收回所有权、记录 `sla_breach_event`，并改派给轮询池下一位销售。

### 5. 产品合格线索（PQL）与反向 ETL

在产品驱动销售（PLS，如 Slack、Datadog）模式中，**PQL 引擎**通过 Kafka 或数仓反向 ETL（Census / Hightouch）评估三维信号：
1. **画像匹配度（Fit）**：注册域名是否属于 >500 人的目标行业企业？
2. **用量裂变斜率（Usage Velocity）**：周活跃席位环比增长是否 $>40\%$、跨越 $\ge 3$ 个部门，或消耗超过免费配额的 $80\%$？
3. **高意向门禁触发（Feature Gate Hits）**：管理员是否高频访问企业定价页，或点击锁定的 **SAML SSO / SCIM / 审计日志导出** 按钮？

跨越复合阈值（`Fit >= 70 AND (Usage >= 80 OR IntentGateHit)`）时，系统自动在 CRM 创建 **PQL 商机**，将实时遥测 JSON 快照注入销售面板，并抑制通用营销邮件。

### 6. CPQ（配置、定价、报价）与多维审批矩阵

进入报价阶段后，**CPQ 引擎** 强制保障产品结构与财务毛利合规：
- **配置规则（Configure DAG）**：校验 *依赖规则*（安全合规包依赖企业主套餐）、*互斥规则*（私有化许可与全托管集群互斥）与 *配比规则*（每 500 席位绑定 1 名专属 TAM）。
- **定价与毛利底线（Price & Margin Floor）**：应用阶梯折扣与多币种价目表，并扣减底层 COGS（LLM Token 或专属云成本）校验实时毛利率。
- **多维报价审批矩阵**：按阈值触发并行/串行混合 DAG 审批（修改任何报价行即作废已签批节点并重置审批流）：

| 审批维度 | 销售自批 (AE) | 一线主管 / 总监 | Deal Desk + 销售 VP | 法务 + CFO 终审 |
| :--- | :--- | :--- | :--- | :--- |
| **软件折扣率** | $0\% - 15\%$ | $15.01\% - 25\%$ | $25.01\% - 40\%$ | $> 40\%$ 或跌破毛利底线 |
| **付款周期与账期** | 年付预付, Net-30 | Net-45 | 半年付, Net-60 | 季付/月付, Net-90+ |
| **法务主协议 (MSA)** | 标准模板无修改 | 管辖地微调 | 自定义 SLA 赔付 | 无限连带责任 / IP 兜底 |
| **跨年阶梯与解约权** | 标准跨年递增 | 首年占比 $\le 20\%$ | 陡峭阶梯递增 | 含无理由解约权 (Opt-Out) |

### 7. 跨年阶梯合同（Ramp Deals）与期中增购共期（Co-Terming）折算数学

企业常签署按年递增的 **多维分段报价（MDQ Ramp Deal）**，并在期中发起与主合同同日到期的 **共期增购（Co-Termed Amendment）**。

```html preview title="3 年期企业阶梯递增合同 (MDQ Ramp) 与期中增购共期对齐"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>3 年期企业阶梯递增合同 (MDQ Ramp) 与期中增购共期对齐</title>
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
      max-width: 1000px;
      width: 100%;
      min-width: 0;
      margin: 0 auto;
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    .eyebrow {
      color: var(--color-muted);
      margin-bottom: 6px;
      font: 500 12px/1.4 var(--font-sans-cjk); letter-spacing: normal; text-transform: none;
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
    svg { width: 100%; min-width: 980px; display: block; }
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
    <p class="eyebrow">REVOPS · CPQ 阶梯合同与共期对齐</p>
    <h1>3 年期企业阶梯递增合同 (MDQ Ramp) 与期中增购共期对齐</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 980 412" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="mdq-ramp-coterm-gantt-title mdq-ramp-coterm-gantt-desc">
        <title id="mdq-ramp-coterm-gantt-title">3 年期企业阶梯递增合同 (MDQ Ramp) 与期中增购共期对齐</title>
        <desc id="mdq-ramp-coterm-gantt-desc">Gantt timeline showing 3-year master ramp seats (100, 250, 500) aligned with an M18 +100-seat co-termed amendment prorated over 184/365 days in Year 2 and carried through Year 3.</desc>
        <defs>
          <pattern id="mdq-ramp-coterm-gantt-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="mdq-ramp-coterm-gantt-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="mdq-ramp-coterm-gantt-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="mdq-ramp-coterm-gantt-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="mdq-ramp-coterm-gantt-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#mdq-ramp-coterm-gantt-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="16" y="64" width="948" height="152" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <rect class="dd-mask" x="28" y="68" width="180" height="20" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="36" y="82" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif">主合同阶梯 · Master Ramp</text>
        <rect class="dd-zone" x="16" y="228" width="948" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <rect class="dd-mask" x="28" y="232" width="244" height="20" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="36" y="246" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif">期中增购修正单 · Co-Term Amendment</text>
        <line class="dd-rule" x1="16" y1="52" x2="964" y2="52" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-soft" x="28" y="42" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif">合同阶段与席位</text>
        <line class="dd-rule" x1="276" y1="52" x2="276" y2="340" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="276" y="42" fill="#5a6580" font-size="9" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">2025-01</text>
        <line class="dd-rule" x1="388" y1="52" x2="388" y2="340" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="388" y="42" fill="#5a6580" font-size="9" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">2025-07</text>
        <line class="dd-rule" x1="500" y1="52" x2="500" y2="340" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="500" y="42" fill="#5a6580" font-size="9" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">2026-01</text>
        <line class="dd-line-accent" x1="612" y1="52" x2="612" y2="340" stroke="#bf4520" stroke-width="1.2" stroke-dasharray="4,3"/>
        <text class="dd-txt-accent" x="612" y="42" fill="#bf4520" font-size="9" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">2026-07</text>
        <line class="dd-rule" x1="724" y1="52" x2="724" y2="340" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="724" y="42" fill="#5a6580" font-size="9" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">2027-01</text>
        <line class="dd-rule" x1="836" y1="52" x2="836" y2="340" stroke="rgba(45,49,66,0.12)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="836" y="42" fill="#5a6580" font-size="9" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">2027-07</text>
        <line class="dd-rule" x1="948" y1="52" x2="948" y2="340" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="4,3"/>
        <text class="dd-txt-soft" x="948" y="42" fill="#5a6580" font-size="9" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">2027-12</text>
        <rect class="dd-mask" x="566" y="8" width="92" height="20" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="612" y="22" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">M18 增购起算</text>
        <rect class="dd-mask" x="888" y="8" width="60" height="20" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="942" y="22" fill="#4f5d75" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="end">共期到期</text>
        <text class="dd-txt-ink" x="28" y="112" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif">第 1 年 · 100 席位</text>
        <text class="dd-txt-soft" x="28" y="126" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">$1,200 / seat / yr</text>
        <rect class="dd-mask" x="276" y="104" width="224" height="24" rx="4" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="276" y="104" width="224" height="24" rx="4" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="388" y="120" fill="#2d3142" font-size="10" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">100 seats · $120k</text>
        <text class="dd-txt-ink" x="28" y="152" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif">第 2 年 · 250 席位</text>
        <text class="dd-txt-soft" x="28" y="166" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">$1,140 / seat / yr</text>
        <rect class="dd-mask" x="500" y="144" width="224" height="24" rx="4" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="500" y="144" width="224" height="24" rx="4" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="612" y="160" fill="#2d3142" font-size="10" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">250 seats · $285k</text>
        <text class="dd-txt-ink" x="28" y="192" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif">第 3 年 · 500 席位</text>
        <text class="dd-txt-soft" x="28" y="206" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">$1,080 / seat / yr</text>
        <rect class="dd-mask" x="724" y="184" width="224" height="24" rx="4" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="724" y="184" width="224" height="24" rx="4" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1.2"/>
        <text class="dd-txt-ink" x="836" y="200" fill="#2d3142" font-size="10" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">500 seats · $540k</text>
        <text class="dd-txt-ink" x="28" y="276" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif">期中增购 · +100 席位</text>
        <text class="dd-txt-soft" x="28" y="290" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">184/365d prorated</text>
        <rect class="dd-mask" x="612" y="268" width="112" height="24" rx="4" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="612" y="268" width="112" height="24" rx="4" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-accent" x="668" y="284" fill="#bf4520" font-size="10" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">+100 · 184d</text>
        <text class="dd-txt-ink" x="28" y="316" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif">增购延续 · +100 席位</text>
        <text class="dd-txt-soft" x="28" y="330" fill="#5a6580" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">$1,080 / seat / yr</text>
        <rect class="dd-mask" x="724" y="308" width="224" height="24" rx="4" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="724" y="308" width="224" height="24" rx="4" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-accent" x="836" y="324" fill="#bf4520" font-size="10" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">+100 seats · $108k</text>
        <line class="dd-rule" x1="16" y1="356" x2="964" y2="356" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-soft" x="20" y="382" fill="#5a6580" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.14em">LEGEND</text>
        <rect class="dd-box-store" x="92" y="372" width="16" height="12" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="116" y="382" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif">主合同阶梯 (Master Ramp)</text>
        <rect class="dd-box-focal" x="308" y="372" width="16" height="12" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="332" y="382" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif">期中增购共期 (Co-Term Amendment)</text>
        <line class="dd-line-accent" x1="580" y1="378" x2="600" y2="378" stroke="#bf4520" stroke-width="1.2" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="608" y="382" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif">M18 折算基准线 (2026-07-01)</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

- **主合同阶梯指标**：第 1 年（`2025`）：$100 \times \$1,200 = \$120,000$；第 2 年（`2026`）：$250 \times \$1,140 = \$285,000$；第 3 年（`2027`）：$500 \times \$1,080 = \$540,000$。**TCV**：$\$945,000$ | **年均 ACV**：$\$315,000/\text{年}$ | **Exit ARR**：$\$540,000$。
- **第 18 个月共期增购折算**：客户在 `2026-07-01` 增购 **100 席位** 并对齐至主合同到期日 `2027-12-31`：
  - 第 2 年剩余有效天数（`2026-07-01` 至 `2026-12-31` 含首尾）$= 184\text{ 天}$（平年 $365\text{ 天}$）：
    $$\text{第 2 年折算费} = 100 \times \$1,140 \times \frac{184}{365} = \$57,468.49$$
  - 增购席位延续至 **第 3 年分段**（完整 365 天，按第 3 年单价 $\$1,080$ 计算）：$\text{第 3 年增量费} = 100 \times \$1,080 = \$108,000.00$。
  - **修正单总额**：$\$57,468.49 + \$108,000.00 = \$165,468.49$，第 3 年 Exit ARR 升至 $600 \times \$1,080 = \$648,000$。

### 8. 双向 CRM 同步防环与销售佣金拆账（Commission Splits）

- **双向同步防死循环（Vector Clocks / 变更源标记）**：
  1. **变更源与事务 ID 过滤**：回写 CRM 时使用专属集成账号并写入 `Last_Sync_Tx_Id__c = <uuid>`；Webhook 监听器遇到集成账号触发或命中本地事务 ID 的回声事件直接丢弃。
  2. **字段级权威所有权**：用量为产品库单向同步至 CRM；负责人与辖区为 CRM 单向同步至产品库；共享字段维护单调递增版本号 `version_seq`。
  3. **规范化 `SHA-256` 短路与微批聚合**：映射字段哈希无变化则跳过；出站更新按父级 `AccountId` 分组排序后通过 **Salesforce Bulk API 2.0** 批量提交，规避 `UNABLE_TO_LOCK_ROW` 锁冲突。
- **销售佣金拆账与追回（Clawbacks）**：不可变佣金账本按角色拆分业绩——**主签 AE**（$100\%$ 新签 ACV 配额，超额触发 $15\%$ 加速器提成）、**SDR**（立项与赢单激励）、**售前 SE**（$2\% - 3\%$ 技术赢单叠加提成）及 **跨区联合拆账（Co-Sell $60\%/40\%$）**。若客户在 90–180 天 **追回窗口** 内坏账或解约，自动生成红字冲销分录从下期佣金扣回。

## 常见术语

| 术语 | 含义 |
| :--- | :--- |
| **L2C (Lead-to-Cash)** | 串联线索捕获、CRM 商机、CPQ 报价、电子签约、计费与 ERP 确收的架构 |
| **L2A (Lead-to-Account)** | 基于域名与邓白氏企业族谱，将个人线索匹配并挂载到母/子公司客户档案 |
| **DUNS Number (邓白氏编码)** | 9 位全球唯一企业标识，串联子公司、境内母公司与全球终极母公司 |
| **PQL (产品合格线索)** | 用量增速、席位裂变或企业门禁触发达阈值的高转化自助工作区 |
| **CPQ (配置、定价、报价)** | 校验 SKU 依赖互斥规则、计算阶梯/跨年价格、驱动审批并生成订单的引擎 |
| **MDQ (多维分段报价)** | 将多年期合同拆分为按年/按季分段，支持各分段配置不同数量与单价 |
| **Co-Terming (共期对齐)** | 期中增购时将到期日与主合同对齐，并按当前分段剩余有效天数折算费用 |
| **ACV / TCV / ARR** | **ACV**：年化合同额；**TCV**：多年期合同总额；**ARR**：年度经常性收入 |
| **Deal Desk (交易审查台)** | 横跨 RevOps、财务与法务的治理团队，审批非标折扣、账期与跨年阶梯 |
| **Clawback (佣金追回)** | 客户在留存窗口期内坏账或解约时，向销售追回已发提成的红字扣款机制 |

## 常见模式

### 模式一：期中增购共期（Co-Terming）整数分币折算引擎

严禁原地修改历史订单行，基于 UTC 纯日期算术与 `BigInt` 美分生成不可变的 **修正单增量行**：

```typescript
interface SubscriptionSegment {
  segmentIndex: number;
  startDate: string;          // YYYY-MM-DD
  endDate: string;            // YYYY-MM-DD (含当日)
  unitAnnualPriceCents: bigint;
}

function daysInclusive(a: string, b: string): number {
  const s = Date.UTC(+a.slice(0, 4), +a.slice(5, 7) - 1, +a.slice(8, 10));
  const e = Date.UTC(+b.slice(0, 4), +b.slice(5, 7) - 1, +b.slice(8, 10));
  return Math.round((e - s) / 86_400_000) + 1;
}

export function calculateCoTermAmendment(
  schedule: SubscriptionSegment[],
  amendDate: string,
  addedSeats: number
) {
  return schedule.filter((s) => s.endDate >= amendDate).map((s) => {
    const start = amendDate > s.startDate ? amendDate : s.startDate;
    const totalDays = daysInclusive(s.startDate, s.endDate);
    const activeDays = daysInclusive(start, s.endDate);
    const num = BigInt(addedSeats) * s.unitAnnualPriceCents * BigInt(activeDays) + BigInt(totalDays >> 1);
    return { segmentIndex: s.segmentIndex, start, end: s.endDate, activeDays, totalDays, proratedCents: num / BigInt(totalDays) };
  });
}
```

**实现要点：** `Date.UTC` 纯日历运算消除夏令时误差，兼容闰年（366 天），并将共期增购席位自动传导至后续分段。若客户要求 **30/360 计日惯例**，通过 `day_count_convention` 枚举切换。

### 模式二：幂等双向 CRM 同步状态账本

```sql
CREATE TABLE crm_sync_ledger (
  entity_type          VARCHAR(32) NOT NULL,
  internal_entity_id   UUID NOT NULL,
  crm_external_id      CHAR(18) NOT NULL,     -- 18 位大小写安全 Salesforce ID
  payload_sha256       CHAR(64) NOT NULL,     -- 映射字段规范化 SHA-256
  last_mutation_origin VARCHAR(16) NOT NULL,  -- 'APP' 或 'CRM'
  last_sync_tx_id      UUID NOT NULL,
  version_seq          BIGINT NOT NULL DEFAULT 1,
  PRIMARY KEY (entity_type, internal_entity_id)
);
```

收到 CRM Webhook 时，若 `event.Last_Sync_Tx_Id__c == last_sync_tx_id`（回声）或 `sha256(mapped_fields) == payload_sha256`（无变更）则丢弃；否则落库并将 `last_mutation_origin` 设为 `'CRM'`，出站 Worker 自动忽略 `'CRM'` 源记录。

## 踩坑提醒

- **混用 Salesforce 15 位大小写敏感 ID**：15 位 ID 在大小写不敏感 SQL Join 时会碰撞，必须统一存储 **18 位大小写安全 ID**。
- **凭商机阶段变更直接开通权益**：仅由完成双签且经 Deal Desk 核验的 **CPQ Order 激活事件** 触发权益下发与佣金计提。
- **自动化 L2A 覆写战略大客户负责人**：切勿对已锁定 `ownership_locked = true` 或有在途商机的母公司 Account 重跑轮询派单。
- **忽视 Salesforce 父级行锁冲突（`UNABLE_TO_LOCK_ROW`）**：并发更新同一 Account 下多个 Contact 会锁死父行，需按 `AccountId` 分组微批并按 ID 排序提交。
- **将一次性实施服务费混入 ARR**：实施服务包（SOW）混入 `ARR` 会虚增估值并多发佣金，每个 SKU 需标注 `revenue_type = 'RECURRING' | 'USAGE' | 'ONE_TIME'`。

## 速查表

| 架构层次 | 推荐实现方案 |
| :--- | :--- |
| **线索富化** | 采集 UTM 与企业邮箱；幂等去重；异步瀑布流（Clearbit $\rightarrow$ ZoomInfo）按主域名缓存 30 天 |
| **L2A 匹配** | 精确域名 $\rightarrow$ 9 位 DUNS $\rightarrow$ 回溯母公司树 $\rightarrow$ 区分集采与区域自治路由 |
| **SLA 路由** | 战略白名单校验 $\rightarrow$ 辖区切片 $\rightarrow$ 日历感知加权轮询 $\rightarrow$ 15 分钟 SLA 倒计时与超时改派 |
| **PQL 引擎** | 融合画像匹配度 + 用量裂变斜率 + 企业门禁触发；通过 Reverse ETL 注入 CRM 卡片 |
| **CPQ 审批** | SKU 依赖/互斥 DAG + 毛利底线拦截 + 并行/串行混合审批矩阵（编辑报价即重置审批） |
| **阶梯与共期** | 显式建模 MDQ 分段；基于 UTC 日期与 `BigInt` 美分计算当期折算额并传导至后续分段 |
| **双向同步** | 强制 18 位 Salesforce ID、`last_sync_tx_id` 回声过滤、规范化 `SHA-256` 比对、按父客户分组微批 |
| **佣金拆账** | 不可变多角色拆账账本（AE / SDR / SE / 渠道）、跨年分段确权，以及 90–180 天坏账自动冲销 |
