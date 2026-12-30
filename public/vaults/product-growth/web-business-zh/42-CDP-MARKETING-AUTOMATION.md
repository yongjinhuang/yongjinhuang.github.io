# 客户数据平台（CDP）、身份图谱与全生命周期营销自动化

## 这是什么？

客户数据平台（CDP）与全生命周期营销自动化引擎（Lifecycle Marketing Engine）是现代产品处理行为采集、跨端身份归一、动态人群圈选（Segmentation）及多通道自动化触达（邮件、短信、App Push、站内信、Webhook）的核心中枢。当用户先在手机浏览器匿名访问定价页、两天后在桌面端注册、绑定企业空间，或加购商品后离开，这些离散信号被采集为结构化事件，经**身份图谱（Identity Graph）**缝合为唯一主画像（Canonical Profile），再结合数仓经 **Reverse ETL（反向 ETL）**回写的业务指标，驱动有状态的多步**自动化营销画布（Journey Canvas）**在毫秒至分钟级内精准响应。

与传统 Web 统计工具（聚合匿名漏斗报表）或传统销售 CRM（存储手工录入的静态联系人）不同，CDP 同时运行在**实时个体事件流**与**数仓历史状态**之上，直接决定“在什么时刻、通过什么通道、向哪一个具体的人下发什么动作”。

## 为什么要懂？

中大型 B2C 与 B2B SaaS 普遍依赖 CDP 与营销自动化栈（Segment、RudderStack、Hightouch、Census、Braze、Iterable、Customer.io）驱动拉新、转化、留存与增购。该层位于分布式事件流、图算法、数仓与外部消息网关交汇处，极易发生灾难性事故：

- **身份图谱污染与“超级节点（Super-Node）”爆炸**：在医院护士站公用电脑、门店自助终端（Kiosk）或机房场景下，若 `anonymous_id` 与 `user_id` 合并逻辑缺少度数熔断，4,000 名不同用户会被传递闭包合并成同一画像——把患者 A 的就诊提醒发给患者 B。
- **延时等待节点（Wait Step）状态过期乌龙**：用户触发“加购未付 -> 等待 24 小时 -> 发 85 折挽回短信”画布，但 10 分钟后已原价支付。若工作流未在发送前最后一毫秒执行 **Just-In-Time（JIT）实时重校验**，次日仍会把 85 折券发给已原价购买的用户，引发客诉与退差价。
- **Reverse ETL 耗尽下游 CRM 全局 API 配额**：凌晨数仓更新 80 万用户的 LTV 与流失风险分，Reverse ETL 在早 8 点以单行 REST 请求灌入 Salesforce，瞬间打满企业 24 小时滚动 API 配额，导致全天线上签约与工单系统瘫痪。
- **多业务线并发轰炸**：增长、运营与账单团队各自配置独立画布，同一用户在 20 分钟内同时收到 4 封邮件、2 条短信和 3 条 Push，直接触发退订与垃圾投诉。

---

## 业务流程与核心机制

### 1. 事件采集规范与边缘 Schema 强校验

工业级 CDP 采集客户端 SDK、后端服务及 Webhook（Stripe、Shopify、Zendesk）数据时，强制统一为五大标准语义：

| 调用类型 | 核心业务语义 | 关键字段 | 生产环境调用示例 |
| :--- | :--- | :--- | :--- |
| **`track`** | 记录用户在某一时刻发生的具体动作 | `event`, `properties`, `user_id`, `anonymous_id`, `timestamp`, `message_id` | `track("Order Completed", { order_id: "ord_91", revenue: 149.00, currency: "USD" })` |
| **`identify`** | 将匿名会话绑定至实名 ID 并更新属性 | `user_id`, `anonymous_id`, `traits` (`email`, `plan`, `phone`) | `identify("usr_882", { email: "ada@acme.com", plan_tier: "pro" })` |
| **`group`** | 将用户关联至组织、工作空间或企业账户 | `user_id`, `group_id`, `traits` (`company_name`, `seats`, `arr`) | `group("org_441", { name: "Acme Corp", arr_cents: 2400000 })` |
| **`page` / `screen`** | 记录网页路由或移动端页面浏览 | `name`, `properties` (`url`, `referrer`, `utm_campaign`) | `page("Pricing", { path: "/pricing", utm_source: "google_ads" })` |
| **`alias`** | 显式合并两个已知身份标识（系统迁移） | `previous_id`, `user_id` | `alias("legacy_uid_104", "usr_882")` |

#### 埋点计划（Tracking Plan）与接入层 Schema 守门员

若接入网关不设防，前端发版把 `properties.revenue` 从浮点数 `149.00` 改成字符串 `"$149.00"`，会导致 Snowflake/BigQuery 入库类型冲突，或让画布 `revenue > 100` 过滤条件静默失效。生产接入层必须执行版本化的 **Tracking Plan（JSON Schema 注册表）**：

1. **强类型与枚举校验**：写入 Kafka 前校验必填字段、数据类型及货币/国家标准编码。
2. **动态事件名基数爆炸拦截**：拒绝把业务 ID 拼入事件名（如 `track("Clicked_Product_98412")`），防止数仓生成百万张垃圾表。
3. **PII 脱敏与违规死信隔离（Quarantine Queue）**：扫描未哈希卡号或明文密码。违规事件路由至**死信隔离队列**告警，待规则修复后支持重放。

---

### 2. 确定性与概率性身份解析（Identity Resolution）

用户登录前跨越多个触点（微信 Webview、办公电脑、iOS App），产生多个临时标识（`anonymous_id`、Cookie、IDFA、GAID）。**身份解析**将其缝合为唯一**主画像 ID（`canonical_profile_id`）**：

- **确定性身份解析（高置信度 —— 用于产品状态、CRM 与交易/生命周期触达）**：仅在观测到强认证凭据时建边（登录同时携带 `anonymous_id` 与已认证 `user_id`、点击签名验证邮件，或短信验证下单）。
- **概率性身份解析（统计推断 —— 仅用于广告重定向与家庭画像归因）**：利用同源信号（住宅 IP + User-Agent + 活跃时段 + 屏幕指纹熵）推断潜在关联。

> **架构铁律**：严禁将概率性推断边混入**确定性身份图谱**。室友共享家庭 Wi-Fi IP 时，概率模型可将其归入同一家庭广告受众，但一旦合并确定性 CDP 画像，室友 A 的账单收据与安全通知就会泄露给室友 B。

```html preview title="确定性与概率性身份解析（Identity Resolution）"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>确定性与概率性身份解析（Identity Resolution）</title>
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
      max-width: 1128px;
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
    svg { display: block; width: 100%; min-width: 1128px; }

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
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>确定性与概率性身份解析（Identity Resolution）</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1128 1056" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="42-cdp-marketing-automation-0-0-title 42-cdp-marketing-automation-0-0-desc">
        <title id="42-cdp-marketing-automation-0-0-title">确定性与概率性身份解析（Identity Resolution）</title>
        <desc id="42-cdp-marketing-automation-0-0-desc">2. 确定性与概率性身份解析（Identity Resolution）：Architecture图，展示 移动网页浏览 anon_id: anon_A1, 注册并登录 anon_id: anon_A1 user_id: usr_900 email: alex@io.dev, 桌面端下单 anon_id: anon_B2 email: alex@io.dev, 公用终端异常登录! anon_id: anon_KIOSK 先后绑定 47 个</desc>
        <defs>
          <pattern id="42-cdp-marketing-automation-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="42-cdp-marketing-automation-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="42-cdp-marketing-automation-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="42-cdp-marketing-automation-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="42-cdp-marketing-automation-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#42-cdp-marketing-automation-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="48" width="964" height="120" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="120" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="144" y="63" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">1. 原始标识事件流</text>
        <path class="dd-line-accent" d="M 156,144 V 180 Q 156,188 164,188 H 486 Q 494,188 494,196 V 304" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#42-cdp-marketing-automation-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 392,148 V 196 Q 392,204 400,204 H 488 a 6,6 0 0,1 12,0 H 526 Q 534,204 534,212 V 304" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 648,148 V 212 Q 648,220 640,220 H 582 Q 574,220 574,228 V 304" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 904,152 V 228 Q 904,236 896,236 H 622 Q 614,236 614,244 V 304" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 521,376 V 404 Q 521,412 529,412 H 546 Q 554,412 554,420 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 587,376 V 420 Q 587,428 595,428 H 1048 Q 1056,428 1056,436 V 596 Q 1056,604 1048,604 H 742 Q 734,604 734,612 V 712" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 579,568 V 612 Q 579,620 587,620 H 654 Q 662,620 662,628 V 712" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 529,568 V 628 Q 529,636 521,636 H 424 Q 416,636 416,644 V 704" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 420,792 V 820 Q 420,828 428,828 H 550 Q 558,828 558,836 V 896" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 156,144 V 180 Q 156,188 164,188 H 486 Q 494,188 494,196 V 304"/>
        <rect class="dd-mask" x="562" y="447" width="60" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="592" y="458" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">合法标识</text>
        <rect class="dd-mask" x="742" y="407" width="160" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="822" y="418" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">命中 &#x27;null&#x27; / &#x27;undef…</text>
        <rect class="dd-mask" x="670" y="659" width="164" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="752" y="670" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">deg(anon_KIOSK) = 47…</text>
        <rect class="dd-mask" x="442" y="615" width="60" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="472" y="626" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">度数安全</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 移动网页浏览, 注册并登录, 桌面端下单">
          <rect class="dd-mask" x="88" y="84" width="136" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="84" width="136" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="156" y="110" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">移动网页浏览</text>
          <text class="dd-txt-muted" x="156" y="128" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">anon_id: anon_A1</text>
          <rect class="dd-mask" x="276" y="76" width="232" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="276" y="76" width="232" height="72" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="392" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">注册并登录</text>
          <text class="dd-txt-muted" x="392" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">anon_id: anon_A1 · user_id: usr_900 ·</text>
          <text class="dd-txt-muted" x="392" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">email: alex@io.dev</text>
          <rect class="dd-mask" x="560" y="76" width="176" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="560" y="76" width="176" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="648" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">桌面端下单</text>
          <text class="dd-txt-muted" x="648" y="120" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">anon_id: anon_B2 · email:</text>
          <text class="dd-txt-muted" x="648" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">alex@io.dev</text>
          <rect class="dd-mask" x="788" y="76" width="232" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="788" y="76" width="232" height="76" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="904" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">公用终端异常登录!</text>
          <text class="dd-txt-muted" x="904" y="120" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">anon_id: anon_KIOSK · 先后绑定</text>
          <text class="dd-txt-muted" x="904" y="135" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">47 个不同 user_id</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 哨兵值黑名单检查">
          <rect class="dd-mask" x="448" y="304" width="212" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="448" y="304" width="212" height="72" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="456" y="310" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="476" y="319" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="554" y="342" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">哨兵值黑名单检查</text>
          <text class="dd-txt-muted" x="554" y="360" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(&#x27;null&#x27; / &#x27;guest&#x27; / 空串)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 最大度数阈值检查">
          <rect class="dd-mask" x="472" y="496" width="164" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="472" y="496" width="164" height="72" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="480" y="502" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="500" y="511" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="554" y="534" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">最大度数阈值检查</text>
          <text class="dd-txt-muted" x="554" y="552" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">deg(node) &lt;= 阈值?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 隔离异常图边, 主画像 Canonical Profile: prof_77f9">
          <rect class="dd-mask" x="584" y="712" width="228" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="584" y="712" width="228" height="76" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="698" y="738" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">隔离异常图边</text>
          <text class="dd-txt-muted" x="698" y="756" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">保持用户画像相互独立 · 触发告警:</text>
          <text class="dd-txt-muted" x="698" y="771" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">超级节点风险</text>
          <rect class="dd-mask" x="300" y="704" width="232" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="300" y="704" width="232" height="88" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="416" y="730" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">主画像 Canonical Profile:</text>
          <text class="dd-txt-ink" x="416" y="745" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">prof_77f9</text>
          <text class="dd-txt-muted" x="416" y="763" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">├── user_id: usr_900 · ├── email:</text>
          <text class="dd-txt-muted" x="416" y="776" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">alex@io.dev · ├── anon_id: anon_A1…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 不可变身份边账本 (Edge Ledger)">
          <rect class="dd-mask" x="464" y="896" width="180" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="464" y="896" width="180" height="76" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="554" y="922" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">不可变身份边账本 (Edge</text>
          <text class="dd-txt-ink" x="554" y="937" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ledger)</text>
          <text class="dd-txt-muted" x="554" y="955" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">与历史匿名事件动态重映射</text>
        </g>
        <line class="dd-rule" x1="40" y1="1004" x2="1088" y2="1004" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1020" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1032" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1040" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="1032" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1040" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="265" y="1032" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1040" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="1032" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1040" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

---

### 3. 仓原生反向 ETL（Warehouse-Native Reverse ETL）与增量差分

现代数据栈采用**可组合/仓原生 CDP**：原始事件落入 Snowflake/BigQuery/Databricks，结合账单、库存与 ML 模型计算高阶标签（`churn_probability_score`、`ltv_12m`、`seat_utilization_pct`），再由 **Reverse ETL** 增量回写至业务系统（Salesforce、HubSpot、Braze）：

1. **快照差分计算（Snapshot Differencing）**：数仓宽表含 2,000 万用户、每 15 分钟调度一次，但真正发生指标变化的往往仅 4,000 行。Reverse ETL 维护 `_sync_snapshot_previous` 快照表，计算行哈希（`SHA256(col_1 || col_2 || ...)`），通过 `EXCEPT` 或哈希比对仅提取 `INSERT`、`UPDATE`、`DELETE` 增量。
2. **下游限流平滑与 API 配额熔断（Rate-Limit Pacing）**：针对 Salesforce 等 24 小时滚动 API 配额限制，自动切换为 **Bulk API / 批量 Upsert 接口**（单次打包 200～10,000 条），并设置**配额水位线熔断**（当组织日配额消耗达 70% 时立即暂停后台同步，保障线上交易写入）。
3. **单调版本幂等与行级死信隔离**：携带单调递增 `sync_version` 防止重试旧值覆盖新值；若 200 条批量写入中有 3 条格式错误，提交成功的 197 条至快照基线，仅将失败的 3 条写入死信表告警。

---

### 4. 有状态生命周期画布（Stateful Journey DAG）与发送前 JIT 实时重校验

生命周期画布是为每位用户实例化的长周期**有向无环图（DAG）状态机**，流经等待节点（Wait Node）、条件分支、A/B 分流器与触达节点。

```html preview title="有状态生命周期画布（Stateful Journey DAG）与发送前 JIT 实时重校验"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>有状态生命周期画布（Stateful Journey DAG）与发送前 JIT 实时重校验</title>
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
      max-width: 1212px;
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
    svg { display: block; width: 100%; min-width: 1212px; }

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
    <h1>有状态生命周期画布（Stateful Journey DAG）与发送前 JIT 实时重校验</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1212 856" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="42-cdp-marketing-automation-1-1-title 42-cdp-marketing-automation-1-1-desc">
        <title id="42-cdp-marketing-automation-1-1-title">有状态生命周期画布（Stateful Journey DAG）与发送前 JIT 实时重校验</title>
        <desc id="42-cdp-marketing-automation-1-1-desc">4. 有状态生命周期画布（Stateful Journey DAG）与发送前 JIT 实时重校验：Sequence图，展示 业务交易服务, 事件总线与 CDP 画像库, 画布状态机 (延时队列), 发送前 JIT 实时校验器 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="42-cdp-marketing-automation-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="42-cdp-marketing-automation-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="42-cdp-marketing-automation-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="42-cdp-marketing-automation-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="42-cdp-marketing-automation-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#42-cdp-marketing-automation-1-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="102" y1="108" x2="102" y2="780" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="292" y1="108" x2="292" y2="780" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="486" y1="108" x2="486" y2="780" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="680" y1="108" x2="680" y2="780" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="874" y1="108" x2="874" y2="780" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="1066" y1="108" x2="1066" y2="780" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <rect class="dd-zone" x="62" y="132" width="1044" height="616" rx="4" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <rect class="dd-mask" x="62" y="132" width="44" height="16" rx="2" fill="#f5f5f5" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <text class="dd-txt-muted" x="84" y="143" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.12em">ALT</text>
        <g data-motion-item data-step="1" aria-label="Step 1: 业务交易服务 to 事件总线与 CDP 画像库">
          <line class="dd-line-link" x1="102" y1="184" x2="292" y2="184" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-1-1-arrow-link)"/>
          <rect class="dd-mask" x="135" y="165" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="197" y="174" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TRACK(&quot;CART ABANDON…</text>
          <line class="dd-line-muted" x1="292" y1="232" x2="486" y2="232" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-1-1-arrow)"/>
          <rect class="dd-mask" x="313" y="211" width="152" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="389" y="222" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">触发画布入场 (usr_42…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: 业务交易服务 to 事件总线与 CDP 画像库">
          <line class="dd-line-link" x1="102" y1="280" x2="292" y2="280" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-1-1-arrow-link)"/>
          <rect class="dd-mask" x="117" y="259" width="160" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="197" y="270" fill="#2e5aa8" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">T + 45 分钟: track(&quot;…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: 事件总线与 CDP 画像库 to 事件总线与 CDP 画像库">
          <path class="dd-line-muted" d="M 292 328 H 328 V 352 H 294" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-1-1-arrow)"/>
          <rect class="dd-mask" x="336" y="334" width="164" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="418" y="345" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">实时更新画像: last_ord…</text>
          <line class="dd-line-muted" x1="486" y1="384" x2="680" y2="384" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-1-1-arrow)"/>
          <rect class="dd-mask" x="501" y="363" width="164" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="583" y="374" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">请求执行节点 &quot;发送 9 折…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: 发送前 JIT 实时校验器 to 事件总线与 CDP 画像库">
          <line class="dd-line-muted" x1="680" y1="432" x2="292" y2="432" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-1-1-arrow)"/>
          <rect class="dd-mask" x="307" y="411" width="164" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="389" y="422" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">拉取最新实时画像并检查退…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: 事件总线与 CDP 画像库 to 发送前 JIT 实时校验器">
          <line class="dd-line-muted" x1="292" y1="480" x2="680" y2="480" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#42-cdp-marketing-automation-1-1-arrow)"/>
          <rect class="dd-mask" x="309" y="459" width="160" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="389" y="470" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">退出条件成立 (已于 T +…</text>
          <line class="dd-line-muted" x1="680" y1="528" x2="486" y2="528" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#42-cdp-marketing-automation-1-1-arrow)"/>
          <rect class="dd-mask" x="501" y="507" width="164" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="583" y="518" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">拦截发送! 状态迁移至 EX…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: 事件总线与 CDP 画像库 to 发送前 JIT 实时校验器">
          <line class="dd-line-muted" x1="292" y1="576" x2="680" y2="576" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#42-cdp-marketing-automation-1-1-arrow)"/>
          <rect class="dd-mask" x="311" y="555" width="156" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="389" y="566" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">校验通过 (购物车仍未结…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: 发送前 JIT 实时校验器 to 全局频控引擎">
          <line class="dd-line-muted" x1="680" y1="624" x2="874" y2="624" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-1-1-arrow)"/>
          <rect class="dd-mask" x="695" y="603" width="164" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="777" y="614" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Redis Lua 原子检查并扣…</text>
          <line class="dd-line-muted" x1="874" y1="672" x2="680" y2="672" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#42-cdp-marketing-automation-1-1-arrow)"/>
          <rect class="dd-mask" x="699" y="651" width="156" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="777" y="662" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">放行 (今日第 1/2 条短…</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: 发送前 JIT 实时校验器 to 短信 / 邮件 / Push 网关">
          <line class="dd-line-accent" x1="680" y1="720" x2="1066" y2="720" stroke="#bf4520" stroke-width="1.4" marker-end="url(#42-cdp-marketing-automation-1-1-arrow-accent)"/>
          <rect class="dd-mask" x="695" y="699" width="164" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="777" y="710" fill="#bf4520" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">下发短信 (幂等键: jrn_…</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="124" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="40" y="32" width="124" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="48" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="66" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="102" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">业务交易服务</text>
        <rect class="dd-mask" x="212" y="32" width="160" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="212" y="32" width="160" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="220" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="236" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="292" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">事件总线与 CDP 画像库</text>
        <rect class="dd-mask" x="424" y="32" width="124" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="424" y="32" width="124" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="432" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="450" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
        <text class="dd-txt-ink" x="486" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">画布状态机</text>
        <text class="dd-txt-muted" x="486" y="84" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">延时队列</text>
        <rect class="dd-mask" x="600" y="32" width="160" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="600" y="32" width="160" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="608" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="622" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="680" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">发送前 JIT 实时校验器</text>
        <rect class="dd-mask" x="812" y="32" width="124" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="812" y="32" width="124" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="820" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="838" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
        <text class="dd-txt-ink" x="874" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">全局频控引擎</text>
        <text class="dd-txt-muted" x="874" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Redis</text>
        <rect class="dd-mask" x="976" y="32" width="180" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="976" y="32" width="180" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="984" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="1000" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
        <text class="dd-txt-ink" x="1066" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">短信 / 邮件 / Push 网关</text>
        <line class="dd-rule" x1="40" y1="804" x2="1172" y2="804" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="820" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="836" x2="68" y2="836" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#42-cdp-marketing-automation-1-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="839" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="836" x2="212" y2="836" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#42-cdp-marketing-automation-1-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="839" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="836" x2="352" y2="836" stroke="#bf4520" stroke-width="1.4" marker-end="url(#42-cdp-marketing-automation-1-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="839" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

---

## 核心术语表

| 术语 | 业务与技术含义 |
| :--- | :--- |
| **Tracking Plan（埋点契约）** | 以 JSON Schema 定义的机器强校验契约，规定合法事件名、属性类型及敏感等级 |
| **Deterministic Stitching（确定性缝合）** | 仅在具备强认证凭据（如登录绑定 `anonymous_id` 与 `user_id`）时合并图谱节点 |
| **Probabilistic Stitching（概率性缝合）** | 基于统计共现信号（IP、设备指纹）推断潜在同人或家庭关系，严禁混入交易级图谱 |
| **Super-Node（超级节点）** | 因公用终端、未重置 Cookie 或 `"null"` 哨兵值导致上千名无关用户被错误合并的污染画像 |
| **Reverse ETL（反向 ETL）** | 将数仓建模加工好的指标增量回写至 CRM、营销引擎与广告平台的同步管道 |
| **Snapshot Differencing（快照差分）** | 将当前数仓查询结果与上一轮快照表进行哈希比对，仅输出最小化的增删改增量 |
| **Journey Canvas（生命周期画布）** | 驱动单个用户跨越时间延迟、条件分支与多通道触达的有状态多步 DAG 状态机 |
| **Exit Criteria（全局退出条件）** | 一旦满足（如“已下单”、“已退订”、“发起高优投诉”）立即将在途用户移出画布的全局规则 |
| **Just-In-Time (JIT) Evaluation** | 在定时器到期、消息下发前的最后一毫秒重新拉取最新画像、库存与退订状态进行二次校验 |
| **Global Frequency Capping（全局频控）** | 跨所有画布、业务线与通道的集中式限流器，防止单一用户在滑动窗口内被过度打扰 |
| **Quiet Hours（免打扰静默时段）** | 按收件人当地时区抑制夜间（21:00–08:00）营销推送，并结合 TTL 决定顺延或丢弃 |
| **Suppression List（全局压制黑名单）** | 汇总硬退信、垃圾投诉、主动退订及 GDPR 删除请求的强拦截名单 |

---

## 常见架构与业务模式

### 模式 1：基于不可变身份边账本（Immutable Identity Edge Ledger）的无损图合并与拆分

当两个画像合并时，**严禁原地 UPDATE 覆盖历史原始事件表中的 `user_id`**。若原地改写 1,000 万条历史事件，一旦发现是会议室公用 iPad 或 SDK Bug 引发的误合并，将因原始血缘被毁而**彻底无法拆分还原**。
- 原始行为事件采用只追加（Append-Only）存储，保留上报时的 `(source_id, anonymous_id, observed_user_id)`。
- 维护**身份边账本（Identity Edge Ledger）**（`edge_id, node_a, node_b, link_reason, created_at, revoked_at`）及物化**身份映射表**（`identifier -> canonical_profile_id, graph_version`）。
- 撤销错误合并时，仅需将污染边标记为 `revoked_at = NOW()` 并重算受影响子图的连通分量，即可在秒级内无损分离。

### 模式 2：实时流（Fast-Path）与数仓批处理（Deep-Path）双速分群

- **实时流式分群（< 2 秒）**：由 Flink / Kafka Streams + Redis/RocksDB 驱动，用于高时效触发（结账失败实时挽回、新手引导卡点提示）。
- **数仓深度分群（15～60 分钟）**：由 Snowflake/BigQuery + Reverse ETL 驱动，用于关联埋点、Stripe 账单、工单满意度与 ML 流失模型的复杂多表圈选。

### 模式 3：基于回执监听的多通道级联降级触达

优先下发零边际成本的站内信或 App Push -> 等待 2 小时监听 `Push Opened` 回执 -> 未打开则降级发邮件 -> 24 小时后仅对高客单价（`cart_value > $150`）且未响应用户调用付费短信通道。

---

## 常见踩坑与边界情况

- **前端把 `"null"`、`"undefined"`、`"guest"` 传给 `identify()`**：未登录时前端若把空变量序列化成 `"undefined"` 上报，而网关缺少哨兵值黑名单拦截（`"null"`, `"undefined"`, `"none"`, `"anonymous"`, `"guest"`, `"0"`, `"false"`），全站未登录访客会在几分钟内合并成一个数百万人的超级画像。
- **企业邮箱安全网关预抓取导致“伪打开/伪点击”**：Mimecast、Proofpoint 及 Apple 邮件隐私保护（MPP）会在投递后几毫秒内自动加载像素并扫描点击所有链接。画布分支必须剔除扫描器 User-Agent 及投递后 1 秒内的机器点击。
- **画布版本演进导致在途用户状态悬挂**：当 4 万名用户停留在画布 `v1` 的“等待 7 天”节点时，原地删改节点发布 `v2` 会导致定时器唤醒时指针崩溃。必须将画布版本设为不可变：在途用户沿 `v1`（`Draining` 排空态）走完，新用户进入 `v2`。
- **限时活动在免打扰队列中过期**：若“午夜闪购最后 3 小时”在 22:30 进入免打扰队列顺延至次日 8:00，用户收到时活动早已结束。排队消息必须携带 `expires_at`（TTL），唤醒时若已过期则直接丢弃。

---

## 行业实战教训与非直观最佳实践

### 1. “公用自助终端 / 医院护士站超级节点”画像合并爆炸事故

最具破坏力的 CDP 事故源于对 `device_id` / `anonymous_id` ↔ `user_id` 执行无约束传递闭包：护士站公用浏览器、机场值机终端或 QA 团队在同一浏览器连续登录 60 个账号且未清缓存，共享同一个 Cookie `anonymous_id = anon_shared_99`。护士 1（`u_101`）登出时**前端漏调 `analytics.reset()` 轮换 `anonymous_id`**，护士 2（`u_102`）随后登录，传递闭包将两人合并为同一主画像，数周内滚雪球吞并 4,000+ 独立账号，导致查询 OOM 且把护士 1 的隐私通知发到护士 400 的邮箱。

| 防御层级 | 核心机制与阈值 | 触发越界时的处置行为 |
| :--- | :--- | :--- |
| **1. 登出强制轮换标识** | 将 `analytics.reset()` 强绑定至退出登录钩子 | 登出瞬间生成全新 UUID 覆盖 `anonymous_id` 并清空本地缓存 |
| **2. 哨兵值黑名单拦截** | 拒绝匹配 `^(null\|undefined\|none\|guest\|admin\|test\|0\|-1)$` | 接入层直接丢弃非法身份边，仅保留原始匿名事件 |
| **3. 节点最大度数熔断** | 限制 `单 anon_id 最多绑定 3 个 user_id`、`单簇节点 <= 50` | 将超限 `anon_id` 隔离为**“公用设备节点”**，禁止参与跨用户传递合并 |
| **4. 主键排他性铁律** | 严禁通过共享 `anon_id` 合并两个拥有**不同实名主键**（`u_101` 与 `u_102`）的画像 | 将 `anon_id` 未来事件归属切换给新登录的 `u_102`，**绝不合并**两实名账号 |

---

### 2. 等待节点状态陈旧与发送前 JIT 双阶段门禁

入场时预渲染消息体塞入延迟队列 `(send_at: T + 3天)` 会导致用户在等待期内已原价购买、发起 P1 投诉或申请注销后仍收到错误营销信息。
1. **延时队列仅存状态指针**：只存 `(journey_instance_id, profile_id, current_node_id, wake_timestamp)`。
2. **出队瞬间同步执行 JIT 校验**：Worker 唤醒瞬间实时复核：`marketing_opt_in == true` 且不在全局压制黑名单、重新评估全局退出条件与节点准入条件（`has_completed_checkout == false AND open_p1_tickets == 0 AND item_in_stock == true`），并实时拉取最新价格与库存渲染模板。

---

### 3. 基于 Redis Lua 的全局跨通道原子频控

所有外发请求在调用网关前必须经过统一**触达策略引擎**，通过单次 Redis Lua 脚本原子检查并递增滑动窗口计数器：

```text
KEYS[1] = "fcap:global:24h:{profile_id}"       -- 全通道 24 小时最多触达 2 次营销消息
KEYS[2] = "fcap:channel:email:7d:{profile_id}" -- 邮件通道滚动 7 天最多 4 封营销邮件
KEYS[3] = "fcap:channel:sms:7d:{profile_id}"   -- 短信通道滚动 7 天最多 1 条营销短信
KEYS[4] = "fcap:dedup:msg:{idempotency_key}"   -- 精确到画布节点的防重放幂等锁
```

| 优先级分层 | 典型消息场景 | 频控计数器行为 | 夜间免打扰策略 |
| :--- | :--- | :--- | :--- |
| **P0：核心交易与安全** | 密码重置、2FA 验证码、支付收据、安全告警 | **无条件穿透所有频控**（不消耗营销额度） | **7×24 小时立即下发** |
| **P1：高意图行为触发** | 购物车放弃挽回、试用期明日到期提醒 | 适用**宽松配额**（优先于 P2 预留专属槽位） | 未超 `expires_at` 则顺延至早 8:00 |
| **P2：大盘批量促销广播** | 周报、新功能群发、节日大促广播 | 触及上限时**严格拦截丢弃或延后**，让路给 P1 | 顺延至早间窗口，过期则直接丢弃 |

---

## 速查参考

| 架构决策领域 | 生产环境推荐实践 |
| :--- | :--- |
| **事件采集契约** | 统一 `track` / `identify` / `group` 语义，接入层强制校验 JSON Schema Tracking Plan，违规事件路由至可重放隔离队列 |
| **身份图谱存储** | 只追加的**身份边账本（Edge Ledger）** + 物化映射表；严禁原地覆写历史事件的 `user_id`，确保误合并可秒级拆分 |
| **超级节点护栏** | 拦截 `"null"`/`"undefined"`/`"guest"` 哨兵值，限制单 `anon_id` 关联实名数 `<= 3`，严禁通过共享 Cookie 合并两个不同实名主键 |
| **Reverse ETL** | 数仓快照表 `SHA256` 行哈希差分 + CRM Bulk 批量接口 + 每日 API 配额熔断器（达全组织 70% 时自动暂停后台同步） |
| **画布等待节点** | 延时队列仅存状态指针；唤醒瞬间执行 **JIT 实时重校验**（复核退出条件、库存、进行中投诉工单与退订状态） |
| **跨通道全局频控** | 基于 `profile_id` 的 Redis Lua 滑动窗口计数（全局 24h + 分通道 7d），区分 `P0 交易直通`、`P1 行为触发优先` 与 `P2 广播降级` |
