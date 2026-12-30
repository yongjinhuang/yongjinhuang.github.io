# 跨境电商、全球税务合规（VAT/Sales Tax）、外汇与清关

## 这是什么？

把实物商品或 SaaS 订阅卖给海外用户，表面看只是翻译文案、展示欧元或日元价格、给 Stripe 传个币种代码。但在冰山之下，**跨境电商、全球税务合规（VAT/Sales Tax）、外汇（FX）与海关清关**交织成一张由各国主权税法、本地支付清算轨、汇率点差及边境清关协议构成的复杂网络，直接决定出海业务是盈利扩张还是陷入合规灾难。

当企业向德国、巴西或日本买家收款时，四个底层系统同时碰撞：
1. **全球间接税合规（Sales Tax / VAT / GST）**：各国税法要求远程卖家根据**买家所在地**计算、代扣并申报消费税——哪怕你在当地没有员工或服务器。
2. **本地收单与本地支付方式（LPMs）**：用美国或香港主体直接刷欧洲、拉美买家的卡，不仅承担 1.5%–2.0% 跨境交换费罚金、面临低 15%–30% 的授权通过率，还会流失超 50% 习惯非卡支付的海外消费者（巴西 **PIX**、荷兰 **iDEAL**、印度 **UPI**、日本便利店付现 **Konbini**）。
3. **全生命周期外汇滑点（FX Slippage）**：订单经历定价、预授权（Auth）、请款（Capture）、清算与退款。若买家付欧元（`展示币种 Presentment`），商户收美元（`结算币种 Settlement`），延迟请款或跨月退款时的汇率波动与通道换汇点差会造成无对冲汇损。
4. **海关编码（HS Code）与到岸总成本（Landed Cost）**：跨境实物包裹必须申报 **HS 编码**、完税价格、关税与进口增值税，并选择 **DDP（完税后交货）** 或 **DDU/DAP（未完税交货）**——直接决定包裹顺畅妥投还是在买家门口被拒收。

## 为什么要懂？

工程师常在结账、发票和订单状态机里硬编码本土假设，出海时极易踩雷：
1. **漏收税款直接从公司营收硬扣（外加 20%–50% 罚金）**：突破美国各州税务关联（Nexus）或欧盟阈值后若漏收 20% 英国 VAT 或 8.25% 德州销售税，你无法事后找客户补税。税局审计会直接从公司账户划扣应缴税额与高额滞纳金。
2. **政府税务验证接口（如欧盟 VIES）每周都在宕机**：欧洲 B2B 客户输入有效欧盟 VAT 税号后依法享受 **0% 逆向征收（Reverse Charge）**。但欧盟 **VIES 接口**实时转发请求至 27 国税局数据库，多国节点每周停机维护。若结账页同步强依赖 VIES 且无降级策略，欧洲 B2B 结账将频繁瘫痪。
3. **异步本地支付（Konbini / Boleto）击穿同步库存锁**：信用卡 2 秒出结果，而日本 **Konbini** 和巴西 **Boleto** 允许买家在 **1–5 天内**线下付现，巴西 **PIX** 二维码也有 15–60 分钟有效期。若下单即硬锁稀缺库存 5 天，竞对可零成本锁空全站库存；若过早释放库存，3 天后收到现金到账 Webhook 就会严重超卖。
4. **DDU 未完税发货与退款汇损静默掏空毛利**：用 **DDU** 发实物包裹，快递员会在买家门口索要关税 + **$15–$25 代垫手续费**，导致 15%–30% 包裹被拒收，商户倒贴往返国际运费并输掉“未收到货”拒付。

## 业务流程

### 1. 本地直连收单 vs. 名义商户（Merchant of Record, MoR）

在写计税或支付代码前，必须选定合规模式：自建税务收单栈（**Direct Local Acquiring + Tax Engine**），或外包给 **名义商户（MoR，如 Paddle、Global-e、Lemon Squeezy、FastSpring）**。

```html preview title="本地直连收单 vs. 名义商户（Merchant of Record, MoR）"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>本地直连收单 vs. 名义商户（Merchant of Record, MoR）</title>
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
      max-width: 1132px;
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
    svg { display: block; width: 100%; min-width: 1132px; }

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
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>本地直连收单 vs. 名义商户（Merchant of Record, MoR）</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1132 1216" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="38-cross-border-tax-fx-0-0-title 38-cross-border-tax-fx-0-0-desc">
        <title id="38-cross-border-tax-fx-0-0-title">本地直连收单 vs. 名义商户（Merchant of Record, MoR）</title>
        <desc id="38-cross-border-tax-fx-0-0-desc">1. 本地直连收单 vs. 名义商户（Merchant of Record, MoR）：Architecture图，展示 海外买家 支付 €120 (含 €20 VAT), 你的公司 (账单与税票上的法定卖家), 税务引擎 (Stripe Tax / Avalara) 屋顶级地理编码 + VIES 校验, 全球网关 (Adyen / Stripe) 走欧盟/英国/巴西本地收单主体 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="38-cross-border-tax-fx-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="38-cross-border-tax-fx-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="38-cross-border-tax-fx-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="38-cross-border-tax-fx-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="38-cross-border-tax-fx-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#38-cross-border-tax-fx-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 430,148 V 179 Q 430,184 425,184 H 425 Q 420,184 420,189 V 268" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 391,340 V 368 Q 391,376 383,376 H 198 Q 190,376 190,384 V 508" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 449,340 V 392 H 452 V 516" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 444,588 V 624 Q 444,632 452,632 H 1020 Q 1028,632 1028,640 V 816 Q 1028,824 1020,824 H 556 Q 548,824 548,832 V 892" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 552,956 V 987 Q 552,992 547,992 H 547 Q 542,992 542,997 V 1060" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 670,148 V 197 Q 670,200 667,200 H 667 Q 664,200 664,203 V 268" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#38-cross-border-tax-fx-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 627,340 V 400 Q 627,408 635,408 H 696 Q 704,408 704,416 V 520" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 676,340 V 416 Q 676,424 684,424 H 698 a 6,6 0 0,1 12,0 H 924 Q 932,424 932,432 V 520" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 725,340 V 432 Q 725,440 733,440 H 926 a 6,6 0 0,1 12,0 H 1036 Q 1044,440 1044,448 V 640 Q 1044,648 1036,648 H 1034 a 6,6 0 0,0 -12,0 H 564 Q 556,648 556,656 V 716" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 670,148 V 197 Q 670,200 667,200 H 667 Q 664,200 664,203 V 268"/>
        <rect class="dd-mask" x="428" y="219" width="60" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="458" y="230" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">1. 结账</text>
        <rect class="dd-mask" x="248" y="355" width="84" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="290" y="366" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">2. 实时计税</text>
        <rect class="dd-mask" x="460" y="447" width="108" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="514" y="458" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">3. 本地收单路由</text>
        <rect class="dd-mask" x="658" y="611" width="156" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="736" y="622" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">4. 净额清算 (€116.50)</text>
        <rect class="dd-mask" x="550" y="1019" width="156" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="628" y="1030" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">5. 自行在 40+ 税区申报</text>
        <rect class="dd-mask" x="672" y="227" width="108" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="726" y="238" fill="#bf4520" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">1. 向 MoR 购买</text>
        <rect class="dd-mask" x="712" y="457" width="156" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="790" y="468" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">2. MoR 自持全球主体、…</text>
        <rect class="dd-mask" x="722" y="403" width="164" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="804" y="414" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">3. MoR 申报缴纳 €20 V…</text>
        <rect class="dd-mask" x="720" y="655" width="160" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="800" y="666" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">4. 批发价结算 (€93.00…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 海外买家, 海外买家">
          <rect class="dd-mask" x="336" y="76" width="188" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="336" y="76" width="188" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="344" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="358" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="430" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">海外买家</text>
          <text class="dd-txt-muted" x="430" y="132" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">支付 €120 (含 €20 VAT)</text>
          <rect class="dd-mask" x="576" y="76" width="188" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="576" y="76" width="188" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="584" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="598" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="670" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">海外买家</text>
          <text class="dd-txt-muted" x="670" y="132" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">支付 €120 (含 €20 VAT)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 你的公司, 名义商户 (MoR)">
          <rect class="dd-mask" x="328" y="268" width="184" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="328" y="268" width="184" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="336" y="274" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="350" y="283" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="420" y="306" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">你的公司</text>
          <text class="dd-txt-muted" x="420" y="324" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(账单与税票上的法定卖家)</text>
          <rect class="dd-mask" x="564" y="268" width="208" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="564" y="268" width="208" height="72" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="572" y="274" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="588" y="283" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="668" y="306" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">名义商户 (MoR)</text>
          <text class="dd-txt-muted" x="668" y="324" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(账单与发票上的法定转售卖家)</text>
          <text class="dd-wm-accent" x="764" y="334" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 税务引擎 (Stripe Tax / Avalara), 全球网关 (Adyen / Stripe), MoR 本地收单与全球税号矩阵">
          <rect class="dd-mask" x="88" y="508" width="204" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="88" y="508" width="204" height="88" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="96" y="514" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="110" y="523" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="190" y="547" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">税务引擎 (Stripe Tax /</text>
          <text class="dd-txt-ink" x="190" y="562" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Avalara)</text>
          <text class="dd-txt-muted" x="190" y="580" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">屋顶级地理编码 + VIES 校验</text>
          <rect class="dd-mask" x="344" y="516" width="208" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="344" y="516" width="208" height="72" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="352" y="522" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="368" y="531" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="448" y="554" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">全球网关 (Adyen / Stripe)</text>
          <text class="dd-txt-muted" x="448" y="572" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">走欧盟/英国/巴西本地收单主体</text>
          <rect class="dd-mask" x="604" y="520" width="200" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="604" y="520" width="200" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="612" y="526" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="626" y="535" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="704" y="563" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">MoR 本地收单与全球税号矩阵</text>
          <rect class="dd-mask" x="856" y="520" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="856" y="520" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="864" y="526" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="878" y="535" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="932" y="563" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">全球各国税务局</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 你的公司">
          <rect class="dd-mask" x="444" y="716" width="208" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="444" y="716" width="208" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="452" y="722" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="466" y="731" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="548" y="754" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">你的公司</text>
          <text class="dd-txt-muted" x="548" y="772" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(零海外报税、零海外主体维护)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 你的多币种资金池">
          <rect class="dd-mask" x="472" y="892" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="472" y="892" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="480" y="898" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="494" y="907" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="548" y="935" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">你的多币种资金池</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: 美国各州 / 欧盟 OSS / 英国税局">
          <rect class="dd-mask" x="432" y="1060" width="228" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="432" y="1060" width="228" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="440" y="1066" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="454" y="1075" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="546" y="1098" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">美国各州 / 欧盟 OSS / 英国税局</text>
          <text class="dd-txt-muted" x="546" y="1116" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(自行承担税务稽查与罚款风险!)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1164" x2="1092" y2="1164" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1180" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1192" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1200" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1192" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1200" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-external" x="275" y="1192" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1200" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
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

- **名义商户 MoR（SaaS 用 Paddle / Lemon Squeezy；实物电商用 Global-e）**：MoR 在法律上以批发价向你买断商品并以自己名义转售给消费者（账单显示 `PADDLE.NET*ACME`），全包全球税号注册、季度 VAT 申报、VIES 校验、本地支付和拒付。综合费率较高（**5%–8% + $0.50**），但零海外税务负担。
- **自建本地收单 + 税务引擎**：年海外 GMV 超 **$500 万–$1,000 万**后，自建会计申报 + **Stripe Tax / Avalara**（通道费 2.2%–2.9% + 计税 0.5%）更具性价比。常见**混合演进策略**是在美、英、欧前三大市场用本地主体直连，长尾国家走 MoR。

### 2. 美国经济关联法案（`South Dakota v. Wayfair`）与屋顶级计税

美国**无联邦销售税**，而是由 45 个州（仅 **NOMAD 五州** NH、OR、MT、AK、DE 无州级税）、县、市及特别税区构成 **13,000+ 个重叠税区**。
- **`South Dakota v. Wayfair`（2018）经济关联（Economic Nexus）**：2018 年前仅在当地有办公室、员工或 FBA 仓库（物理关联）才需收税；*Wayfair* 案裁定无物理存在但远程销售额达标即构成**经济关联**。
- **标准阈值（$100,000 或 200 笔交易）**：多数州规定过去 12 个月在该州总营收超 **$100,000 或达 200 笔交易**（加州、德州、纽约为 **$500,000**，且多州已取消 200 笔限制），即须注册州税号并代收 Sales Tax。
- **SaaS 各州应税差异**：纽约、华盛顿、宾州、麻省对 SaaS **100% 征税**；德州对 SaaS **按账单 80% 征税**（20% 免税）；加州、佛罗里达对纯云端 SaaS **免税**。
- **为何 5 位邮编（ZIP Code）计税必出 Bug**：在科罗拉多或华盛顿州，共用同一 5 位邮编（`80111`）的对门两栋房可能分属不同市政或体育馆税区，**税率相差 2.5%**。严禁查静态邮编表，必须传完整街道地址 + `ZIP+4` 做**屋顶级经纬度编码（Rooftop Geocoding）**。

### 3. 欧盟 VAT OSS、IOSS 与 B2B 逆向征收（及 VIES 宕机降级）

- **含税价 vs. 不含税价**：美加展示不含税价；欧盟（19%–27% VAT）、英国（20%）、日澳法律强制要求 B2C 从首页起展示**含税价**。
- **B2C 位置证据与 VAT OSS（一站式申报）**：向欧盟个人销售数字服务须采集**两项不冲突位置证据**（如 `IP 国` + `卡 BIN 国`）按买家国税率计税。泛欧跨境 B2C 年销超 **€10,000** 后，可通过 **OSS（或 Non-Union OSS）** 在**单一欧盟国**注册，每季度提交**一份汇总申报表**清缴 27 国 VAT。
- **B2B 逆向征收（Reverse Charge）与 VIES 三级降级**：跨境企业买家提供有效欧盟 VAT 税号（如 `DE123456789`）时免收 **0% VAT**，发票需印双方税号及 *"Reverse Charge — Article 196 Council Directive 2006/112/EC"*，并调欧盟 **VIES API** 保存 `consultationNumber`。针对 VIES 成员国节点频繁返回 `MS_UNAVAILABLE` 超时，需实现**三级降级**：
  1. **本地正则与模校验位**：格式非法直接同步拒绝。
  2. **本地缓存（7–30 天）**：复用近期已验证结果。
  3. **`MS_UNAVAILABLE` 异步队列**：税局宕机时**绝不阻断 B2B 结账**，临时按 0% 放行（`PENDING_ASYNC_VERIFY`）并由后台指数退避队列在 48 小时内重试核验。

### 4. HS 海关编码、最低免税额（De Minimis）与 DDP vs. DDU 到岸成本

跨境实物商品须归类 **HS 编码**（前 6 位全球通用，后 2–4 位各国扩展，如美国 10 位 **HTS**、欧盟 **TARIC**）。
- **最低免税额（De Minimis）**：**美国 $800 USD**（Section 321，受原产国贸易政策限制）；**欧盟进口 VAT 免税额为 €0**，**关税免税额 €150**（货值 ≤ €150 可走 **IOSS** 在结账时预收 VAT 快速清关）；**英国 £135 GBP**（≤ £135 由商户在结账时代收 20% 英国 VAT）。
- **复合到岸总成本（Landed Cost）税上加税公式**：关税按 **CIF（货值+运费+保险）** 计算，而**进口 VAT 以（CIF + 关税 + 清关费）之和为基数计算**：

$$\text{CIF 完税价} = \text{商品价} + \text{国际运费} + \text{保险}$$

$$\text{关税} = \text{CIF 完税价} \times \text{HS 关税率} \quad | \quad \text{进口 VAT} = (\text{CIF} + \text{关税} + \text{清关费}) \times \text{VAT 税率}$$

$$\text{到岸总成本 (Landed Cost)} = \text{CIF 完税价} + \text{关税} + \text{进口 VAT} + \text{清关费}$$

- **DDU 门口拒收陷阱 vs. DDP 完税交货**：**DDU/DAP** 在派件时由快递员向买家当面索要进口税 + **€15 快递代垫费**，引发 20%+ 拒收率与拒付；**DDP** 在结账页收齐 **Landed Cost** 并通过电子报关单（**ETD**）由商户月结账号付税，实现零阻碍派送。

### 5. 本地支付方式（LPMs）与异步过期状态机

| 本地支付 | 地区 | 支付机制 | 确认时效 | 拒付风险？ | 原路退款？ |
| --- | --- | --- | --- | --- | --- |
| **PIX** | 巴西 | 央行实时二维码/推送 | 10 秒 – 60 分钟 | **无**（推送） | 支持 |
| **iDEAL** | 荷兰 | 网银重定向（占 70% 份额） | 实时（15m 超时） | **无**（不可撤） | 支持 |
| **UPI** | 印度 | 移动端实时推送/唤起 | 实时（5m 超时） | **无** | 支持 |
| **Konbini** | 日本 | 便利店线下现金扫码 | **异步：1–7 天** | **无**（付现） | **无**（需收集银行卡转账） |
| **Boleto** | 巴西 | 线下/网银条码账单 | **异步：1–3 工作日** | **无** | **无**（需收集银行账户） |
| **SEPA DD** | 欧元区 | 银行账户拉取式代扣 | **异步：2–5 工作日** | **极高！**（8 周无理由撤回） | 支持 |

### 6. 预授权-请款-退款全链路外汇滑点生命周期

```html preview title="预授权-请款-退款全链路外汇滑点生命周期"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>预授权-请款-退款全链路外汇滑点生命周期</title>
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
    <p class="eyebrow">Sequence · Product Growth</p>
    <h1>预授权-请款-退款全链路外汇滑点生命周期</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 660" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="38-cross-border-tax-fx-1-1-title 38-cross-border-tax-fx-1-1-desc">
        <title id="38-cross-border-tax-fx-1-1-title">预授权-请款-退款全链路外汇滑点生命周期</title>
        <desc id="38-cross-border-tax-fx-1-1-desc">6. 预授权-请款-退款全链路外汇滑点生命周期：Sequence图，展示 法国买家 (EUR 卡), 商户后端, 全球支付网关 (FX 引擎), 商户 USD 银行账户 之间的关系与流转。</desc>
        <defs>
          <pattern id="38-cross-border-tax-fx-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="38-cross-border-tax-fx-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="38-cross-border-tax-fx-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="38-cross-border-tax-fx-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="38-cross-border-tax-fx-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#38-cross-border-tax-fx-1-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="162" y1="108" x2="162" y2="584" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="358" y1="108" x2="358" y2="584" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="554" y1="108" x2="554" y2="584" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="750" y1="108" x2="750" y2="584" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: 法国买家 to 商户后端">
          <line class="dd-line-link" x1="162" y1="152" x2="358" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-1-1-arrow-link)"/>
          <rect class="dd-mask" x="186" y="131" width="148" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="260" y="142" fill="#2e5aa8" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">结账支付 €100.00 EUR</text>
          <line class="dd-line-muted" x1="358" y1="200" x2="554" y2="200" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-1-1-arrow)"/>
          <rect class="dd-mask" x="384" y="179" width="144" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="456" y="190" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">创建 PaymentIntent…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: 全球支付网关 to 商户后端">
          <line class="dd-line-muted" x1="554" y1="248" x2="358" y2="248" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#38-cross-border-tax-fx-1-1-arrow)"/>
          <rect class="dd-mask" x="374" y="227" width="164" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="456" y="238" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">返回锁汇 Quote ID (24…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: 全球支付网关 to 法国买家">
          <line class="dd-line-accent" x1="554" y1="296" x2="162" y2="296" stroke="#bf4520" stroke-width="1.4" marker-end="url(#38-cross-border-tax-fx-1-1-arrow-accent)"/>
          <rect class="dd-mask" x="180" y="275" width="160" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="260" y="286" fill="#bf4520" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">冻结卡额度 €100.00 EUR</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: 商户后端 to 全球支付网关">
          <line class="dd-line-muted" x1="358" y1="344" x2="554" y2="344" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-1-1-arrow)"/>
          <rect class="dd-mask" x="376" y="323" width="160" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="456" y="334" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">请款 Capture €100.00…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: 全球支付网关 to 商户 USD 银行账户">
          <line class="dd-line-muted" x1="554" y1="392" x2="750" y2="392" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-1-1-arrow)"/>
          <rect class="dd-mask" x="570" y="371" width="164" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="652" y="382" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">按新即期扣 1% 点差 (1.…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: 法国买家 to 商户后端">
          <line class="dd-line-link" x1="162" y1="440" x2="358" y2="440" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-1-1-arrow-link)"/>
          <rect class="dd-mask" x="182" y="419" width="156" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="260" y="430" fill="#2e5aa8" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">申请全额退款 (€100.00…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: 商户后端 to 全球支付网关">
          <line class="dd-line-muted" x1="358" y1="488" x2="554" y2="488" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-1-1-arrow)"/>
          <rect class="dd-mask" x="374" y="467" width="164" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="456" y="478" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">发起退款 Refund €100.…</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: 全球支付网关 to 商户 USD 银行账户">
          <line class="dd-line-muted" x1="554" y1="536" x2="750" y2="536" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-1-1-arrow)"/>
          <rect class="dd-mask" x="570" y="515" width="164" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="652" y="526" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">从商户美元账户划扣 $113…</text>
        </g>
        <rect class="dd-mask" x="92" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="92" y="32" width="140" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="100" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="118" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="162" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">法国买家</text>
        <text class="dd-txt-muted" x="162" y="84" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">EUR 卡</text>
        <rect class="dd-mask" x="288" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="288" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="296" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="310" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="358" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">商户后端</text>
        <rect class="dd-mask" x="484" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="484" y="32" width="140" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="492" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="508" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
        <text class="dd-txt-ink" x="554" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">全球支付网关</text>
        <text class="dd-txt-muted" x="554" y="84" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">FX 引擎</text>
        <rect class="dd-mask" x="680" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="680" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="688" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="702" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="750" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">商户 USD 银行账户</text>
        <line class="dd-rule" x1="40" y1="608" x2="920" y2="608" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="624" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="640" x2="68" y2="640" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#38-cross-border-tax-fx-1-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="643" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="640" x2="212" y2="640" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#38-cross-border-tax-fx-1-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="643" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="640" x2="352" y2="640" stroke="#bf4520" stroke-width="1.4" marker-end="url(#38-cross-border-tax-fx-1-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="643" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

## 常见术语

| 术语 | 解释 |
| --- | --- |
| **MoR（名义商户）** | 作为法定卖家出现在买家账单上（Paddle、Global-e），全包全球报税与拒付责任。 |
| **Economic Nexus** | 美国 *Wayfair* 规则：远程年销超 $10 万或 200 笔即须在当地州注册代收销售税。 |
| **VAT OSS / IOSS** | 欧盟**一站式申报**（单国注册季度申报 27 国 VAT）与**进口一站式服务**（≤ €150 预收 VAT）。 |
| **Reverse Charge** | 跨境 B2B 买家提供经 **VIES** 验证的有效税号后免收 0% VAT，由买家自行申报。 |
| **HS Code（海关编码）** | 6–10 位国际标准商品税则编码，决定进口关税率。 |
| **De Minimis（最低免税额）** | 进口免关税/进口税的货值上限（美国 $800、欧盟关税 €150、英国 £135）。 |
| **Landed Cost（到岸成本）** | 商品到手总费用：$\text{CIF 完税价} + \text{关税} + \text{进口 VAT} + \text{清关代垫费}$。 |
| **DDP vs. DDU (DAP)** | **完税后交货**（结账预收税费）vs. **未完税交货**（派件时向买家收税，极易拒收）。 |
| **LFL（原币同币种清算）** | `EUR` 交易直接清算进 `EUR` 账户，消除单笔 1%–2% 换汇费与退款双向汇损。 |

## 常见模式

### 模式一：高可用 VIES 税号校验与 B2B 逆向征收降级

先跑本地国家正则与校验位，再查 7–30 天本地缓存（保存 `consultationNumber`）。若欧盟 VIES 返回 `MS_UNAVAILABLE`，临时按 0% 放行（`PENDING_ASYNC_VERIFY`）并由后台异步队列在 48 小时内补验。

### 模式二：异步现金凭条（Konbini / Boleto）防恶意锁库存

区分**短周期实时支付**（PIX / UPI：15–30m 过期，绑 Redis TTL 硬库存锁）与**跨天现金凭条**（Konbini / Boleto：1–5 天过期，严禁未付款时硬锁限量秒杀库存）。因现金凭条无原路退回通道，退款须触发**收集买家本地银行卡打款（Payout）**流程。

### 模式三：同币种原币清算（LFL）多币种资金池对冲汇损

开通 **Like-for-Like（LFL）原币账户**（Stripe 多币种、Adyen、Airwallex）：`EUR` 货款原币入账，`EUR` 退款直接从欧元池扣付（**0 汇损、0 换汇费**），每月仅将盈余资金按银行间批发汇率（0.05%–0.15% 点差）集中换汇。

### 模式四：本地化心理定价价格簿（Price Books）与含税倒算

维护各币种整数**价格簿**（`$99 USD`、`€95 EUR`、`£85 GBP`、`¥14,800 JPY`）。在欧盟含税区保持前台总价 `€95` 不变，后台按目的国税率动态倒算净收入（德国 `€95 / 1.19`，瑞典 `€95 / 1.25`）。

## 踩坑提醒

- **在零小数位币种（`JPY`、`KRW`、`VND`、`CLP`）上盲目乘以 100**：网关要求传最小货币单位整数（`$10.00` 传 `1000`）。但**日元（`JPY`）和韩元（`KRW`）是 0 位小数币种**（`¥1,000` 必须传 `1000`），写死 `amount * 100` 会刷走日本买家 **100 倍金额**！科威特第纳尔（`KWD`）则是 **3 位小数**（`1000` = `1.000 KWD`）。必须查 ISO 4217 小数指数表。
- **漏算运费税款**：欧盟、英国及美国多数州要求**运费同样按商品税率计征 VAT / Sales Tax**。
- **误以为欧元区 SEPA Direct Debit 无拒付**：SEPA 直接借记允许消费者在扣款后 **8 周（56 天）内无条件强制撤回资金**（未授权代扣达 13 个月），且商户无法申诉。
- **退款时直接篡改已开具的历史税票**：欧盟税法严禁修改或删除已开具的连续编号税票（`INV-2026-00412`），退款必须保持原发票不可变并单独开具连续编号的**红字贷项通知单（Credit Note `CN-2026-00089`）**。

## 速查表

```
MoR 名义商户 vs. 自建全球税务收单选型：
  年 GMV < $5M 或精简团队 → MoR (Paddle / Global-e)：5%-8% 费率，0 海外报税
  年 GMV > $10M 高频交易  → 自建本地收单 + Stripe Tax/Avalara + LFL 原币清算池

全球核心税务与海关免税额（De Minimis）红线：
  美国经济关联：单州年营收 > $100k 或 ≥ 200 笔 (CA/TX/NY 为 $500k) | 屋顶级经纬度计税
  美国进口免税：$800 USD (Section 321) | 英国进口：≤ £135 结账代收 20% UK VAT
  欧盟 VAT：    B2C 泛欧超 €10,000 走 OSS 单国申报 | 实物进口免税额 €0，≤ €150 走 IOSS

跨境实物 DDP 复合到岸总成本（Landed Cost）公式：
  CIF = 货值 + 国际运费 + 保险 | 关税 = CIF × HS 税率
  进口 VAT = (CIF + 关税 + 清关费) × VAT 税率 | 到岸总成本 = CIF + 关税 + 进口 VAT + 清关费

ISO 4217 最小货币单位指数表（防 100 倍扣款事故）：
  0 位小数（传 1000 = 1,000）：JPY, KRW, VND, CLP, ISK
  2 位小数（传 1000 = 10.00）：USD, EUR, GBP, CAD, AUD, SGD, BRL, CNY, INR
  3 位小数（传 1000 = 1.000）：KWD, BHD, OMR, JOD, TND
```
