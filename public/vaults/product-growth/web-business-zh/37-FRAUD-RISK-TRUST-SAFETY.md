# 反欺诈风控引擎、信任安全与拒付经济学

## 这是什么？

任何在线收款、发放补贴或维护账户余额的互联网平台，都全天候面临自动化黑产、跨国盗刷团伙和恶意消费者的攻击。**反欺诈风控引擎、信任安全与拒付经济学**涵盖了实时风控决策流水线、身份核验协议以及交易争议（拒付）全生命周期管理——其核心是在最大化正常用户支付转化率的同时，将欺诈资损和卡组织罚款控制在生存红线内。

在许多开发者看来，支付只是调一次 Stripe 或 Adyen 接口，拿到 `200 OK` 即可发货。但事实上，**银行卡授权成功绝不等于资金落袋为安**。Visa、Mastercard 等卡组织赋予持卡人长达 120 天（特定场景达 540 天）的争议发起权。一旦发生**拒付（Chargeback）**，发卡行会强制从商户账户划走本金，加收不可退还的拒付处理费（$15–$50），并将该笔争议计入商户月度拒付率。

除盗刷外，风控与信任安全（Trust & Safety）团队还要守护全业务链路：防御撞库引起的**账户劫持（ATO）**、拦截几分钟刷爆数万美元网关费的**测卡攻击（Card Testing / BIN Attack）**、拆解利用模拟器群控和猫池薅光预算的**羊毛党团伙（Promo/Referral Abuse Rings）**，以及应对真实买家收货后谎称“未授权交易”的**友好欺诈（Friendly Fraud）**。

## 为什么要懂？

普通 Bug 仅影响体验，而风控与拒付失守会**直接导致公司破产或被永久剥夺信用卡收款资格**。

1. **每笔欺诈损失接近订单金额的 2 倍**：黑产用盗刷卡买走 $100 实物商品，商户不仅损失 $100 本金，还倒贴 $60 货值、$10 运费、不退还的通道费（~$3.20）及 $15–$25 拒付罚金。一单 $100 欺诈净亏超 $190，按 10% 净利率需 19 单正常交易才能填平。
2. **突破 0.9% 拒付红线会触发卡组织制裁**：一旦月度拒付率突破 **Visa VDMP/VAMP 的 0.9%** 或 **Mastercard ECM 的 1.0%**，收单行会启动监控计划、按单加收 $50–$100 罚金、冻结 10%–20% 流水作为 180 天滚动保证金（Rolling Reserve），甚至关停商户号并将法人列入全球黑名单 **MATCH 列表（TMF）**，5 年内无法在任何银行开户收款。
3. **误杀（False Positives）吞噬的营收高于欺诈本身**：若风控过严误拦 5% 正常用户（Insult Rate），不仅当次流失，更有 30%–50% 被拒买家永久流失。风控本质是欺诈资损与转化率的精确率-召回率博弈。
4. **申诉证据采集决定后端表结构设计**：依据 **Visa Compelling Evidence 3.0（CE 3.0）** 赢下友好欺诈申诉，必须关联同卡在 120–365 天前的两笔无争议交易并匹配设备指纹或 IP。若研发未持久化这些字段或过早清理日志，财务将彻底无法申诉。

## 业务流程

### 1. 实时同步风控与异步深度分析流水线

结账主链路无法容忍慢查询，成熟架构采用**同步快路径（SLA < 100ms）**与**异步深路径（秒级至天级）**双层解耦：

```html preview title="实时同步风控与异步深度分析流水线"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>实时同步风控与异步深度分析流水线</title>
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
      max-width: 1096px;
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
    svg { display: block; width: 100%; min-width: 1096px; }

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
    <h1>实时同步风控与异步深度分析流水线</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1096 1740" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="37-fraud-risk-trust-safety-0-0-title 37-fraud-risk-trust-safety-0-0-desc">
        <title id="37-fraud-risk-trust-safety-0-0-title">实时同步风控与异步深度分析流水线</title>
        <desc id="37-fraud-risk-trust-safety-0-0-desc">1. 实时同步风控与异步深度分析流水线：Architecture图，展示 Web / App 客户端 设备指纹 + 行为生物特征, WAF / 边缘限流层 JA3/JA4 TLS + ASN/代理识别 + PoW, 结账 / 登录 API 网关, 实时特征库 (Redis) 滑动窗口频次统计 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="37-fraud-risk-trust-safety-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="37-fraud-risk-trust-safety-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="37-fraud-risk-trust-safety-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="37-fraud-risk-trust-safety-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="37-fraud-risk-trust-safety-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#37-fraud-risk-trust-safety-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="168" y="424" width="708" height="676" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="180" y="428" width="164" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="262" y="439" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">2. 同步实时风控引擎 (S…</text>
        <rect class="dd-zone" x="268" y="1208" width="700" height="104" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="280" y="1212" width="108" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="334" y="1223" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">3. 同步决策结果</text>
        <path class="dd-line-muted" d="M 654,136 V 164 Q 654,172 646,172 H 530 Q 522,172 522,180 V 272" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 526,348 V 379 Q 526,384 521,384 H 521 Q 516,384 516,389 V 452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 512,508 V 537 Q 512,544 505,544 H 505 Q 498,544 498,551 V 628" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 494,688 V 716 Q 494,724 486,724 H 282 Q 274,724 274,732 V 840" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 530,688 V 732 Q 530,740 522,740 H 497 Q 489,740 489,748 V 840" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 566,688 V 748 Q 566,756 574,756 H 756 Q 764,756 764,764 V 840" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 278,900 V 928 Q 278,936 286,936 H 501 Q 509,936 509,944 V 1020" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 506,900 V 944 Q 506,952 514,952 H 547 Q 555,952 555,960 V 1020" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 506,1084 V 1112 Q 506,1120 498,1120 H 380 Q 372,1120 372,1128 V 1236" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 534,1084 V 1128 Q 534,1136 542,1136 H 610 Q 618,1136 618,1144 V 1236" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 562,1084 V 1144 Q 562,1152 570,1152 H 612 a 6,6 0 0,1 12,0 H 856 Q 864,1152 864,1160 V 1236" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 478,1084 V 1160 Q 478,1168 470,1168 H 378 a 6,6 0 0,0 -12,0 H 168 Q 160,1168 160,1176 V 1236" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 164,1292 V 1324 Q 164,1332 172,1332 H 511 Q 519,1332 519,1340 V 1416" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 522,1476 V 1504 Q 522,1512 514,1512 H 494 Q 486,1512 486,1520 V 1596" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 622,1296 V 1340 Q 622,1348 630,1348 H 980 Q 988,1348 988,1356 V 1520 Q 988,1528 980,1528 H 546 Q 538,1528 538,1536 V 1596" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 377,136 V 180 Q 377,188 385,188 H 516 a 6,6 0 0,1 12,0 H 996 Q 1004,188 1004,196 V 552 Q 1004,560 996,560 H 554 Q 546,560 546,568 V 628" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 443,136 V 196 Q 443,204 451,204 H 516 a 6,6 0 0,1 12,0 H 1012 Q 1020,204 1020,212 V 764 Q 1020,772 1012,772 H 770 a 6,6 0 0,0 -12,0 H 559 Q 551,772 551,780 V 840" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#37-fraud-risk-trust-safety-0-0-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 278,900 V 928 Q 278,936 286,936 H 501 Q 509,936 509,944 V 1020"/>
        <rect class="dd-mask" x="419" y="1101" width="40" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="439" y="1110" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ALLOW</text>
        <rect class="dd-mask" x="626" y="1180" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="658" y="1189" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CHALLENGE</text>
        <rect class="dd-mask" x="693" y="1133" width="40" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="713" y="1142" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">BLOCK</text>
        <rect class="dd-mask" x="494" y="1547" width="60" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="524" y="1558" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">发现团伙</text>
        <rect class="dd-mask" x="721" y="1507" width="84" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="763" y="1518" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">高客单价订单</text>
        <rect class="dd-mask" x="696" y="183" width="72" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="732" y="194" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">重训与校准</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Web / App 客户端, WAF / 边缘限流层, 延迟真实标签回流 (30–90 天)">
          <rect class="dd-mask" x="564" y="76" width="180" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="564" y="76" width="180" height="60" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="654" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Web / App 客户端</text>
          <text class="dd-txt-muted" x="654" y="119" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">设备指纹 + 行为生物特征</text>
          <rect class="dd-mask" x="408" y="272" width="228" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="408" y="272" width="228" height="76" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="522" y="298" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">WAF / 边缘限流层</text>
          <text class="dd-txt-muted" x="522" y="316" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">JA3/JA4 TLS + ASN/代理识别 +</text>
          <text class="dd-txt-muted" x="522" y="331" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">PoW</text>
          <rect class="dd-mask" x="300" y="76" width="212" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="300" y="76" width="212" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="406" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">延迟真实标签回流 (30–90 天)</text>
          <text class="dd-txt-muted" x="406" y="119" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">TC40 / SAFE / RDR / 拒付</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 结账 / 登录 API 网关">
          <rect class="dd-mask" x="436" y="452" width="168" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="436" y="452" width="168" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="520" y="484" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">结账 / 登录 API 网关</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 实时特征库 (Redis)">
          <rect class="dd-mask" x="444" y="628" width="156" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="444" y="628" width="156" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="522" y="653" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">实时特征库 (Redis)</text>
          <text class="dd-txt-muted" x="522" y="671" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">滑动窗口频次统计</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 确定性规则引擎, 线上主模型 (Champion ML), 影子模型 (Shadow ML)">
          <rect class="dd-mask" x="184" y="840" width="180" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="184" y="840" width="180" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="274" y="865" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">确定性规则引擎</text>
          <text class="dd-txt-muted" x="274" y="883" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">硬拦截、白名单、频次阈值</text>
          <rect class="dd-mask" x="416" y="840" width="200" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="416" y="840" width="200" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="516" y="866" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">线上主模型 (Champion ML)</text>
          <text class="dd-txt-muted" x="516" y="884" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">LightGBM / XGBoost (0–999)</text>
          <rect class="dd-mask" x="668" y="840" width="192" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="668" y="840" width="192" height="60" rx="20" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <text class="dd-txt-ink" x="764" y="865" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">影子模型 (Shadow ML)</text>
          <text class="dd-txt-muted" x="764" y="883" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">旁路打分记录 (不干预线上)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 风控决策路由器">
          <rect class="dd-mask" x="444" y="1020" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="444" y="1020" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="452" y="1026" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="472" y="1035" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="520" y="1063" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">风控决策路由器</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: 低风险 (Score &lt; 300), 中风险 (Score 300–750), 高风险 (Score &gt; 750)">
          <rect class="dd-mask" x="284" y="1236" width="176" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="284" y="1236" width="176" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="372" y="1261" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">低风险 (Score &lt; 300)</text>
          <text class="dd-txt-muted" x="372" y="1279" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">无感放行 / TRA 豁免</text>
          <rect class="dd-mask" x="512" y="1236" width="212" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="512" y="1236" width="212" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="618" y="1261" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">中风险 (Score 300–750)</text>
          <text class="dd-txt-muted" x="618" y="1279" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">3DS2 挑战 / OTP / 延迟发货</text>
          <rect class="dd-mask" x="776" y="1236" width="176" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="776" y="1236" width="176" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="864" y="1261" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">高风险 (Score &gt; 750)</text>
          <text class="dd-txt-muted" x="864" y="1279" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">直接拒绝 / 通用报错</text>
          <rect class="dd-mask" x="88" y="1236" width="144" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="1236" width="144" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="160" y="1268" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">事件总线 (Kafka)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: 图谱与团伙关联分析">
          <rect class="dd-mask" x="424" y="1416" width="196" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="424" y="1416" width="196" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="522" y="1441" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">图谱与团伙关联分析</text>
          <text class="dd-txt-muted" x="522" y="1459" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">女巫网络、共享设备/卡/地址</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: 人工审核队列">
          <rect class="dd-mask" x="436" y="1596" width="168" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="436" y="1596" width="168" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="520" y="1621" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">人工审核队列</text>
          <text class="dd-txt-muted" x="520" y="1639" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">高客单价实物发货前复核</text>
        </g>
        <line class="dd-rule" x1="40" y1="1688" x2="1056" y2="1688" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1704" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1716" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1724" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-security" x="150" y="1716" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="170" y="1724" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-backend" x="280" y="1716" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="300" y="1724" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="395" y="1716" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="1724" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-optional" x="505" y="1716" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="525" y="1724" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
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

### 2. 设备指纹与行为生物特征

黑产会清空 Cookie、轮换住宅代理并伪造 `User-Agent`。客户端 SDK 需采集多维信号识别真实身份：
- **软硬件指纹**：通过隐藏 Canvas 2D/WebGL 渲染哈希、`AudioContext` 振荡器特征、字体列表、WebRTC 局域网 IP、屏幕分辨率及系统时区与 IP 归属地交叉比对生成唯一 `device_id`。
- **TLS 握手特征（JA3 / JA4）与 ASN**：边缘网关提取 TLS ClientHello 加密套件与 HTTP/2 帧参数。伪装成 Chrome 的 Python 脚本会被 JA4 指纹瞬间识破；结合 ASN 可识别机房 IP、VPN 与住宅代理。
- **反指纹浏览器与模拟器**：针对 Multilogin、Dolphin Anty 及安卓模拟器，SDK 会检测 `HTMLCanvasElement.prototype.toDataURL` 等原生原型链是否被 Hook 注入噪点，以及手机陀螺仪/加速度计是否呈绝对静止的“零微颤”异常。
- **行为生物特征**：正常用户输卡号有停顿、偶发 `Backspace` 和弧形鼠标轨迹；盗刷者常在卡号框直接触发粘贴事件（`Ctrl+V` / `paste`）或使用自动化脚本（`webdriver=true`）。**“陌生设备指纹 + 卡号框粘贴事件”**是极高置信度的盗刷信号。

### 3. 规则引擎与影子机器学习（Shadow ML）

- **实时特征库（滑动窗口频次）**：利用 Redis `ZSET` 或 Flink 在 10ms 内计算特征，如 `单设备1h尝试不同卡数`、`单IP 24h登录账号数`、`单用户15m CVV错误次数`、`IP与账单邮编距离`。
- **确定性规则引擎**：执行可解释布尔逻辑（如 `IF 单设备1h换卡 > 3 AND IP国 != 发卡国 THEN BLOCK`），应对凌晨突发攻击可在 30 秒内热更新生效。
- **GBDT 模型与影子模式（Shadow Mode）**：LightGBM / XGBoost 综合 200+ 维特征输出风险分（`0–999`）。新模型上线前必须以**影子模式**旁路运行，实时记录预测分但不干预交易，验证无误杀漂移后再切流转正。
- **标签延迟与拒绝推断**：拒付标签滞后 30–90 天，且被拦订单无真实标签。团队利用 TC40 预警等早期信号作代理标签，并放行 0.5% 随机探索流量（Control Group）测算真实误杀率。

### 4. 3DS2 责任转移与 PSD2 TRA 豁免

- **无感（Frictionless）与挑战（Challenge）流程**：3DS2 在后台向发卡行传输 100+ 项设备与订单遥测数据。发卡行信任则静默通过（**无感流程**）；存疑则拉起银行 App 生物识别或短信验证（**挑战流程**）。
- **责任转移（Liability Shift）与 ECI 编码**：通过 3DS2（Visa 返回 **ECI 05**、Mastercard 返回 **ECI 02**，或尝试认证返回 **ECI 06/01**）后，欺诈类拒付（如 Visa 10.4）的财务损失责任从**商户**转移至**发卡行**（注：不覆盖“未收到货”等消费纠纷；若 3DS 欺诈率超标，卡组织会吊销保护）。
- **欧盟 PSD2 SCA 与 TRA 豁免**：为避免弹窗拉低 8%–15% 转化率，可申请豁免：
  1. **小额豁免**：单笔 **< €30**（连续 ≤ 5 次或累计 ≤ €100）。
  2. **MIT（商户发起交易）**：首次 3DS2 认证并记录 `scheme_transaction_id` 后的周期性订阅扣款。
  3. **TRA（交易风险分析）豁免**：按收单行整体欺诈率分档免除挑战：**€100**（欺诈率 `< 0.13%`）、**€250**（`< 0.06%`）、**€500**（`< 0.01%`）。申请 TRA 豁免时欺诈责任仍由商户承担。

### 5. 争议前拦截与拒付再请款（Representment）全流程

```html preview title="争议前拦截与拒付再请款（Representment）全流程"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>争议前拦截与拒付再请款（Representment）全流程</title>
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
    <h1>争议前拦截与拒付再请款（Representment）全流程</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1860" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="37-fraud-risk-trust-safety-1-1-title 37-fraud-risk-trust-safety-1-1-desc">
        <title id="37-fraud-risk-trust-safety-1-1-title">争议前拦截与拒付再请款（Representment）全流程</title>
        <desc id="37-fraud-risk-trust-safety-1-1-desc">5. 争议前拦截与拒付再请款（Representment）全流程：Architecture图，展示 持卡人完成交易 ($120) T+1 完成清算, 持卡人联系发卡行 “我不认识这笔扣款”, Order Insight / Consumer Clarity?, 争议在发卡行端撤销 $0 资损, 0 拒付率影响 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="37-fraud-risk-trust-safety-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="37-fraud-risk-trust-safety-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="37-fraud-risk-trust-safety-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="37-fraud-risk-trust-safety-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="37-fraud-risk-trust-safety-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#37-fraud-risk-trust-safety-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 478,136 V 172 H 482 V 240" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 486,300 V 329 Q 486,336 479,336 H 479 Q 472,336 472,343 V 404" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 457,472 V 500 Q 457,508 449,508 H 366 Q 358,508 358,516 V 592" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 503,472 V 516 Q 503,524 511,524 H 582 Q 590,524 590,532 V 592" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 594,652 V 680 Q 594,688 586,688 H 498 Q 490,688 490,696 V 756" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 513,828 V 856 Q 513,864 521,864 H 610 Q 618,864 618,872 V 948" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 463,828 V 872 Q 463,880 455,880 H 346 Q 338,880 338,888 V 948" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 342,1024 V 1052 Q 342,1060 350,1060 H 460 Q 468,1060 468,1068 V 1128" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 449,1200 V 1228 Q 449,1236 441,1236 H 356 Q 348,1236 348,1244 V 1336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 507,1200 V 1244 Q 507,1252 515,1252 H 568 Q 576,1252 576,1260 V 1320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 580,1412 V 1440 Q 580,1448 572,1448 H 483 Q 475,1448 475,1456 V 1516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 453,1580 V 1608 Q 453,1616 445,1616 H 340 Q 332,1616 332,1624 V 1700" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 499,1580 V 1624 Q 499,1632 507,1632 H 614 Q 622,1632 622,1640 V 1708" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#37-fraud-risk-trust-safety-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 486,300 V 329 Q 486,336 479,336 H 479 Q 472,336 472,343 V 404"/>
        <rect class="dd-mask" x="330" y="487" width="156" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="408" y="498" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">客户看到小票/IP/商品后…</text>
        <rect class="dd-mask" x="486" y="531" width="120" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="546" y="542" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">坚持申报盗刷或争议</text>
        <rect class="dd-mask" x="516" y="843" width="100" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="566" y="854" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">命中: 自动退款</text>
        <rect class="dd-mask" x="352" y="859" width="96" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="400" y="870" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">未命中或未开通</text>
        <rect class="dd-mask" x="344" y="1215" width="108" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="398" y="1226" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">低金额 / 证据弱</text>
        <rect class="dd-mask" x="470" y="1231" width="144" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="542" y="1242" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">满足 CE 3.0 / 证据强</text>
        <rect class="dd-mask" x="362" y="1595" width="60" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="392" y="1606" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">商户胜诉</text>
        <rect class="dd-mask" x="530" y="1611" width="60" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="560" y="1622" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">商户败诉</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 持卡人完成交易 ($120), 持卡人联系发卡行">
          <rect class="dd-mask" x="392" y="76" width="172" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="76" width="172" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">持卡人完成交易 ($120)</text>
          <text class="dd-txt-muted" x="478" y="119" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">T+1 完成清算</text>
          <rect class="dd-mask" x="408" y="240" width="148" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="408" y="240" width="148" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="265" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">持卡人联系发卡行</text>
          <text class="dd-txt-muted" x="482" y="283" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">“我不认识这笔扣款”</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Order Insight /">
          <rect class="dd-mask" x="404" y="404" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="404" y="404" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="412" y="410" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="432" y="419" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="441" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Order Insight /</text>
          <text class="dd-txt-muted" x="480" y="459" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Consumer Clarity?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 争议在发卡行端撤销, 发卡行提交欺诈预警">
          <rect class="dd-mask" x="272" y="592" width="172" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="272" y="592" width="172" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="358" y="617" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">争议在发卡行端撤销</text>
          <text class="dd-txt-muted" x="358" y="635" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">$0 资损, 0 拒付率影响</text>
          <rect class="dd-mask" x="496" y="592" width="188" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="592" width="188" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="590" y="618" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">发卡行提交欺诈预警</text>
          <text class="dd-txt-muted" x="590" y="636" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Visa TC40 / Mastercard SAFE</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 命中 Verifi RDR 或">
          <rect class="dd-mask" x="400" y="756" width="160" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="756" width="160" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="762" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="428" y="771" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="794" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">命中 Verifi RDR 或</text>
          <text class="dd-txt-muted" x="480" y="812" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Ethoca 自动规则?</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 争议前自动退款完成, 生成正式拒付单 (TC15), 评估申诉价值">
          <rect class="dd-mask" x="504" y="948" width="228" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="504" y="948" width="228" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="618" y="974" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">争议前自动退款完成</text>
          <text class="dd-txt-muted" x="618" y="992" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">损失: $120 + $15 预警费 · 不生</text>
          <text class="dd-txt-muted" x="618" y="1007" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">成正式拒付 (保住 0.9% VDMP!)</text>
          <rect class="dd-mask" x="224" y="948" width="228" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="224" y="948" width="228" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="338" y="974" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">生成正式拒付单 (TC15)</text>
          <text class="dd-txt-muted" x="338" y="992" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">扣款 $120 + $20 拒付罚款 · 计入</text>
          <text class="dd-txt-muted" x="338" y="1007" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">0.9% VDMP / ECM 拒付率分子!</text>
          <rect class="dd-mask" x="384" y="1128" width="188" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="1128" width="188" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="1134" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="412" y="1143" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="478" y="1166" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">评估申诉价值</text>
          <text class="dd-txt-muted" x="478" y="1184" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">满足 CE 3.0 或高客单价?</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: 接受拒付止损, 提交再请款证据包 (Representment)">
          <rect class="dd-mask" x="272" y="1336" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="272" y="1336" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="340" y="1368" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">接受拒付止损</text>
          <rect class="dd-mask" x="460" y="1320" width="232" height="92" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="460" y="1320" width="232" height="92" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="576" y="1346" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">提交再请款证据包</text>
          <text class="dd-txt-ink" x="576" y="1361" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Representment)</text>
          <text class="dd-txt-muted" x="576" y="1379" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">2+ 笔历史无争议交易 (120–365 天</text>
          <text class="dd-txt-muted" x="576" y="1394" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">前) · 匹配 IP/设备指纹 + 妥投证…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: 发卡行审核证据">
          <rect class="dd-mask" x="404" y="1516" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="1516" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="1522" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="432" y="1531" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="1559" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">发卡行审核证据</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: 追回本金 ($120), 认赔或发起卡组织仲裁 ($500+ 费)">
          <rect class="dd-mask" x="224" y="1700" width="232" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="224" y="1700" width="232" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="340" y="1726" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">追回本金 ($120)</text>
          <text class="dd-txt-muted" x="340" y="1744" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(除争议前 CE 3.0 拦截外， · 正式</text>
          <text class="dd-txt-muted" x="340" y="1759" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">拒付仍计入月度拒付率分子!)</text>
          <rect class="dd-mask" x="508" y="1708" width="228" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="508" y="1708" width="228" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="622" y="1740" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">认赔或发起卡组织仲裁 ($500+ 费)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1808" x2="920" y2="1808" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1824" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1836" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1844" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1836" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1844" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### 6. 卡组织 0.9% 阈值、早期预警与 Visa CE 3.0

- **Visa VDMP / VAMP 与 Mastercard ECM 红线**：**Visa VDMP 标准红线**为月拒付率 **≥ 0.9%** 且月拒付 **≥ 100 笔**（$\text{当月拒付笔数} \div \text{当月清算总笔数}$）；**Mastercard ECM** 为 **1.0%–1.5%** 且 **≥ 100 笔**（分母为上月交易数）。Visa 统一后的 **VAMP** 计划将 TC40 欺诈与 TC15 拒付合并考核。达 **1.8% 且 ≥ 1,000 笔**即触发严重违规，面临按单 $50–$100 重罚及 **MATCH 黑名单**清退。
- **早期欺诈预警（TC40 / SAFE）与争议前自动退款（Verifi RDR / Ethoca）**：**TC40 / SAFE** 是非财务欺诈通知，早于正式拒付数天到达，后端需立即封号、截停未发货包裹。**Verifi Order Insight & RDR**（Visa）与 **Ethoca**（Mastercard）在正式拒付（TC15）生成前介入，按规则自动退款（仅付 $15–$25 预警费），**避免计入 0.9% VDMP/ECM 拒付率**。
- **Visa Compelling Evidence 3.0（CE 3.0）**：针对 **10.4（无卡欺诈）** 友好欺诈，提供**同卡在争议前 120–365 天内清算的至少 2 笔无争议交易**，在 `User ID`、`IP 地址`、`收货地址`、`设备指纹 Device ID` 4 项中**至少匹配 2 项**，且**其中至少 1 项必须是 `IP 地址` 或 `设备指纹`**，即可强制逆转责任由发卡行买单。

## 常见术语

| 术语 | 解释 |
| --- | --- |
| **Chargeback（拒付）** | 发卡行强制撤回交易本金，加收 $15–$50 罚金并计入卡组织拒付率。 |
| **Representment（再请款）** | 商户提交妥投证明、日志或 CE 3.0 证据包抗辩拒付以追回本金。 |
| **Friendly Fraud（友好欺诈）** | 真实持卡人消费后向银行谎称“未授权交易”或“未收到货”白嫖商品。 |
| **ATO（账户劫持）** | 通过撞库、钓鱼或会话劫持登录老用户账号，盗刷绑卡或提现余额。 |
| **Card Testing（测卡/BIN 攻击）** | 脚本利用卡库或按 6/8 位 BIN + Luhn 算法生成卡号，批量测试活卡。 |
| **Promo / Sybil Abuse（羊毛党）** | 用模拟器群控、猫池虚拟号与代理批量注册假号，套取新客券与拉新奖。 |
| **3DS2 & Liability Shift** | EMV 3DS2 认证（`ECI 05`/`02`）将盗刷拒付责任从商户转移给发卡行。 |
| **TRA Exemption** | 欧盟 PSD2 下低欺诈率收单行对 €100/€250/€500 内交易免除 3DS 挑战。 |
| **VDMP / VAMP / ECM** | Visa 与 Mastercard 监控计划，突破 0.9% 或 1.0% 将面临重罚与清退。 |
| **TC40 / SAFE** | Visa（TC40）与 Mastercard（SAFE）早于正式拒付下发的欺诈预警通知。 |
| **Verifi RDR / Ethoca** | 卡组织争议前拦截网，通过自动退款阻止争议变成正式 TC15 拒付单。 |
| **Visa CE 3.0** | 凭 120–365 天前 2 笔以上同卡无争议交易匹配 IP/设备指纹击败 10.4 拒付。 |
| **Shadow Mode（影子模式）** | 新模型线上旁路打分落库但不拦截真实用户，安全验证误杀率。 |
| **MATCH List（TMF 黑名单）** | 因拒付超标被清退的商户及法人 5 年期全球收单禁入黑名单。 |

## 常见模式

### 模式一：防御测卡攻击（Card Testing / BIN Attacks）

脚本用 Luhn 算法枚举卡号冲击绑卡或小额接口。即使 99% 失败，网关仍按次收 **$0.05–$0.15 授权费**。
- **防御**：严禁未登录或无 Cloudflare Turnstile / PoW 令牌直接创建 `PaymentIntent`；Redis 按 `user_id`（15m 限败 3 次）、`device_id`、`/24 IPv4` 限流；设 **BIN 熔断器**（单 BIN 5m 全站失败超 20 次强制开启 3DS2 + 验证码）；对硬拒绝码（`stolen_card`）本地拉黑卡指纹，严禁重复提交。

### 模式二：拆解促销与拉新羊毛党团伙（Sybil Defense）

- **防御**：归一化邮箱别名（`u.s.e.r+1@gmail.com`）并拦截 VoIP 猫池虚拟号；凭硬件 `device_id` 与网关 `card.fingerprint` 唯一去重；对收货地址做标准化 + **Jaro-Winkler / 编辑距离模糊匹配**与 Geohash 聚类，揪出篡改门牌号（`"Apt 4B"` vs `"#4-B"`）的集运点；构建“账号-设备-卡-地址”连通图拦截星型女巫网络，并将拉新返现设为**冻结托管态（Pending Escrow）**，待妥投满 14 天无退款后再解冻。

### 模式三：防御账户劫持（ATO）与资产洗劫

- **防御**：登录检测**不可能的位移（时速 > 900 km/h）**与新设备，强制二次验证（Passkey/TOTP）；对买礼品卡、改手机/邮箱、换提现卡实行**零信任动作门禁**；修改凭据后自动触发 **24–72 小时提现冷静期**，并向**旧邮箱/手机**发送一键冻结链接。

### 模式四：动态 3DS2 路由与 RDR 弹性防御

- **策略**：`风险分 < 250` 走无感或 **TRA 豁免**；`250–700` 触发 **3DS2** 拿责任转移；`> 700` 直接网关前**硬拦截**（避免污染 3DS 欺诈率）。同时动态调节 **RDR**：拒付率 `< 0.45%` 时仅自动退 `< $50` 争议（大额走 CE 3.0 申诉）；逼近 `0.65%` 时将自动退款上限提至 `$500+` 死守 0.9% 红线。

## 踩坑提醒

- **按 IP 一刀切封禁**：移动网络 **CGNAT** 会让同城数千名正常用户共用一个公网 IP，必须结合 `device_id` 与 JA4 指纹。
- **拒付后客服又手动退款（双重退款）**：拒付发生时银行已划走资金，收到 `chargeback.created` 或 `rdr.alert` Webhook 必须毫秒级锁死后台退款按钮。
- **报错信息泄露风控规则**：切勿返回 `"单设备换卡超 3 次"`，对外统一返回通用支付失败。
- **重试硬拒绝码（Hard Declines）**：重试 `stolen_card`、`invalid_account` 会被卡组织按次罚款 $0.10–$1.50。
- **误以为申诉赢了就不算拒付率**：正式拒付（TC15）一旦生成，无论申诉输赢都计入 0.9% 分子（除非在争议前通过 RDR 或 CE 3.0 拦截）。
- **日志只留 30 天导致丧失 CE 3.0 资格**：CE 3.0 要求匹配 **120–365 天前**的订单，需依据 GDPR 第 6(1)(f) 条将 IP 与设备指纹留存 13–18 个月。

## 速查表

```
实时风控 SLA 与分层架构：
  同步快路径 (< 100ms)：边缘 WAF (JA4+ASN) → Redis 滑动窗口特征 → 规则引擎 + GBDT 主模型
  决策分档：0–299 ALLOW (无感/TRA) | 300–749 CHALLENGE (3DS2/OTP) | 750–999 BLOCK (硬拦截)
  异步深路径：Kafka → 图计算女巫团伙聚类 → 人工审核台 → 30-90 天拒付标签回流

卡组织拒付监控红线（VDMP / VAMP / ECM）：
  公式：当月拒付笔数 / 当月清算总笔数（Mastercard 分母为上月交易笔数）
  安全区：< 0.50% | 预警：0.65% (≥75笔) | 违规：0.90% (Visa ≥100笔) / 1.0% (MC)
  严重违规：1.80% (≥1,000笔) → $50-$100/笔罚款 + 180天滚动保证金 + MATCH 黑名单清退

欧盟/英国 PSD2 SCA 与 TRA 豁免档位：
  小额豁免：< €30 | TRA €100 (< 0.13%) | TRA €250 (< 0.06%) | TRA €500 (< 0.01%)

Visa Compelling Evidence 3.0 (CE 3.0) 必存清单（应对 10.4 友好欺诈）：
  [x] 同卡至少 2 笔历史无争议交易，且清算时间在争议日前 120 至 365 天之间
  [x] 4 项匹配至少 2 项：User ID / IP 地址 / 收货地址 / 设备指纹（必含 IP 或 设备指纹 之一）
```
