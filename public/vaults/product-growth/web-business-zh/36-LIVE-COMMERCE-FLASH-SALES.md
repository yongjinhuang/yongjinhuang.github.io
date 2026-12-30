# 直播电商、实时竞拍与高并发秒杀系统

## 这是什么？

直播电商、实时竞拍与高并发秒杀（Flash Sales / Drops）位于超低延迟音视频流媒体、亚秒级实时竞价状态机与极限并发库存分配的交汇点。典型代表包括海外的 Whatnot、TikTok Shop Live、Palmstreet、eBay Live、Nike SNKRS、Shopify Flash Drops，以及国内的抖音电商直播、淘宝直播、快手电商、得物抽签发售等。传统货架电商中，用户异步浏览、花几分钟结账，极少在同一毫秒争抢数据库同一行记录；而在直播间与限量秒杀场景下，主播举起孤品球星卡或宣布 1,000 双联名球鞋上架，对着 10 万在线观众喊出“3、2、1，上链接！”，数万次出价（Bid）或抢购请求会在 200 毫秒内同时砸向同一个商品 ID。

从工程视角看，你正在构建两套紧密耦合的实时交易引擎：
1. **亚秒级实时竞拍引擎（Live Auction Engine）**：在内存中串行裁决高频出价、确定性解析代理最高出价（Proxy/Max Bidding）、执行防狙击的 **延时拍/爆米花竞价（Soft-Close / Popcorn Bidding）** 顺延逻辑、将竞价浮层与视频显示时间戳（PTS）对齐，并在落槌瞬间完成预授权扣款。
2. **高并发秒杀与抽签管道（Flash-Sale & Drop Pipeline）**：通过边缘虚拟候诊室（Virtual Waiting Room）拦截黄牛脚本，执行公平抽签或令牌桶准入，利用 Redis Lua 原子锁库与有效期租约（Cart-Hold TTL），并对同场直播连续拍中多件商品的买家自动执行合并发货计费（Live Bundled Shipping）。

## 为什么要懂？

传统 CRUD 电商架构在直播竞拍与秒杀流量下会瞬间雪崩。若让 50,000 个并发直接对数据库同一行执行 `UPDATE inventory SET stock = stock - 1`，行锁争用（Hot-Key Contention）会瞬间耗尽连接池。就算服务未挂，粗糙的业务逻辑也会引发严重事故：黄牛脚本在 80 毫秒内把 100% 库存锁进未付款购物车，真用户全部看到“已售罄”；视频流缓冲延迟 3 秒导致观众听到主播喊“还有 5 秒”时出价却报错“竞拍已结束”；或买家在一场直播拍中 10 张 $5 卡牌，却被收了 10 次 $6 首重运费（合计 $60 运费）而当场弃单。

掌握单写者内存 Actor 竞拍模型、音视频 PTS 时间戳同步、预验资入列（Pre-Verified Queue）及直播间合单运费累加器，是设计任何高争用实时交易系统（演唱会抢票、潮玩抽签、收藏品竞拍）的核心基本功。

## 业务流程

### 直播前排品（Run-of-Show）与“小黄车”置顶（Pinning）

开播前，卖家编排本场商品清单（Show Catalog，含 50～300 个拍品），分为四种交易模式：
- **实时竞拍（Live Auctions）**：孤品或非标品（球星卡、中古奢侈品、绿植），$1 起拍，倒计时 10～30 秒。
- **限时秒杀（Flash Drops）**：标品限量库存（如 500 件卫衣），主播点击“开抢”瞬间解锁。
- **拆卡/盲盒拼团（Box Breaks）**：观众购买随机卡位（如 30 支 NBA 球队随机一支），满员后主播在镜头前现场拆盒。
- **福袋与买家专属抽奖（Giveaways）**：用于拉升留存率或回馈本场已购买家的免费抽奖。

主播点击某拍品的**“置顶讲解（Pin to Stage）”**时，服务端广播 `LOT_PINNED` 事件，在所有观众播放器底部实时渲染交互式出价/抢购卡片。

### 实时竞拍：绝杀模式（Sudden-Death）vs. 延时防狙击（Soft-Close）

- **绝杀拍（Sudden-Death）**：15 秒倒计时归零立即落槌，不顺延。出货效率高，但极度偏袒低延迟网络与抢拍脚本（Sniping Bots）。
- **延时拍 / 爆米花竞价（Soft-Close / Popcorn Bidding）**：高价值拍品的防狙击标准。当剩余时间小于阈值（`soft_close_window`，如最后 10 秒）时，每收到有效新出价，服务端自动将倒计时重置回 10 秒（如 `00:02` 出价跳回 `00:10`），直到连续 10 秒无人加价才落槌。

```html preview title="实时竞拍：绝杀模式（Sudden-Death）vs. 延时防狙击（Soft-Close）"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>实时竞拍：绝杀模式（Sudden-Death）vs. 延时防狙击（Soft-Close）</title>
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
      --motion-total: 3920ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">State Machine · Product Growth</p>
    <h1>实时竞拍：绝杀模式（Sudden-Death）vs. 延时防狙击（Soft-Close）</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1092" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="36-live-commerce-flash-sales-0-0-title 36-live-commerce-flash-sales-0-0-desc">
        <title id="36-live-commerce-flash-sales-0-0-title">实时竞拍：绝杀模式（Sudden-Death）vs. 延时防狙击（Soft-Close）</title>
        <desc id="36-live-commerce-flash-sales-0-0-desc">实时竞拍：绝杀模式（Sudden-Death）vs. 延时防狙击（Soft-Close）：State Machine图，展示 [start], Staged, Pinned_Live, Bid_Validation 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="36-live-commerce-flash-sales-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="36-live-commerce-flash-sales-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="36-live-commerce-flash-sales-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="36-live-commerce-flash-sales-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="36-live-commerce-flash-sales-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#36-live-commerce-flash-sales-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 508,64 V 128" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-live-commerce-flash-sales-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 512,192 V 204 Q 512,212 520,212 H 542 Q 550,212 550,220 V 304" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#36-live-commerce-flash-sales-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 485,368 V 380 Q 485,388 477,388 H 443 Q 435,388 435,396 V 464" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-live-commerce-flash-sales-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 389,464 V 412 Q 389,404 381,404 H 228 Q 220,404 220,396 V 236 Q 220,228 228,228 H 458 Q 466,228 466,236 V 304" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-live-commerce-flash-sales-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 412,528 V 548 H 416 V 608" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-live-commerce-flash-sales-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 408,672 V 684 Q 408,692 400,692 H 324 Q 316,692 316,700 V 768" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-live-commerce-flash-sales-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 293,832 V 844 Q 293,852 301,852 H 431 Q 439,852 439,860 V 944" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-live-commerce-flash-sales-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 339,832 V 860 Q 339,868 347,868 H 433 a 6,6 0 0,1 12,0 H 631 Q 639,868 639,876 V 944" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-live-commerce-flash-sales-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 385,944 V 892 Q 385,884 377,884 H 212 Q 204,884 204,876 V 252 Q 204,244 212,244 H 214 a 6,6 0 0,1 12,0 H 460 a 6,6 0 0,1 12,0 H 486 Q 494,244 494,252 V 304" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-live-commerce-flash-sales-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 593,944 V 908 Q 593,900 585,900 H 445 a 6,6 0 0,0 -12,0 H 391 a 6,6 0 0,0 -12,0 H 196 Q 188,900 188,892 V 268 Q 188,260 196,260 H 198 a 6,6 0 0,1 12,0 H 214 a 6,6 0 0,1 12,0 H 460 a 6,6 0 0,1 12,0 H 488 a 6,6 0 0,1 12,0 H 514 Q 522,260 522,268 V 304" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-live-commerce-flash-sales-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 531,368 V 412 Q 531,420 539,420 H 596 Q 604,420 604,428 V 464" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-live-commerce-flash-sales-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 608,528 V 560 Q 608,564 604,564 H 604 Q 600,564 600,568 V 608" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-live-commerce-flash-sales-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 581,672 V 700 Q 581,708 573,708 H 512 Q 504,708 504,716 V 768" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-live-commerce-flash-sales-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 627,672 V 716 Q 627,724 635,724 H 692 Q 700,724 700,732 V 768" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-live-commerce-flash-sales-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 512,192 V 204 Q 512,212 520,212 H 542 Q 550,212 550,220 V 304"/>
        <rect class="dd-mask" x="516" y="89" width="132" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="582" y="100" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">卖家在商品库创建拍品</text>
        <rect class="dd-mask" x="558" y="251" width="156" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="636" y="262" fill="#bf4520" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">主播点击“开始竞拍” (倒…</text>
        <rect class="dd-mask" x="443" y="419" width="156" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="521" y="430" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">观众右滑出价 (常规加价…</text>
        <rect class="dd-mask" x="261" y="207" width="164" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="343" y="218" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">校验失败 (未预授权 / 出…</text>
        <rect class="dd-mask" x="424" y="571" width="156" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="502" y="582" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">校验通过 -&gt; 执行确定性…</text>
        <rect class="dd-mask" x="280" y="699" width="164" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="362" y="710" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">更新最高出价人 &amp; 领先价…</text>
        <rect class="dd-mask" x="284" y="859" width="164" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="366" y="870" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">剩余时间 重置 remainin…</text>
        <rect class="dd-mask" x="647" y="899" width="160" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="727" y="910" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">剩余时间 &gt;= 10s -&gt; 保…</text>
        <rect class="dd-mask" x="212" y="557" width="152" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="288" y="568" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">广播 NEW_HIGH_BID +…</text>
        <rect class="dd-mask" x="48" y="573" width="132" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="114" y="584" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">广播 NEW_HIGH_BID</text>
        <rect class="dd-mask" x="486" y="399" width="164" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="568" y="410" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">服务端单调时钟归零 (0ms…</text>
        <rect class="dd-mask" x="608" y="579" width="164" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="690" y="590" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">扣划中标者预授权卡 + 累…</text>
        <rect class="dd-mask" x="464" y="687" width="156" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="542" y="698" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">扣款成功 -&gt; 并入买家本…</text>
        <rect class="dd-mask" x="586" y="731" width="156" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="664" y="742" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">扣款失败 -&gt; 标记违约并…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transition">
          <circle class="dd-filled-dia" cx="508" cy="56" r="6" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Staged">
          <rect class="dd-mask" x="432" y="128" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="432" y="128" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="440" y="134" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="458" y="143" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="508" y="171" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Staged</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Pinned_Live">
          <rect class="dd-mask" x="432" y="304" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="432" y="304" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="440" y="310" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="458" y="319" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="508" y="347" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pinned_Live</text>
          <text class="dd-wm-accent" x="576" y="362" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Bid_Validation, Hammered_Lock">
          <rect class="dd-mask" x="336" y="464" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="336" y="464" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="344" y="470" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="362" y="479" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="412" y="507" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Bid_Validation</text>
          <rect class="dd-mask" x="528" y="464" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="528" y="464" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="536" y="470" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="554" y="479" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="604" y="507" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Hammered_Lock</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Proxy_Resolution, Payment_Capture">
          <rect class="dd-mask" x="336" y="608" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="336" y="608" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="344" y="614" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="362" y="623" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="412" y="651" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Proxy_Resolution</text>
          <rect class="dd-mask" x="528" y="608" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="528" y="608" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="536" y="614" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="554" y="623" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="604" y="651" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment_Capture</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Soft_Close_Check, Sold_Bundled, Payment_Failed">
          <rect class="dd-mask" x="240" y="768" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="240" y="768" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="248" y="774" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="266" y="783" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="316" y="811" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Soft_Close_Check</text>
          <rect class="dd-mask" x="432" y="768" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="432" y="768" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="440" y="774" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="458" y="783" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="508" y="811" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sold_Bundled</text>
          <rect class="dd-mask" x="624" y="768" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="624" y="768" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="632" y="774" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="650" y="783" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="700" y="811" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment_Failed</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Broadcast_Extension, Broadcast_Tick">
          <rect class="dd-mask" x="324" y="944" width="176" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="324" y="944" width="176" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="332" y="950" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="350" y="959" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="412" y="987" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Broadcast_Extension</text>
          <rect class="dd-mask" x="540" y="944" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="540" y="944" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="548" y="950" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="566" y="959" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="616" y="987" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Broadcast_Tick</text>
        </g>
        <line class="dd-rule" x1="40" y1="1040" x2="920" y2="1040" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1056" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1068" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1076" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1068" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1076" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>7</span> of 7</span>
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

### 确定性代理最高出价（Proxy / Custom Max Bidding）

观众可输入保密的**代理最高心理价（Proxy Max Bid）**（如当前价 $10、加价幅度 $2 时，直接设定上限 $100）：
1. 引擎在内存中保密存储上限 $100，对外仅将领先价推至最小领先额（$12）。
2. 若他人出价 $20，引擎在同一次原子内存计算中自动替代理买家跟价至 $22，无需客户端网络往返。
3. **同价时间戳优先（Tie-Breaking）**：若第二位买家也提交 $100 上限，**先提交 $100 的买家**在 $100 价位保持领先。

### 高并发秒杀与虚拟候诊室抽签流转（Virtual Waiting Room Flow）

当 25 万人争抢 1,000 双限量球鞋时，生产级秒杀采用边缘**虚拟候诊室 / 公平抽签队列**配合 Redis Lua 原子锁库租约：

```html preview title="高并发秒杀与虚拟候诊室抽签流转（Virtual Waiting Room Flow）"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>高并发秒杀与虚拟候诊室抽签流转（Virtual Waiting Room Flow）</title>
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
      --motion-total: 3920ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>高并发秒杀与虚拟候诊室抽签流转（Virtual Waiting Room Flow）</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1144" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="36-live-commerce-flash-sales-1-1-title 36-live-commerce-flash-sales-1-1-desc">
        <title id="36-live-commerce-flash-sales-1-1-title">高并发秒杀与虚拟候诊室抽签流转（Virtual Waiting Room Flow）</title>
        <desc id="36-live-commerce-flash-sales-1-1-desc">高并发秒杀与虚拟候诊室抽签流转（Virtual Waiting Room Flow）：Architecture图，展示 T=0 瞬间 250,000 并发请求涌入, 边缘 CDN 守门员与人机护盾 (设备硬件证明、限流、质询校验), 429 拦截 / 静默影子丢弃, 虚拟候诊室 / 限时抽签池 (收集120秒入场意向 或 令牌桶匀速放行) 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="36-live-commerce-flash-sales-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="36-live-commerce-flash-sales-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="36-live-commerce-flash-sales-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="36-live-commerce-flash-sales-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="36-live-commerce-flash-sales-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#36-live-commerce-flash-sales-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 462,112 V 132 H 466 V 176" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#36-live-commerce-flash-sales-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 427,248 V 260 Q 427,268 419,268 H 340 Q 332,268 332,276 V 340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-live-commerce-flash-sales-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 497,248 V 276 Q 497,284 505,284 H 568 Q 576,284 576,292 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-live-commerce-flash-sales-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 611,416 V 428 Q 611,436 619,436 H 724 Q 732,436 732,444 V 912 Q 732,920 724,920 H 466 Q 458,920 458,928 V 996" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-live-commerce-flash-sales-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 541,416 V 444 Q 541,452 533,452 H 480 Q 472,452 472,460 V 496" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-live-commerce-flash-sales-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 503,584 V 596 Q 503,604 511,604 H 740 Q 748,604 748,612 V 928 Q 748,936 740,936 H 516 Q 508,936 508,944 V 996" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-live-commerce-flash-sales-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 433,584 V 612 Q 433,620 441,620 H 446 Q 454,620 454,628 V 664" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-live-commerce-flash-sales-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 422,732 V 744 Q 422,752 414,752 H 334 Q 326,752 326,760 V 824" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-live-commerce-flash-sales-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 494,732 V 760 Q 494,768 502,768 H 590 Q 598,768 598,776 V 812" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-live-commerce-flash-sales-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 602,900 V 944 Q 602,952 594,952 H 514 a 6,6 0 0,0 -12,0 H 464 a 6,6 0 0,0 -12,0 H 416 Q 408,952 408,960 V 996" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#36-live-commerce-flash-sales-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 462,112 V 132 H 466 V 176"/>
        <rect class="dd-mask" x="314" y="275" width="132" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="380" y="286" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">脚本机器人 / 未验资</text>
        <rect class="dd-mask" x="454" y="263" width="164" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="536" y="274" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">真人验证 + 已完成支付预…</text>
        <rect class="dd-mask" x="740" y="671" width="120" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="800" y="682" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">未中签 / 库存售罄</text>
        <rect class="dd-mask" x="464" y="431" width="84" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="506" y="442" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">中签获准购买</text>
        <rect class="dd-mask" x="756" y="763" width="96" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="804" y="774" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">可用库存 == 0</text>
        <rect class="dd-mask" x="462" y="635" width="164" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="544" y="646" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">锁定成功 (reservation…</text>
        <rect class="dd-mask" x="326" y="759" width="96" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="374" y="770" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">TTL内扣款成功</text>
        <rect class="dd-mask" x="476" y="747" width="140" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="546" y="758" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">扣款失败 或 90秒超时</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: T=0 瞬间 250,000 并发请求涌入">
          <rect class="dd-mask" x="348" y="48" width="228" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="348" y="48" width="228" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="356" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="370" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="462" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">T=0 瞬间 250,000 并发请求涌入</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 边缘 CDN 守门员与人机护盾">
          <rect class="dd-mask" x="352" y="176" width="220" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="352" y="176" width="220" height="72" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="360" y="182" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="378" y="191" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="462" y="214" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">边缘 CDN 守门员与人机护盾</text>
          <text class="dd-txt-muted" x="462" y="232" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(设备硬件证明、限流、质询校验)</text>
          <text class="dd-wm-accent" x="564" y="242" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 429 拦截 / 静默影子丢弃, 虚拟候诊室 / 限时抽签池">
          <rect class="dd-mask" x="240" y="340" width="184" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="240" y="340" width="184" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="248" y="346" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="262" y="355" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="332" y="383" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">429 拦截 / 静默影子丢弃</text>
          <rect class="dd-mask" x="464" y="328" width="224" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="464" y="328" width="224" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="472" y="334" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="486" y="343" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="576" y="367" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">虚拟候诊室 / 限时抽签池</text>
          <text class="dd-txt-muted" x="576" y="385" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(收集120秒入场意向 或 令牌桶匀速</text>
          <text class="dd-txt-muted" x="576" y="400" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">放行)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Redis Lua 原子预占库存">
          <rect class="dd-mask" x="352" y="496" width="224" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="352" y="496" width="224" height="88" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="360" y="502" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="378" y="511" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="464" y="535" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Redis Lua 原子预占库存</text>
          <text class="dd-txt-muted" x="464" y="553" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(校验限购 -&gt; DECR 库存 -&gt; 设</text>
          <text class="dd-txt-muted" x="464" y="568" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Cart-Hold TTL=90s)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 写入异步订单队列 &amp; 立即执行预授权 实扣">
          <rect class="dd-mask" x="348" y="664" width="228" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="348" y="664" width="228" height="68" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <rect class="dd-tag-soft" x="356" y="670" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.22)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="374" y="679" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="462" y="702" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">写入异步订单队列 &amp; 立即执行预授权</text>
          <text class="dd-txt-ink" x="462" y="717" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">实扣</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: 异步落盘关系型数据库 &amp; 核销租约, TTL 巡检器回收超时库存">
          <rect class="dd-mask" x="216" y="824" width="228" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="216" y="824" width="228" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="224" y="830" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="238" y="839" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="330" y="867" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">异步落盘关系型数据库 &amp; 核销租约</text>
          <rect class="dd-mask" x="484" y="812" width="228" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="484" y="812" width="228" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="492" y="818" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="506" y="827" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="598" y="851" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">TTL 巡检器回收超时库存</text>
          <text class="dd-txt-muted" x="598" y="869" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(INCR 回滚库存 -&gt; 触发下一轮定波</text>
          <text class="dd-txt-muted" x="598" y="884" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">补货)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: 候补波次池 (Waitlist Pool)">
          <rect class="dd-mask" x="356" y="996" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="356" y="996" width="212" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="364" y="1002" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="378" y="1011" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="462" y="1039" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">候补波次池 (Waitlist Pool)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1092" x2="920" y2="1092" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1108" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1120" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1128" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1120" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1128" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="1120" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1128" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-optional" x="385" y="1120" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="405" y="1128" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>7</span> of 7</span>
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

### 即时支付预授权与直播间合并发货计费

- **竞价前置验资与落槌秒扣**：观众必须先绑定地址并通过银行卡 `$0`/`$1` 验卡或**竞价预授权冻结（Pre-Auth Bid Hold）**才能解锁“右滑出价”；落槌瞬间服务端直接计算 `中标价 + 增量合单运费 + 税费` 并静默完成实扣，杜绝中标弃单。
- **有状态的直播间合并发货累加器（Live Bundled Shipping）**：按 `(livestream_id, seller_id, buyer_id)` 维护 `OPEN_BUNDLE` 合单包裹：第 1 单收首重运费（$4.50），第 2～8 单仅收续重差额（$0.00～$0.50），播后合并打印一张总面单。

## 常见术语

| 术语 | 含义 |
| --- | --- |
| **Soft-Close / Popcorn Bidding** | **延时拍 / 爆米花竞价**：倒计时最后 $N$ 秒（如 10 秒）内每有新出价，时钟重置回 $N$ 秒，防御尾盘毫秒级抢拍脚本。 |
| **Sudden-Death Auction** | **绝杀拍**：倒计时到 `00:00` 硬截断落槌，不顺延。 |
| **Proxy / Max Bidding** | **代理最高出价**：买家预设保密心理上限，系统自动以最小加价幅度代出价以维持领先。 |
| **Pre-Auth Bid Hold** | **竞价预授权**：出价前强制校验或冻结支付额度，消灭中标后不付款的跑单党。 |
| **Virtual Waiting Room Lottery** | **虚拟候诊室抽签**：如 Nike SNKRS Draw，在边缘等待室清洗机器人并按公平抽签分配稀缺库存。 |
| **Cart-Hold TTL** | **锁库有效期**：秒杀预占库存的短期租约（60～120 秒），超时未付自动回收。 |
| **Live Bundled Shipping** | **直播间合并发货**：将同一买家同场直播多次拍中的订单归集为一个包裹，仅收边际续重或升箱差价。 |
| **LL-HLS / WebRTC PTS Sync** | **流媒体显示时间戳同步**：将 WebSocket 竞价状态与播放器画面 **PTS** 在 LL-HLS（2～4s）或 WebRTC（<500ms）下对齐。 |
| **Swipe-to-Bid UX** | **右滑出价交互**：用滑动滑块替代单点按钮，防止看直播时大拇指误触引发“口袋误拍”。 |
| **Shill Bidding（托儿抬价）** | 卖家利用同伙或小号假装出价，试探真实买家代理上限或恶意哄抬成交价的欺诈行为。 |

## 常见模式

### 模式一：单写者内存 Actor 竞拍引擎（零锁争用）

严禁用数据库 `SELECT ... FOR UPDATE` 处理高频出价。按 `auction_id` 一致性哈希将同一拍品的所有出价路由至**单写者内存 Actor**（Elixir GenServer、Orleans Actor、Durable Object 或单线程 Redis Lua）。单事件循环微秒级串行处理比价、同价判定与 Soft-Close 顺延，状态变更异步落盘并通过边缘 WebSocket 广播单调 `seq_id` 与相对剩余时间 `remaining_ms`。

### 模式二：Redis Lua 两阶段预占 + 消息队列削峰管道

开抢前将库存预热至 Redis；抢购时用单条 Lua 脚本原子完成限购集合校验（`SISMEMBER`）、库存扣减（`DECR`）及 90 秒预占锁写入；随后发送 Kafka/SQS 消息由下游消费者匀速写入关系型数据库。

### 模式三：服务端单调相对时间差与 RTT 时钟校准

绝不广播绝对截止时间（`ends_at`）依赖手机本地 `Date.now()` 计算倒计时。在 WebSocket 建连时完成 RTT 时钟偏移握手，每次广播下发服务端相对剩余毫秒数 `remaining_ms`。

## 行业实战血泪史与非显性最佳实践

### 1. 视频流与 WebSocket 时钟漂移导致的“幽灵截胡”与 PTS 时间戳同步

**故障现场**：WebSocket 竞价消息 50ms 到达手机，但直播视频流（HLS/LL-HLS）存在 **3.5 秒缓冲延迟**。结果：(1) 竞拍刚结束，WebSocket 立即弹出**“恭喜 @Alex 拍中！”**横幅，而视频里主播才刚喊到*“最后 3 秒！”*，剧透毁掉悬念；(2) 观众听主播喊*“还有 5 秒”*赶紧出价，却收到 `ERR_AUCTION_CLOSED` 报错（服务端 2 秒前已截标），观众愤怒投诉平台暗箱操作或被“幽灵机器人截胡”。

**生产级解法**：
- **分层低延迟传输**：10 秒高频竞拍房强制采用 **WebRTC**（端到端延迟 <400ms），使音画与 WebSocket 误差控制在人类感知阈值内；LL-HLS 仅用于 60 秒长窗口秒杀大场。
- **SEI / ID3 显示时间戳（PTS）注入**：推流端将服务端单调时间戳写入视频帧 **H.264/H.265 SEI** 单元或 HLS ID3 标签，播放器实时计算画面滞后量 `video_lag_ms = server_clock - frame_pts`。
- **延迟感知 UI 分离渲染**：将中标撒花、转盘动画等视觉浮层按 `video_lag_ms` 延迟渲染以对齐主播口型；而权威倒计时始终对齐真实服务端 `remaining_ms`，并在画面滞后 >1s 时提示*“视频延迟 2.1s，请以顶部计时器为准”*。

### 2. 黄牛机器人恶意锁库攻击（Cart-Hold DoS）与“预验资入列”机制

**故障现场**：限量发售 2,000 件潮玩，若点击“去结算”即锁库 10 分钟，黄牛在开售 80ms 内启动 2 万个脚本把 2,000 件库存全部锁进未付款订单。真玩家在 12:00:01 看到**“已售罄”**离场；随后 10 分钟黄牛只挑转卖成功的 300 件付款，其余 1,700 件在 12:10 超时静默回流时已无人问津。

**生产级解法**：
- **前置预授权验资入列（零未付锁库窗口）**：严禁加购扣库存。进入抽签候诊室前，强制用户选好尺码地址并完成**支付预授权 + 3DS / Apple Pay 生物验资**。中签瞬间服务端直接实扣生成已支付订单，将无成本锁库时间压缩为 **0**。
- **底层卡指纹与定波回流**：基于支付网关返回的底层实体卡指纹（`card_fingerprint`）、标准化地址哈希及 `DeviceCheck`/`Play Integrity` 硬件证明去重；扣款失败回收的库存严禁单件静默回流，必须归集后每 3 分钟发起公告式**“第二波返场抽签（Wave 2 Drop）”**。

### 3. 直播间合单发货的体积重突变与拆单计费陷阱（Dimensional Weight Cliff）

**故障现场**：平台承诺*“首单运费 $5，同场后续每件仅加 $0.50”*。买家先拍中 8 个小摆件（共 1.2 磅），第 9 单以 $15 拍下一件超大号玩偶。9 件合箱（`20"×16"×14"`）瞬间触发物流商**体积重（DIM Weight / 抛重）**罚款（按 33 磅计费），快递成本飙至 **$29.50**，而买家只付了 $9 运费，卖家血本无归。

**生产级解法**：
- **结构化物流画像与出价前边际运费预览**：每个拍品绑定重量、预设箱型档位与可否合单属性。内存维护 `(stream_id, buyer_id)` **装箱累加器**，出价前实时计算 `边际运费 = Cost(已购包裹 + 当前拍品) - Cost(已购包裹)` 并在出价滑块下方直接展示（`"+ $0.00 合单免邮"` vs `"+ $6.50 大件升箱运费"`）。
- **超抛重自动拆单与中途打单锁定**：若合箱触发体积重导致比拆成两个独立包裹更贵，或卖家在直播中途已提前打印前 8 件面单（置为 `LOCKED_PRINTED`），系统自动为第 9 件开启 `合单包裹 #2`。

### 4. 福袋羊毛党女巫攻击与卖家“托儿哄抬价格（Shill Bidding）”检测

**故障现场**：(1) 群控脚本监测全网免费福袋倒计时，最后 10 秒塞入 3,000 个小号卷走 75% 奖品，微改地址格式（`Apt 4B`、`#4B`）发往同一转运仓；(2) 不良卖家让同伙小号每次加价 $10，精准试探并逼迫设定了 $300 代理上限的真实买家以最高价成交；若托儿不小心出到 $310 超越真买家，托儿虚拟卡便故意扣款失败或播后撤单。

**生产级解法**：
- **真实流媒体遥测与地址归一化**：福袋参与者必须有连续 HLS/WebRTC 分片拉取记录（拒绝空挂 WebSocket），并通过 Libpostal/CASS 邮政地址标准化与经纬度聚类，使同一物理住址的 50 个小号共享 1 张抽奖权重。
- **实时托儿抬价图谱检测**：实时监控每一对 `(seller_id, bidder_id)` 的四大特征：**专场出价集中度**（>70% 出价集中在该卖家房内却极少成交）、**代理上限试探指纹**（频繁在他人隐藏 `Proxy Max Bid` 下方 1～2 个阶梯精准停手）、**中标违约率**（中标后异常高比例扣款失败或撤单）以及 **网络/设备/地理邻近关联**，实时拦截关联出价。

## 踩坑提醒

1. **单点按钮引发“口袋误拍”**：必须采用**长距离右滑出价滑块（Swipe-to-Bid，拖动 >75% 行程）**，且自定义出价超当前价 3 倍时弹窗二次确认（防 $50 手滑输成 $500）。
2. **弹幕洪峰卡死出价 UI**：万人直播间每秒 300+ 条弹幕会卡死手机 DOM 主线程。必须将 `AUCTION_STATE` 走高优独立通道，服务端对弹幕采样限流（如 10 条/秒），并用虚拟列表隔离弹幕组件树。
3. **主播中途断网保护**：实时监控主播 WebRTC 关键帧心跳；活跃竞拍中视频中断超 3 秒，立即将拍品冻结为 `PAUSED_HOST_DISCONNECT`。
4. **合单跨单税费重算**：部分州对运费征税且设有单价免税门槛，多次落槌累加运费时需按每次新增边际运费精准计税。

## 速查表

| 模块 | 关键设计要点 |
| --- | --- |
| **四大直播交易模式** | 1. 延时防狙击竞拍（Soft-Close）；2. 绝杀拍（Sudden-Death）；3. 高并发限量秒杀（Flash Drop）；4. 直播拆卡/拼团（Box Break）与福袋 |
| **权威竞拍引擎架构** | 右滑出价 → 按 `auction_id` 一致性哈希 → 单写者内存 Actor → 校验预授权 → 代理最高价自动比价（同价先出者赢） → Soft-Close 顺延 → 落槌秒扣 |
| **秒杀防刷与锁库管道** | 边缘 CDN 硬件证明 → **入列前强制完成支付预授权验资** → 候诊室抽签/令牌桶 → Redis Lua 原子扣减与限购校验 → Kafka 异步落库 → 超时库存定波返场 |
| **直播间合单运费公式** | 合单键 `(stream_id, seller_id, buyer_id)` \| `边际运费 = Cost(已购累计重量体积 + 当前拍品) - Cost(已购包裹)` \| 超抛重或已打单自动拆为包裹 #2 |
| **四大生产风控防线** | 1. WebRTC (<400ms) + SEI/ID3 PTS 时间戳对齐防剧透与幽灵截胡；2. 预验资入列消灭未付款恶意锁库；3. 3D 装箱预演防抛重倒贴；4. 图谱识别托儿抬价与地址归一化防群控 |
