# 返利网、联盟营销归因与优惠聚合系统

## 这是什么？

返利网与联盟营销（Affiliate Marketing）系统是连接消费者、流量主（返利平台、自动试券浏览器插件、优惠导购社区、测评媒体）、联盟聚合网络（Affiliate Network）及电商商家的多边效果营销平台。典型代表包括海外的 Rakuten、PayPal Honey、TopCashback、Capital One Shopping、ShopBack、Slickdeals，以及国内的淘宝客（阿里妈妈）、京东联盟、多多进宝、什么值得买、返利网等。与按曝光（CPM）或点击（CPC）收费的广告不同，联盟营销基于 **CPA（按转化付费）或 CPS（按销售额分成）**：只有当被追踪的用户完成有效购买并度过退货期后，商家才支付佣金。

返利平台将从商家赚取的 CPS 佣金按比例分给消费者。例如：耐克为一双 $100 的球鞋向流量主支付 10% 佣金（$10），返利平台留存 $3 作为毛利，将 $7（7% 返利）计入用户的返利钱包。从工程视角看，你构建的是**跨不可控第三方收银台的分布式归因追踪器、多联盟异步对账管道、跨越 30～120 天退货锁定期的复式记账账本、浏览器插件自动试券引擎，以及防御优惠码截胡与“提现后退货”欺诈的风控系统**。

## 为什么要懂？

联盟归因与返利系统支撑着电商庞大的获客基本盘，但面临极严苛的技术约束：**你对商家最终的结账页面（Checkout）没有任何服务端控制权**。用户点击外跳链接或激活插件后即离开你的域名，全靠 HTTP 302 重定向链、商家落地页第一方 Cookie、移动端深度链接（Universal Links），以及联盟网络异步推送的服务端回调（S2S Postback）或 T+1 批处理对账单维持追踪。

若归因链路设计不当，用户付了钱却丢单（Missing Cashback），平台信任会迅速崩塌；若佣金状态机与账本隔离有漏洞，黑产会在提现真金白银后立刻去商家退货，直接薅穿平台资金池。理解点击归因、SKU 阶梯佣金、插件 Stand-Down 退让合规及延迟清算，是构建增长引擎、达人分销、银行卡绑定返现（Card-Linked Offers）或积分商城的必修课。

## 业务流程

### 四方价值链与资金流向

绝大多数返利平台通过**联盟聚合网络（Affiliate Network Aggregators）**与海量商家完成标准化对接：

1. **消费者（Shopper）**：通过“隐藏优惠券 + 购物返现”获取最低到手价。
2. **流量主 / 返利平台（Publisher）**：输送高意向流量，并在每次外跳点击时签发全局唯一的追踪号（`SubID` / `ClickID`）。
3. **联盟聚合网络（Impact、CJ Affiliate、Rakuten Advertising、Awin、Partnerize，或阿里妈妈/京东联盟）**：提供追踪基础设施、标准化合同、向商家收取总佣金（Gross Commission），扣除 10%～20% 平台服务费后向流量主结算净佣金。
4. **电商商家（Merchant）**：在收银台接入转化上报 API（S2S Orders API），在退货锁定期结束后核验订单并支付月度佣金账单。

### 点击生成、SubID 签发与 302 跳转链

当已登录用户点击“去购物拿 8% 返利”或在插件中点击“激活返利”时：

1. **快照锁定佣金契约（Rate Snapshot）**：记录点击瞬间的佣金率快照（如“服饰 8%、折扣区 3%、礼品卡 0%”），防止商家几小时后下调佣金导致已进店用户权益受损。
2. **签发唯一标识 `ClickID`（`SubID`）**：生成高熵唯一 ID（UUIDv7 或 ULID），落盘不可篡改的点击日志：`(click_id, user_id, merchant_id, network_id, rate_snapshot_id, ip_hash, created_at)`。
3. **拼接联盟透传参数**：CJ 使用 `sid`，Impact 使用 `subId1`，Rakuten 使用 `u1`，Awin 使用 `clickref`，Partnerize 使用 `pubref`。
4. **执行 302 跳转并落盘第一方凭据**：浏览器经历 `返利网 -> 联盟追踪网关 -> 商家落地页`。商家第一方脚本读取 URL 中的联盟点击号（如 `?irclickid=...` 或 `?cjevent=...`），存入第一方 Cookie 与服务端购物车会话。

### 点击到 S2S Postback 服务端归因全链路

因 Safari ITP、Firefox ETP 及广告拦截器封杀第三方 Cookie，生产级联盟系统均采用**“第一方落地参数 + 服务端回调（S2S Postback）”**架构：

```html preview title="点击到 S2S Postback 服务端归因全链路"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>点击到 S2S Postback 服务端归因全链路</title>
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
    <h1>点击到 S2S Postback 服务端归因全链路</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 940" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="35-cashback-affiliate-marketing-0-0-title 35-cashback-affiliate-marketing-0-0-desc">
        <title id="35-cashback-affiliate-marketing-0-0-title">点击到 S2S Postback 服务端归因全链路</title>
        <desc id="35-cashback-affiliate-marketing-0-0-desc">点击到 S2S Postback 服务端归因全链路：Sequence图，展示 消费者, 返利平台 (Publisher), 联盟聚合网络 (Impact / CJ / Awin), 商家商城与订单中心 之间的关系与流转。</desc>
        <defs>
          <pattern id="35-cashback-affiliate-marketing-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="35-cashback-affiliate-marketing-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="35-cashback-affiliate-marketing-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="35-cashback-affiliate-marketing-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="35-cashback-affiliate-marketing-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#35-cashback-affiliate-marketing-0-0-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="110" y1="108" x2="110" y2="864" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="306" y1="108" x2="306" y2="864" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="502" y1="108" x2="502" y2="864" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="698" y1="108" x2="698" y2="864" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: 消费者 to 返利平台">
          <line class="dd-line-link" x1="110" y1="152" x2="306" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow-link)"/>
          <rect class="dd-mask" x="144" y="131" width="128" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="208" y="142" fill="#2e5aa8" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">点击“激活 8% 返利”</text>
          <path class="dd-line-muted" d="M 306 200 H 342 V 224 H 308" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow)"/>
          <rect class="dd-mask" x="350" y="206" width="160" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="430" y="217" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">签发 SubID (click_99…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: 返利平台 to 消费者">
          <line class="dd-line-muted" x1="306" y1="256" x2="110" y2="256" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow)"/>
          <rect class="dd-mask" x="136" y="235" width="144" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="208" y="246" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">302 重定向至联盟链接…</text>
          <line class="dd-line-link" x1="110" y1="304" x2="502" y2="304" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow-link)"/>
          <rect class="dd-mask" x="166" y="283" width="84" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="208" y="294" fill="#2e5aa8" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">发起跳转请求</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: 联盟聚合网络 to 联盟聚合网络">
          <path class="dd-line-muted" d="M 502 352 H 538 V 376 H 504" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow)"/>
          <rect class="dd-mask" x="546" y="358" width="164" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="628" y="369" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">生成联盟点击号 (irclic…</text>
          <line class="dd-line-muted" x1="502" y1="408" x2="110" y2="408" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow)"/>
          <rect class="dd-mask" x="130" y="387" width="156" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="208" y="398" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">302 重定向至商家落地页…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: 消费者 to 商家商城与订单中心">
          <line class="dd-line-link" x1="110" y1="456" x2="698" y2="456" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow-link)"/>
          <rect class="dd-mask" x="136" y="435" width="144" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="208" y="446" fill="#2e5aa8" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">访问商品页并加入购物车</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: 商家商城与订单中心 to 商家商城与订单中心">
          <path class="dd-line-muted" d="M 698 504 H 734 V 528 H 700" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow)"/>
          <rect class="dd-mask" x="742" y="510" width="164" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="824" y="521" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">将 irclickid=net_772…</text>
          <line class="dd-line-link" x1="110" y1="560" x2="698" y2="560" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow-link)"/>
          <rect class="dd-mask" x="126" y="539" width="164" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="208" y="550" fill="#2e5aa8" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">完成支付 ($200，订单 #…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: 商家商城与订单中心 to 联盟聚合网络">
          <line class="dd-line-muted" x1="698" y1="608" x2="502" y2="608" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow)"/>
          <rect class="dd-mask" x="518" y="587" width="164" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="600" y="598" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">S2S 转化 API 上报 (or…</text>
          <path class="dd-line-muted" d="M 502 656 H 538 V 680 H 504" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow)"/>
          <rect class="dd-mask" x="546" y="662" width="160" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="626" y="673" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">核算总佣金 ($200 * 10…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: 联盟聚合网络 to 返利平台">
          <line class="dd-line-muted" x1="502" y1="712" x2="306" y2="712" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow)"/>
          <rect class="dd-mask" x="326" y="691" width="156" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="404" y="702" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">发送 S2S Postback 回…</text>
          <path class="dd-line-muted" d="M 306 760 H 342 V 784 H 308" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow)"/>
          <rect class="dd-mask" x="350" y="766" width="164" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="432" y="777" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">由 click_99481 匹配用…</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: 返利平台 to 消费者">
          <line class="dd-line-accent" x1="306" y1="816" x2="110" y2="816" stroke="#bf4520" stroke-width="1.4" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow-accent)"/>
          <rect class="dd-mask" x="126" y="795" width="164" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="208" y="806" fill="#bf4520" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">推送通知：“已追踪到 $16…</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="40" y="32" width="140" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="48" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="66" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="110" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">消费者</text>
        <rect class="dd-mask" x="236" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="236" y="32" width="140" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="244" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="260" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="306" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">返利平台</text>
        <text class="dd-txt-muted" x="306" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Publisher</text>
        <rect class="dd-mask" x="432" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="432" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="440" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="454" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="502" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">联盟聚合网络</text>
        <text class="dd-txt-muted" x="502" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Impact / CJ / Awin</text>
        <rect class="dd-mask" x="628" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="628" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="636" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="650" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="698" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">商家商城与订单中心</text>
        <line class="dd-rule" x1="40" y1="888" x2="920" y2="888" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="904" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="920" x2="68" y2="920" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="923" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="920" x2="212" y2="920" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow)"/>
        <text class="dd-txt-muted" x="220" y="923" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="920" x2="352" y2="920" stroke="#bf4520" stroke-width="1.4" marker-end="url(#35-cashback-affiliate-marketing-0-0-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="923" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

### 佣金生命周期状态机（Commission Lifecycle）

由于消费者可能取消订单、部分退货或发起拒付，每笔返利交易必须在 30 至 120 天内流转完严谨的资金状态机：

```html preview title="佣金生命周期状态机（Commission Lifecycle）"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>佣金生命周期状态机（Commission Lifecycle）</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="6" data-step-current="6" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">State Machine · Product Growth</p>
    <h1>佣金生命周期状态机（Commission Lifecycle）</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 868" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="35-cashback-affiliate-marketing-1-1-title 35-cashback-affiliate-marketing-1-1-desc">
        <title id="35-cashback-affiliate-marketing-1-1-title">佣金生命周期状态机（Commission Lifecycle）</title>
        <desc id="35-cashback-affiliate-marketing-1-1-desc">佣金生命周期状态机（Commission Lifecycle）：State Machine图，展示 [start], Clicked, Untracked, Tracked_Pending 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="35-cashback-affiliate-marketing-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="35-cashback-affiliate-marketing-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="35-cashback-affiliate-marketing-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="35-cashback-affiliate-marketing-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="35-cashback-affiliate-marketing-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#35-cashback-affiliate-marketing-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 472,64 V 128" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 449,192 V 204 Q 449,212 441,212 H 384 Q 376,212 376,220 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 495,192 V 220 Q 495,228 503,228 H 560 Q 568,228 568,236 V 288" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#35-cashback-affiliate-marketing-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 533,288 V 252 Q 533,244 541,244 H 562 a 6,6 0 0,1 12,0 H 595 Q 603,244 603,252 V 288" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 545,352 V 364 Q 545,372 537,372 H 380 Q 372,372 372,380 V 432" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 591,352 V 380 Q 591,388 583,388 H 580 Q 572,388 572,396 V 432" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 549,496 V 508 Q 549,516 541,516 H 484 Q 476,516 476,524 V 576" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 599,496 V 524 Q 599,532 607,532 H 660 Q 668,532 668,540 V 652 Q 668,660 660,660 H 507 Q 499,660 499,668 V 720" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 468,640 V 669 Q 468,676 461,676 H 460 Q 453,676 453,683 V 720" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#35-cashback-affiliate-marketing-1-1-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 495,192 V 220 Q 495,228 503,228 H 560 Q 568,228 568,236 V 288"/>
        <rect class="dd-mask" x="480" y="89" width="164" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="562" y="100" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">用户点击跳转 / 激活插件…</text>
        <rect class="dd-mask" x="384" y="243" width="164" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="466" y="254" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">7天内未收到回调 (可提交…</text>
        <rect class="dd-mask" x="456" y="207" width="152" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="532" y="218" fill="#bf4520" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">收到 S2S 回调或对账单…</text>
        <rect class="dd-mask" x="541" y="264" width="164" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="623" y="275" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">部分退货 / 调价 (动态调…</text>
        <rect class="dd-mask" x="388" y="379" width="140" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="458" y="390" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">整单取消 / 全额退货…</text>
        <rect class="dd-mask" x="580" y="403" width="164" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="662" y="414" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">锁定期满且商家已结清账单…</text>
        <rect class="dd-mask" x="430" y="523" width="164" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="512" y="534" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">用户通过 PayPal / 银行…</text>
        <rect class="dd-mask" x="502" y="667" width="164" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="584" y="678" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">逾期退货 / 欺诈拒付倒扣…</text>
        <rect class="dd-mask" x="461" y="691" width="156" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="539" y="702" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">提现后恶意退货撤销 (账…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transition">
          <circle class="dd-filled-dia" cx="472" cy="56" r="6" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Clicked">
          <rect class="dd-mask" x="396" y="128" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="396" y="128" width="152" height="64" rx="8" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="404" y="134" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="422" y="143" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="472" y="171" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Clicked</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Untracked, Tracked_Pending">
          <rect class="dd-mask" x="300" y="288" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="300" y="288" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="308" y="294" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="326" y="303" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="376" y="331" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Untracked</text>
          <rect class="dd-mask" x="492" y="288" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="492" y="288" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="500" y="294" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="518" y="303" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="568" y="331" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tracked_Pending</text>
          <text class="dd-wm-accent" x="636" y="346" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Rejected, Confirmed_Payable">
          <rect class="dd-mask" x="296" y="432" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="296" y="432" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="304" y="438" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="322" y="447" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="372" y="475" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rejected</text>
          <rect class="dd-mask" x="488" y="432" width="160" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="432" width="160" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="496" y="438" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="514" y="447" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="568" y="475" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Confirmed_Payable</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Withdrawn">
          <rect class="dd-mask" x="396" y="576" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="576" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="582" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="591" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="472" y="619" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Withdrawn</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Clawback">
          <rect class="dd-mask" x="396" y="720" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="720" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="726" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="422" y="735" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="472" y="763" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Clawback</text>
        </g>
        <line class="dd-rule" x1="40" y1="816" x2="920" y2="816" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="832" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="844" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="852" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="844" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="852" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="844" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="852" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

联盟行业普遍适用**顺位免责条款（Sequential Liability）**：锁定期（Locking Period）结束仅代表商家确认未退货，但若商家在 45 天后破产拖欠联盟账单，联盟有权拒付流量主佣金。成熟平台要么等联盟资金实际交割（`Cleared`）后才解锁用户提现，要么计提**返利负债准备金（Cashback Liability Reserve）**兜底坏账。

### SKU 级阶梯佣金、插件自动试券与礼品卡套利

- **净计佣金额（Net Commissionable Subtotal）**：计佣前必须剔除增值税/消费税（VAT/Tax）、运费与包装费。同一订单内不同品类佣金率不同（美妆 12%、包袋 4%、苹果 iPad 0%），且**品牌首购新客（New-to-File, NTF）**佣金通常是老客的 2～5 倍。
- **插件自动试券（Auto-Apply Coupons）**：插件通过后台同步商家域名与优惠码输入框选择器，在满足 Stand-Down 合规前提下提醒激活返利，并在结账页自动遍历候选优惠码填入测试，保留折后净价最低的最优券。
- **礼品卡溢价兑换套利**：平台以 88～94 折从 Tango Card、Blackhawk 批量采购数字礼品卡。用户用 $50 可提现返利兑换“$53 亚马逊礼品卡（额外赠 6%）”，用户多得实惠，平台省去提现手续费并净赚 2%～4% 批零差价。

## 常见术语

| 术语 | 含义 |
| --- | --- |
| **SubID / ClickID** | 流量主在每次外跳点击时生成的唯一追踪号（透传至 `sid`、`u1`、`subId1`、`clickref`），将成交订单归因回具体用户。 |
| **S2S Postback** | 订单成交时由商家服务器发往联盟、再由联盟发往返利平台的 HTTP Webhook，绕过浏览器 Cookie 拦截。 |
| **Affiliate Network** | 如 Impact、CJ、Rakuten、Awin、阿里妈妈、京东联盟，连接海量商家与流量主的追踪与结算中枢。 |
| **Last-Click vs. Multi-Touch** | **末次点击归因**下最后写入凭据的渠道独吞 100% 佣金；**多触点归因**按种草、比价、促单角色分佣。 |
| **EPC（每百次点击收益）** | `(总佣金 / 总外跳点击数) × 100`，衡量商家转化效率与首页推荐权重的核心指标。 |
| **Clawback（佣金倒扣）** | 因用户退货、取消或拒付，商家将此前已追踪甚至已结算的佣金予以撤销或从后续账单中倒扣。 |
| **Cashback Liability Reserve** | 资产负债表上计提的受限准备金，用于兑付用户未提现余额及吸收提现后倒扣坏账。 |
| **Stand-Down Rule（退让规则）** | 联盟强制合规准则：若当前会话已有其他联盟引流标记，浏览器插件必须静默退让，严禁弹窗或覆盖 Cookie。 |
| **Universal Link Deep-Linking** | 借助 Branch、Button、AppsFlyer 等 MMP 将含 `SubID` 的点击无缝带入商家原生 App。 |
| **Locking Window（锁定期）** | 合同约定的退货核验期（30～90 天），期间商家可修改或拒绝待定佣金。 |

## 常见模式

### 模式一：多联盟适配器与幂等归一化管道

Impact 推实时 JSON Webhook，CJ 轮询 GraphQL/REST 接口，Awin/Rakuten 结合 S2S 与每日 SFTP 报表。构建统一 **Adapter Layer** 转化为标准 `ConversionEvent`，以 `(network_id, network_transaction_id, order_id, line_item_seq)` 为复合幂等键入账。

### 模式二：快照隔离的佣金契约引擎

商家常办限时 2 小时的“双倍返利闪促”。必须在点击瞬间将 `click_id` 绑定到不可变的 `rate_card_version_id` 快照，后续收到转化回调时严格按点击快照核算。

### 模式三：双桶隔离复式记账账本 + 90 天滑动对账巡检

严禁用单个浮点字段存余额。采用仅追加的复式记账科目：`USER_PENDING`（退货锁定期内）、`USER_AVAILABLE`（已交割可提现）、`USER_PAYOUT_HOLD`（提现冻结）。同时配合每 6 小时拉取过去 90 天状态差集的对账巡检器（Reconciliation Sweeper），兜底 Webhook 丢包与线下门店退货。

## 行业实战血泪史与非显性最佳实践

### 1. 网红私享优惠码冲掉返利归因（Promo-Code Attribution Wipeout）

**故障现场**：用户从返利网跳转购买 $300 破壁机，`ClickID` 已种下。结账时用户填入在 TikTok 搜到的网红专属码 `FITNESS20`。订单支付成功，但返利网**收到 $0 佣金**（或 30 天后被拒），引发用户强烈投诉。

**底层原因**：电商后台启用**免点击优惠码归因（Clickless Attribution）**与渠道排他规则。`FITNESS20` 被强绑定给特定红人机构，填入后商家系统直接将 100% 功劳改判给红人（覆盖点击 Cookie），或判定“违规叠加非联盟优惠码”直接作废佣金。

**生产级解法**：每小时同步联盟官方 **授权优惠码库（Approved Coupon Feed）**；在插件中监听商家优惠码输入框 DOM，一旦用户粘贴非白名单外部码，立即弹出实时警告：*“使用优惠码 `FITNESS20` 未获商家返利授权，将导致 8% 返利失效”*，并在遥测日志中记录所填券码备查。

### 2. 浏览器插件劫持末次点击与 Stand-Down 退让合规

**故障现场**：早期部分激进插件在用户到达 `/checkout` 页时弹窗提示“未找到优惠券”，并在后台用隐藏标签页静默刷一次插件自己的联盟链接，在付款前几毫秒覆盖 `last_click` Cookie，抢走测评博主的佣金，最终招致集体诉讼、创作者抵制及被各大联盟全面封号。

**生产级解法**：在插件后台 Service Worker 中实现确定性的 **联盟流量检测器与 Stand-Down 状态机**。监听 `chrome.webNavigation` 中的联盟域名与参数（`anrdoezrs.net`、`awin1.com`、`irclickid`、`cjevent`、`awc`、`utm_medium=affiliate`）。一旦检测到其他联盟引流信号，立即将该商家域名锁定为 30～60 分钟的 `STAND_DOWN` 静默状态，严禁自动弹窗或后台刷链接（除非用户主动点击浏览器工具栏插件图标），并留存带签名的触发审计日志应对联盟审查。

### 3. 移动端 WebView 唤起原生 App 导致 Universal Link 归因丢失

**故障现场**：PC 网页端跟单率达 96%，但在返利 App 内点击跳转到 Nike、沃尔玛等商家时，**超 40% 的移动端订单完全收不到回调**。

**底层原因**：手机端点击落到商家 URL 时，iOS **Universal Links** 或 Android **App Links** 直接在系统层拦截并拉起商家原生 App。若商家 App 未集成支持解析透传联盟参数的 MMP SDK（Branch、Button、AppsFlyer），`irclickid` 会在系统切换瞬间丢失。

**生产级解法**：接入 **Button / Branch Affiliate** 移动深度链接路由；实时监控各商家的 `移动端转化率 / PC端转化率` 健康度；对原生 App 会丢参数的“盲区商家”，强制在内置浏览器（`SFSafariViewController` / `Chrome Custom Tabs`）中闭环或弹窗提醒用户“切勿跳转打开商家 App”。

### 4. 丢单申诉对账与高信誉用户“极速垫付”机制（Instant Credit Tiers）

**故障现场**：受去广告插件、Safari ITP 存储清理及跨设备下单影响，3%～8% 的真实订单会丢单。走联盟人工查单通道耗时 **45～90 天**，导致高价值用户大量流失。

**生产级解法**：构建 **丢单智能初审与极速垫付引擎**：校验订单时间前 24 小时内是否存在真实 `click_id`、通过邮件 DKIM 签名校验或发票 OCR 提取订单明细、结合用户历史 `Confirmed_Payable` 履约记录计算实时信誉分。对高信誉用户的小额申诉（如 $\le$ $25），直接从内部**先行垫付预算池（Goodwill Pool）**秒级发放返利，后台异步向联盟追偿回充。

### 5. 自推自买套利与“提现后退货”黑产欺诈（Return-After-Payout Fraud）

**故障现场**：黑产批量注册小号互相邀请骗取 $30 拉新奖，或购买锁定期 30 天但支持 90 天线下退货的电子产品/远期可取消酒店，第 31 天提现跑路后第 35 天去线下退货。

**生产级解法**：酒旅票务严禁按下单日解锁，必须冻结至**实际离店/出行日（`consumption_date`）+ 14 天**；大促超长退货季在内部账本动态延长解锁期以对齐商家真实消费者退货截止日；强制提现收款账户（PayPal/银行卡/手机号）终生唯一绑定，并基于 `(设备指纹, IP子网, 收货地址哈希, 卡BIN后四位)` 跑连通图聚类拦截自推自买团伙。

## 踩坑提醒

1. **去广告插件拦截跳转域名**：EasyList/AdGuard 默认拦截 `dpbolvw.net` 等联盟域名导致报错，需在前端捕获异常并引导加白名单。
2. **礼品卡双重禁返**：购买礼品卡及使用礼品卡抵扣的订单金额通常均无佣金，跳转前需显著告知。
3. **拆单发货幂等键丢单**：亚马逊等商家按包裹发货（Shipment）分批发送相同 `order_id` 的回调，幂等键必须精确到 `(network_id, network_tx_id, line_item_id)`。
4. **税务分类合规**：购物返现属免税价格折扣（`REBATE_NON_TAXABLE`），而拉新与注册奖金在美满 $600 属应税收入（`BOUNTY_TAXABLE`，需报 1099-MISC），入账科目必须严格分离。

## 速查表

| 模块 | 关键设计要点 |
| --- | --- |
| **四方生态角色** | 消费者 ↔ 返利平台/插件（Publisher） ↔ 联盟聚合网络（Network） ↔ 电商商家（Merchant） |
| **核心归因标识** | 平台 `SubID/ClickID` ↔ 联盟 `Network ClickID`（`irclickid`/`cjevent`/`awc`） ↔ 商家 `OrderID` |
| **主流联盟透传参数** | Impact: `subId1` \| CJ: `sid` \| Rakuten: `u1` \| Awin: `clickref` \| Partnerize: `pubref` |
| **佣金状态机** | `Clicked` → `Tracked_Pending` → `Confirmed_Payable` → `Withdrawn`（异常：`Untracked`/`Amended`/`Rejected`/`Clawback`） |
| **净计佣金额公式** | `计佣基数 = 实付总额 - 税费 - 运费 - 包装费 - 禁返SKU - 礼品卡抵扣额` |
| **复式记账三桶模型** | `USER_PENDING`（退货锁定期内） → `USER_AVAILABLE`（已交割可提现） → `USER_PAYOUT_HOLD`（提现冻结） |
