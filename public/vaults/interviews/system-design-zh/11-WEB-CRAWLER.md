# 设计网络爬虫

网络爬虫（也称为蜘蛛或机器人）系统性地浏览万维网以发现和下载网页。它是搜索引擎、数据挖掘管道和网络存档系统的基础组件。

---

## 1. 需求澄清

### 功能需求

| 需求            | 描述                                       |
| --------------- | ------------------------------------------ |
| 抓取网页        | 从数十亿个 URL 下载 HTML 内容              |
| 存储内容        | 持久化原始 HTML 和解析内容供下游消费者使用 |
| 提取链接        | 解析下载的页面并发现新的 URL               |
| 检测重复 URL    | 避免重复抓取相同的 URL                     |
| 检测重复内容    | 识别近似重复的页面（镜像站、内容聚合）     |
| 遵守 robots.txt | 遵循站点所有者声明的抓取规则               |
| 处理内容类型    | 处理 HTML、PDF、图片和其他媒体             |
| 增量抓取        | 根据变更频率重新抓取页面                   |
| URL 规范化      | 规范化 URL 以避免冗余抓取                  |

### 非功能需求

| 需求     | 目标                                        |
| -------- | ------------------------------------------- |
| 可扩展性 | 每月 10 亿页面                              |
| 礼貌性   | 遵守每域名速率限制、crawl-delay、robots.txt |
| 健壮性   | 处理蜘蛛陷阱、畸形 HTML、超时、服务器错误   |
| 可扩展性 | 插件架构支持新内容类型和提取逻辑            |
| 新鲜度   | 在重要页面变更后数小时内重新抓取            |
| 容错性   | 无单点故障；崩溃后可恢复                    |

### 规模估算

```
目标：           1,000,000,000 页面 / 月
每月天数：       30
每日页面数：     1B / 30 = ~33,333,333 页面/天
每秒页面数：     33.3M / 86,400 = ~386 页面/秒

平均页面大小：         500 KB（HTML + 嵌入资源）
每月原始存储：         1B * 500 KB = 500 TB / 月
每年原始存储：         500 TB * 12 = 6 PB / 年

所需带宽：             386 页面/秒 * 500 KB = ~193 MB/秒 = ~1.54 Gbps

每秒 DNS 查询：        ~386（缓存后以 90% 命中率降至 ~40/秒）

每个 URL 的元数据：    ~500 字节（URL、状态、时间戳、优先级）
URL 元数据存储：       1B * 500 字节 = 500 GB / 月
```

### 粗略估算总结

```
+-----------------------------+-------------------+
| 指标                        | 值                |
+-----------------------------+-------------------+
| 每秒页面数                  | ~400              |
| 带宽                        | ~1.5 Gbps        |
| 每月原始存储                | 500 TB            |
| 每月 URL 元数据             | 500 GB            |
| 每秒 DNS 查询               | ~400（缓存前）    |
| 所需爬虫实例                | 50-100            |
| 每页平均抓取延迟            | ~2-3 秒           |
+-----------------------------+-------------------+
```

以每秒约 400 页面、每次抓取约 2 秒计算，我们需要至少 800 个并发连接分布在多台爬虫机器上来维持吞吐量。

---

## 2. 高层架构

```html preview title="高层架构"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>高层架构</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>高层架构</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1304" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="11-web-crawler-0-0-title 11-web-crawler-0-0-desc">
        <title id="11-web-crawler-0-0-title">高层架构</title>
        <desc id="11-web-crawler-0-0-desc">2. 高层架构：Architecture图，展示 Seed URLs, URL Frontier (Priority Queue + Politeness), Robots.txt Cache (per domain), DNS Resolver Cache 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="11-web-crawler-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="11-web-crawler-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="11-web-crawler-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="11-web-crawler-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="11-web-crawler-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#11-web-crawler-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 488,104 V 116 Q 488,124 496,124 H 511 Q 519,124 519,132 V 184" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#11-web-crawler-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 461,244 V 256 Q 461,264 453,264 H 392 Q 384,264 384,272 V 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 523,244 V 272 Q 523,280 531,280 H 576 Q 584,280 584,288 V 324" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 388,384 V 396 Q 388,404 396,404 H 457 Q 465,404 465,412 V 464" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 588,380 V 412 Q 588,420 580,420 H 539 Q 531,420 531,428 V 464" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 494,524 V 539 Q 494,544 489,544 H 489 Q 484,544 484,549 V 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 451,648 V 660 Q 451,668 443,668 H 400 Q 392,668 392,676 V 728" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 369,796 V 808 Q 369,816 361,816 H 320 Q 312,816 312,824 V 892" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 415,796 V 824 Q 415,832 423,832 H 472 Q 480,832 480,840 V 892" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 509,648 V 676 Q 509,684 517,684 H 586 Q 594,684 594,692 V 732" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 578,792 V 840 Q 578,848 586,848 H 658 Q 666,848 666,856 V 892" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 670,952 V 964 Q 670,972 662,972 H 523 Q 515,972 515,980 V 1032" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 498,1100 V 1112 Q 498,1120 490,1120 H 484 Q 476,1120 476,1128 V 1164" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 469,1032 V 996 Q 469,988 461,988 H 232 Q 224,988 224,980 V 148 Q 224,140 232,140 H 449 Q 457,140 457,148 V 184" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-0-0-arrow)"/>
        <path data-motion-item data-step="1" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 488,104 V 116 Q 488,124 496,124 H 511 Q 519,124 519,132 V 184"/>
        <rect class="dd-mask" x="320" y="848" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="336" y="857" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="436" y="813" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="448" y="822" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="484" y="1136" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="500" y="1145" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="232" y="558" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="244" y="567" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Seed URLs, URL Frontier">
          <rect class="dd-mask" x="420" y="48" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="420" y="48" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Seed URLs</text>
          <rect class="dd-mask" x="388" y="184" width="200" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="388" y="184" width="200" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="210" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">URL Frontier</text>
          <text class="dd-txt-muted" x="488" y="228" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Priority Queue + Politeness)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Robots.txt Cache, DNS Resolver Cache">
          <rect class="dd-mask" x="308" y="324" width="152" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="308" y="324" width="152" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="384" y="350" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Robots.txt Cache</text>
          <text class="dd-txt-muted" x="384" y="368" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(per domain)</text>
          <rect class="dd-mask" x="500" y="324" width="168" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="500" y="324" width="168" height="56" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="584" y="356" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DNS Resolver Cache</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: HTML Downloader">
          <rect class="dd-mask" x="384" y="464" width="212" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="384" y="464" width="212" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="490" y="490" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">HTML Downloader</text>
          <text class="dd-txt-muted" x="490" y="508" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(HTTP client + retry + timeout)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Content Parser">
          <rect class="dd-mask" x="396" y="588" width="184" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="588" width="184" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="614" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Content Parser</text>
          <text class="dd-txt-muted" x="488" y="632" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(HTML parse, link extract)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Content Seen?, URL Extractor">
          <rect class="dd-mask" x="316" y="728" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="316" y="728" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="324" y="734" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="344" y="743" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="392" y="765" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Content Seen?</text>
          <text class="dd-txt-muted" x="392" y="783" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(SimHash / MinHash)</text>
          <rect class="dd-mask" x="508" y="732" width="156" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="508" y="732" width="156" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="586" y="758" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">URL Extractor</text>
          <text class="dd-txt-muted" x="586" y="776" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(normalize + extract)</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Discard, Content Store, URL Filter">
          <rect class="dd-mask" x="244" y="892" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="244" y="892" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="312" y="924" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Discard</text>
          <rect class="dd-mask" x="420" y="892" width="136" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="420" y="892" width="136" height="60" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="918" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Content Store</text>
          <text class="dd-txt-muted" x="488" y="936" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(S3 / HDFS)</text>
          <rect class="dd-mask" x="596" y="892" width="140" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="596" y="892" width="140" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="666" y="918" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">URL Filter</text>
          <text class="dd-txt-muted" x="666" y="936" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(blacklist, scope)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: URL Seen?">
          <rect class="dd-mask" x="412" y="1032" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="412" y="1032" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="420" y="1038" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="440" y="1047" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="488" y="1069" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">URL Seen?</text>
          <text class="dd-txt-muted" x="488" y="1087" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Bloom Filter)</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Discard">
          <rect class="dd-mask" x="420" y="1164" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="420" y="1164" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="1196" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Discard</text>
        </g>
        <line class="dd-rule" x1="40" y1="1252" x2="920" y2="1252" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1268" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1280" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1288" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1280" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1288" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="1280" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1288" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-input" x="385" y="1280" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1288" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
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

### 数据流概要

```
1. Seed URL 初始化 URL Frontier
2. Frontier 选择下一个 URL（遵循优先级 + 礼貌性）
3. 检查 robots.txt 缓存获取抓取权限
4. 通过 DNS 缓存解析域名
5. 通过 HTTP 客户端下载页面
6. 解析 HTML 内容并提取链接
7. 检查内容是否近似重复（SimHash）
8. 将唯一内容存储到对象存储
9. 规范化提取的 URL
10. 过滤 URL（范围、黑名单）
11. 检查 URL 去重（Bloom filter）
12. 将新 URL 加入 Frontier 队列
13. 重复以上步骤
```

---

## 3. 核心组件深入分析

### 3.1 Seed URL

Seed URL 用于引导抓取过程。种子的选择对覆盖范围和效率有极大影响。

**基于域名的种子：**

```
- 来自 Alexa/Similarweb 排名的顶级站点（前 10K 域名）
- 特定国家的顶级域名（.uk, .de, .jp）
- 已知的高质量目录（DMOZ, Wikipedia）
```

**基于主题的种子：**

```
- 每个垂直领域的精选列表（新闻、电商、学术）
- 主要站点的站点地图（sitemap.xml）
- 内容聚合器的订阅源（RSS, Atom）
```

**种子选择策略：**

```python
def generate_seeds():
    seeds = []

    # 第1层：具有高外链密度的主要枢纽
    seeds.extend(load_top_sites(count=10000))

    # 第2层：特定国家的入口点
    for country_tld in ['.uk', '.de', '.fr', '.jp', '.cn', '.br']:
        seeds.extend(load_top_sites_for_tld(country_tld, count=1000))

    # 第3层：特定主题的入口点
    for topic in ['news', 'academic', 'ecommerce', 'government']:
        seeds.extend(load_topic_seeds(topic, count=500))

    # 第4层：已知的站点地图
    seeds.extend(load_sitemap_urls())

    # 去重并分配初始优先级
    return deduplicate_and_prioritize(seeds)
```

**起始点优先级排序：**

| 层级 | 来源            | 优先级 | 理由           |
| ---- | --------------- | ------ | -------------- |
| 1    | 前 10K 域名     | 最高   | 最大外链覆盖   |
| 2    | 国家 TLD 领先者 | 高     | 地理覆盖       |
| 3    | 主题垂直领域    | 中     | 特定领域深度   |
| 4    | 站点地图        | 中     | 直接 URL 发现  |
| 5    | 重新抓取积压    | 可变   | 基于新鲜度需求 |

---

### 3.2 URL Frontier

URL Frontier 是最关键的组件。它决定下一个抓取哪个 URL，同时平衡两个相互竞争的关注点：**优先级**（优先抓取重要页面）和**礼貌性**（不要压垮任何单个主机）。

#### 架构

```html preview title="架构"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>架构</title>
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
      max-width: 1136px;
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
    svg { display: block; width: 100%; min-width: 1136px; }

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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>架构</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1136 1176" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="11-web-crawler-1-1-title 11-web-crawler-1-1-desc">
        <title id="11-web-crawler-1-1-title">架构</title>
        <desc id="11-web-crawler-1-1-desc">架构：Architecture图，展示 Incoming URLs, Prioritizer (PageRank, freshness, depth), Priority Queue P1 (High), Priority Queue P2 (Medium) 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="11-web-crawler-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="11-web-crawler-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="11-web-crawler-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="11-web-crawler-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="11-web-crawler-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#11-web-crawler-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 568,112 V 129 Q 568,132 571,132 H 571 Q 574,132 574,135 V 176" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 532,244 V 256 Q 532,264 524,264 H 322 Q 314,264 314,272 V 340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 578,244 V 273 Q 578,280 571,280 H 571 Q 564,280 564,287 V 340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 624,244 V 288 Q 624,296 632,296 H 818 Q 826,296 826,304 V 340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 318,404 V 416 Q 318,424 326,424 H 502 Q 510,424 510,432 V 500" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 582,404 V 432 Q 582,440 574,440 H 568 Q 560,440 560,448 V 500" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 830,404 V 448 Q 830,456 822,456 H 618 Q 610,456 610,464 V 500" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 570,568 V 581 Q 570,588 563,588 H 563 Q 556,588 556,595 V 632" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#11-web-crawler-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 511,700 V 712 Q 511,720 503,720 H 160 Q 152,720 152,728 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 539,700 V 728 Q 539,736 531,736 H 376 Q 368,736 368,744 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 568,700 V 744 Q 568,752 576,752 H 580 Q 588,752 588,760 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 597,700 V 760 Q 597,768 605,768 H 784 Q 792,768 792,776 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 625,700 V 776 Q 625,784 633,784 H 786 a 6,6 0 0,1 12,0 H 984 Q 992,784 992,792 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 156,896 V 908 Q 156,916 164,916 H 508 Q 516,916 516,924 V 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 372,896 V 924 Q 372,932 380,932 H 510 a 6,6 0 0,1 12,0 H 534 Q 542,932 542,940 V 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 591,896 V 940 Q 591,948 583,948 H 576 Q 568,948 568,956 V 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 796,896 V 956 Q 796,964 788,964 H 602 Q 594,964 594,972 V 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 996,896 V 972 Q 996,980 988,980 H 628 Q 620,980 620,988 V 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-1-1-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 570,568 V 581 Q 570,588 563,588 H 563 Q 556,588 556,595 V 632"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Incoming URLs">
          <rect class="dd-mask" x="492" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="492" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="500" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="514" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="568" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Incoming URLs</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Prioritizer">
          <rect class="dd-mask" x="472" y="176" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="472" y="176" width="196" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="480" y="182" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="494" y="191" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="570" y="213" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Prioritizer</text>
          <text class="dd-txt-muted" x="570" y="231" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(PageRank, freshness, depth)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Priority Queue P1 (High), Priority Queue P2 (Medium), Priority Queue P3">
          <rect class="dd-mask" x="208" y="340" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="208" y="340" width="212" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="216" y="346" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="234" y="355" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="314" y="383" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Priority Queue P1 (High)</text>
          <rect class="dd-mask" x="460" y="340" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="460" y="340" width="224" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="468" y="346" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="486" y="355" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="572" y="383" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Priority Queue P2 (Medium)</text>
          <rect class="dd-mask" x="724" y="340" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="724" y="340" width="204" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="732" y="346" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="750" y="355" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="826" y="383" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Priority Queue P3 (Low)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Front Queue Selector">
          <rect class="dd-mask" x="464" y="500" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="464" y="500" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="472" y="506" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="490" y="515" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="570" y="537" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Front Queue Selector</text>
          <text class="dd-txt-muted" x="570" y="555" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Weighted random / Round robin)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Politeness Router">
          <rect class="dd-mask" x="476" y="632" width="184" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="476" y="632" width="184" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="484" y="638" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="502" y="647" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="568" y="669" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Politeness Router</text>
          <text class="dd-txt-muted" x="568" y="687" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Assign URL to host queue)</text>
          <text class="dd-wm-accent" x="652" y="694" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Host Queue: cnn.com, Host Queue: bbc.com, Host Queue: nyt.com">
          <rect class="dd-mask" x="64" y="828" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="828" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="72" y="834" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="90" y="843" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="152" y="865" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Host Queue: cnn.com</text>
          <text class="dd-txt-muted" x="152" y="883" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Timer: 1s delay)</text>
          <rect class="dd-mask" x="280" y="828" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="280" y="828" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="288" y="834" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="306" y="843" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="368" y="865" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Host Queue: bbc.com</text>
          <text class="dd-txt-muted" x="368" y="883" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Timer: 2s delay)</text>
          <rect class="dd-mask" x="496" y="828" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="828" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="504" y="834" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="522" y="843" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="584" y="865" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Host Queue: nyt.com</text>
          <text class="dd-txt-muted" x="584" y="883" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Timer: 1s delay)</text>
          <rect class="dd-mask" x="712" y="828" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="712" y="828" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="720" y="834" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="738" y="843" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="792" y="865" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Host Queue: *.edu</text>
          <text class="dd-txt-muted" x="792" y="883" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Timer: 3s delay)</text>
          <rect class="dd-mask" x="912" y="828" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="912" y="828" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="920" y="834" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="938" y="843" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="992" y="865" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Host Queue: *.gov</text>
          <text class="dd-txt-muted" x="992" y="883" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Timer: 1s delay)</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Worker Thread Pool">
          <rect class="dd-mask" x="484" y="1024" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="484" y="1024" width="168" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="492" y="1030" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="508" y="1039" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="568" y="1061" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Worker Thread Pool</text>
          <text class="dd-txt-muted" x="568" y="1079" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(HTML Downloaders)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1124" x2="1096" y2="1124" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1140" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1152" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1160" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1152" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1160" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

#### 礼貌性队列实现

```python
class PolitenessQueue:
    """每主机 FIFO 队列，带速率限制。"""

    def __init__(self, host, crawl_delay=1.0):
        self.host = host
        self.crawl_delay = crawl_delay   # 请求之间的秒数
        self.queue = deque()
        self.last_access_time = 0

    def enqueue(self, url_entry):
        self.queue.append(url_entry)

    def can_dequeue(self):
        now = time.time()
        return (
            len(self.queue) > 0
            and (now - self.last_access_time) >= self.crawl_delay
        )

    def dequeue(self):
        if not self.can_dequeue():
            return None
        self.last_access_time = time.time()
        return self.queue.popleft()

    def size(self):
        return len(self.queue)
```

#### 优先级计算

```python
def calculate_priority(url, metadata):
    """
    计算抓取优先级分数（0-100，越高越重要）。
    """
    score = 0.0

    # 因素 1：域名权威度（0-30 分）
    domain_rank = get_domain_rank(url)  # 例如来自 Alexa
    if domain_rank <= 1000:
        score += 30
    elif domain_rank <= 10000:
        score += 20
    elif domain_rank <= 100000:
        score += 10

    # 因素 2：链接图中的 PageRank（0-25 分）
    pagerank = get_pagerank(url)
    score += min(pagerank * 25, 25)

    # 因素 3：新鲜度需求（0-25 分）
    if metadata.last_crawled is not None:
        hours_since_crawl = hours_since(metadata.last_crawled)
        change_rate = metadata.estimated_change_rate  # 每天变更次数
        staleness = hours_since_crawl * change_rate / 24.0
        score += min(staleness * 10, 25)
    else:
        score += 25  # 从未抓取过 = 高优先级

    # 因素 4：抓取深度（0-20 分，偏好浅层）
    depth = metadata.depth
    score += max(0, 20 - depth * 2)

    return min(score, 100)
```

#### Frontier 持久化

Frontier 必须能够在进程重启后恢复。两种常见方法：

```
方案 A：磁盘支持的队列（RocksDB / LevelDB）
  - 快速顺序写入
  - 可在崩溃后恢复
  - 单机 Frontier

方案 B：分布式消息队列（Kafka / RabbitMQ）
  - 多个 Frontier 分区
  - 分布式爬虫从 topic 消费
  - 内置持久化和重放功能
```

---

### 3.3 HTML 下载器

下载器负责通过 HTTP/HTTPS 获取网页。

#### 核心实现

```python
class HTMLDownloader:
    def __init__(self, config):
        self.timeout = config.get('timeout', 30)         # 秒
        self.max_retries = config.get('max_retries', 3)
        self.max_page_size = config.get('max_page_size', 10 * 1024 * 1024)  # 10MB
        self.user_agent = config.get('user_agent', 'MyCrawler/1.0')
        self.session = self._create_session()
        self.robots_cache = RobotsTxtCache()
        self.dns_cache = DNSCache()

    def _create_session(self):
        session = requests.Session()
        session.headers.update({
            'User-Agent': self.user_agent,
            'Accept': 'text/html,application/xhtml+xml',
            'Accept-Language': 'en-US,en;q=0.9',
            'Accept-Encoding': 'gzip, deflate',
        })
        return session

    def download(self, url):
        # 步骤 1：检查 robots.txt 权限
        if not self.robots_cache.is_allowed(url, self.user_agent):
            return DownloadResult(url=url, status='ROBOTS_BLOCKED')

        # 步骤 2：解析 DNS（带缓存）
        try:
            ip = self.dns_cache.resolve(get_host(url))
        except DNSError:
            return DownloadResult(url=url, status='DNS_FAILED')

        # 步骤 3：带重试的下载
        for attempt in range(self.max_retries):
            try:
                response = self.session.get(
                    url,
                    timeout=self.timeout,
                    stream=True,
                    allow_redirects=True
                )

                # 下载正文前检查内容长度
                content_length = int(
                    response.headers.get('Content-Length', 0)
                )
                if content_length > self.max_page_size:
                    return DownloadResult(
                        url=url, status='TOO_LARGE'
                    )

                # 带大小限制的内容读取
                content = self._read_with_limit(response)

                return DownloadResult(
                    url=url,
                    final_url=response.url,
                    status_code=response.status_code,
                    content=content,
                    content_type=response.headers.get('Content-Type'),
                    headers=dict(response.headers),
                    status='SUCCESS'
                )

            except requests.Timeout:
                if attempt == self.max_retries - 1:
                    return DownloadResult(url=url, status='TIMEOUT')
            except requests.ConnectionError:
                if attempt == self.max_retries - 1:
                    return DownloadResult(url=url, status='CONN_ERROR')

            # 重试之间的指数退避
            time.sleep(2 ** attempt)

    def _read_with_limit(self, response):
        chunks = []
        total = 0
        for chunk in response.iter_content(chunk_size=8192):
            total += len(chunk)
            if total > self.max_page_size:
                raise ContentTooLargeError()
            chunks.append(chunk)
        return b''.join(chunks)
```

#### Robots.txt 解析和缓存

```python
class RobotsTxtCache:
    def __init__(self, ttl=86400):   # 24 小时缓存
        self.cache = {}              # domain -> (RobotFileParser, expiry)
        self.ttl = ttl

    def is_allowed(self, url, user_agent):
        domain = get_domain(url)

        # 检查缓存
        if domain in self.cache:
            parser, expiry = self.cache[domain]
            if time.time() < expiry:
                return parser.can_fetch(user_agent, url)

        # 获取并解析 robots.txt
        robots_url = f"https://{domain}/robots.txt"
        try:
            resp = requests.get(robots_url, timeout=10)
            parser = RobotFileParser()
            parser.parse(resp.text.splitlines())
        except Exception:
            # 如果 robots.txt 无法访问，假定允许
            parser = RobotFileParser()
            parser.allow_all = True

        self.cache[domain] = (parser, time.time() + self.ttl)
        return parser.can_fetch(user_agent, url)

    def get_crawl_delay(self, domain, user_agent):
        if domain in self.cache:
            parser, _ = self.cache[domain]
            delay = parser.crawl_delay(user_agent)
            return delay if delay else 1.0
        return 1.0
```

#### DNS 解析缓存

```python
class DNSCache:
    """
    本地 DNS 缓存以减少 DNS 查询延迟。
    DNS 查询可能需要 10-200ms；缓存可将其降低到 <1ms。
    """

    def __init__(self, ttl=3600, max_size=100000):
        self.cache = LRUCache(max_size)
        self.ttl = ttl

    def resolve(self, hostname):
        cached = self.cache.get(hostname)
        if cached and time.time() < cached['expiry']:
            return cached['ip']

        # 执行实际的 DNS 查询
        ip = socket.gethostbyname(hostname)
        self.cache.put(hostname, {
            'ip': ip,
            'expiry': time.time() + self.ttl
        })
        return ip
```

#### 重定向处理

```
HTTP 重定向可以形成链式跳转。下载器必须：
1. 跟随重定向直到最大深度（例如 10 次）
2. 记录所有重定向后的最终 URL
3. 将最终 URL 视为规范 URL
4. 检测重定向循环

常见的重定向模式：
  http://example.com  ->  https://example.com       （协议升级）
  https://example.com ->  https://www.example.com   （www 规范化）
  https://example.com/old -> https://example.com/new （内容迁移）
```

---

### 3.4 内容解析器

内容解析器从下载的页面中提取有用信息。

```python
class ContentParser:
    def __init__(self):
        self.html_parser = HTMLParser()
        self.link_extractor = LinkExtractor()
        self.content_extractor = ContentExtractor()

    def parse(self, download_result):
        content_type = download_result.content_type or ''

        if 'text/html' in content_type:
            return self._parse_html(download_result)
        elif 'application/pdf' in content_type:
            return self._parse_pdf(download_result)
        elif content_type.startswith('image/'):
            return self._parse_image(download_result)
        else:
            return ParseResult(
                url=download_result.url,
                content_type='unknown',
                links=[]
            )

    def _parse_html(self, result):
        soup = BeautifulSoup(result.content, 'lxml')

        # 提取文本内容
        text = self.content_extractor.extract_text(soup)

        # 提取元数据
        title = self._extract_title(soup)
        meta_desc = self._extract_meta(soup, 'description')
        canonical = self._extract_canonical(soup)

        # 提取所有链接
        links = self.link_extractor.extract(
            soup, base_url=result.final_url
        )

        return ParseResult(
            url=result.url,
            final_url=result.final_url,
            content_type='text/html',
            title=title,
            description=meta_desc,
            text_content=text,
            canonical_url=canonical,
            links=links,
            raw_html=result.content
        )

    def _extract_title(self, soup):
        tag = soup.find('title')
        return tag.get_text(strip=True) if tag else None

    def _extract_meta(self, soup, name):
        tag = soup.find('meta', attrs={'name': name})
        return tag.get('content', '') if tag else None

    def _extract_canonical(self, soup):
        tag = soup.find('link', attrs={'rel': 'canonical'})
        return tag.get('href') if tag else None
```

#### 链接提取和规范化

```python
class LinkExtractor:
    def extract(self, soup, base_url):
        links = []
        for anchor in soup.find_all('a', href=True):
            raw_href = anchor['href']

            # 解析相对 URL
            absolute_url = urljoin(base_url, raw_href)

            # 规范化 URL
            normalized = self.normalize_url(absolute_url)

            if normalized and self._is_crawlable(normalized):
                links.append(ExtractedLink(
                    url=normalized,
                    anchor_text=anchor.get_text(strip=True),
                    rel=anchor.get('rel', []),
                    is_nofollow='nofollow' in anchor.get('rel', [])
                ))

        return links

    def normalize_url(self, url):
        """
        URL 规范化规则：
        1. 将协议和主机名转为小写
        2. 移除默认端口（HTTP 的 80，HTTPS 的 443）
        3. 移除片段（#section）
        4. 移除尾部斜杠（根路径除外）
        5. 排序查询参数
        6. 移除跟踪参数（utm_*、fbclid 等）
        7. 在安全的情况下解码百分号编码字符
        """
        parsed = urlparse(url)

        # 只抓取 HTTP/HTTPS
        if parsed.scheme not in ('http', 'https'):
            return None

        scheme = parsed.scheme.lower()
        host = parsed.hostname.lower() if parsed.hostname else None
        if not host:
            return None

        # 移除默认端口
        port = parsed.port
        if (scheme == 'http' and port == 80) or \
           (scheme == 'https' and port == 443):
            port = None

        # 移除片段
        path = parsed.path or '/'

        # 移除尾部斜杠（根路径除外）
        if path != '/' and path.endswith('/'):
            path = path.rstrip('/')

        # 排序和过滤查询参数
        query_params = parse_qs(parsed.query, keep_blank_values=True)
        tracking_params = {
            'utm_source', 'utm_medium', 'utm_campaign',
            'utm_term', 'utm_content', 'fbclid', 'gclid',
            'ref', 'source'
        }
        filtered_params = {
            k: v for k, v in query_params.items()
            if k not in tracking_params
        }
        sorted_query = urlencode(filtered_params, doseq=True)

        # 重建 URL
        netloc = host
        if port:
            netloc = f"{host}:{port}"

        return urlunparse((scheme, netloc, path, '', sorted_query, ''))

    def _is_crawlable(self, url):
        """过滤不可抓取的 URL。"""
        skip_extensions = {
            '.jpg', '.jpeg', '.png', '.gif', '.svg', '.ico',
            '.css', '.js', '.woff', '.woff2', '.ttf',
            '.mp3', '.mp4', '.avi', '.mov', '.zip', '.tar',
            '.exe', '.dmg', '.rpm', '.deb'
        }
        parsed = urlparse(url)
        path_lower = parsed.path.lower()
        return not any(path_lower.endswith(ext) for ext in skip_extensions)
```

#### 处理 JavaScript 渲染的页面

许多现代网站依赖客户端 JavaScript 渲染。标准的 HTTP 抓取只会返回一个空壳 HTML 文档。对于这些站点，需要使用无头浏览器。

```python
class HeadlessBrowserDownloader:
    """
    使用无头浏览器（Playwright/Puppeteer）处理 JS 密集型站点。
    比 HTTP 抓取慢得多且资源消耗更大。
    仅对已知的 JS 渲染域名选择性使用。
    """

    def __init__(self):
        self.browser = None
        self.js_domains = load_js_domain_list()  # 预配置列表

    def should_use_headless(self, url):
        domain = get_domain(url)
        return domain in self.js_domains

    async def download(self, url):
        if not self.browser:
            self.browser = await launch_browser(headless=True)

        page = await self.browser.new_page()
        try:
            await page.goto(url, wait_until='networkidle', timeout=30000)

            # 等待动态内容加载
            await page.wait_for_timeout(2000)

            content = await page.content()
            final_url = page.url

            return DownloadResult(
                url=url,
                final_url=final_url,
                content=content,
                status='SUCCESS'
            )
        except Exception as e:
            return DownloadResult(url=url, status='JS_RENDER_FAILED')
        finally:
            await page.close()
```

---

### 3.5 URL 去重

#### Bloom Filter

Bloom filter 是一种空间高效的概率数据结构，用于测试元素是否属于集合。它可能产生假阳性但永远不会产生假阴性。

```
Bloom Filter 工作原理：

1. 初始化一个包含 m 位的位数组，所有位设为 0
2. 使用 k 个独立的哈希函数
3. 添加元素时：
   - 用每个 k 个哈希函数对元素进行哈希
   - 将对应的位位置设为 1
4. 查询元素时：
   - 用每个 k 个哈希函数对元素进行哈希
   - 如果所有对应位都是 1 -> "可能在集合中"
   - 如果任何位是 0 -> "肯定不在集合中"


用 k=3 个哈希函数添加 "url_A"：

  h1("url_A") = 2    h2("url_A") = 5    h3("url_A") = 9

  位数组 (m=12)：
  之前：[0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]

  之后：[0, 0, 1, 0, 0, 1, 0, 0, 0, 1, 0, 0]
               ^           ^              ^
               h1          h2             h3

添加 "url_B"：
  h1("url_B") = 2    h2("url_B") = 7    h3("url_B") = 11

  之后：[0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1]
               ^           ^     ^     ^     ^
             h1(A,B)     h2(A) h2(B) h3(A) h3(B)

查询 "url_C"：
  h1("url_C") = 2    h2("url_C") = 5    h3("url_C") = 11

  检查：[0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1]
               ^           ^                 ^
               1           1                 1    -> 全部为 1！

  结果："可能在集合中"（假阳性 - url_C 从未被添加过）

查询 "url_D"：
  h1("url_D") = 0    h2("url_D") = 3    h3("url_D") = 8

  检查：[0, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0, 1]
         ^        ^              ^
         0        0              0    -> 至少有一个 0

  结果："肯定不在集合中"（正确）
```

#### 假阳性率计算

```
给定：
  n = 插入的元素数量
  m = 过滤器中的位数
  k = 哈希函数数量

假阳性概率：

  p = (1 - e^(-kn/m))^k

最优哈希函数数量：

  k_opt = (m/n) * ln(2) ≈ 0.693 * (m/n)

对于我们的网络爬虫：
  n = 1,000,000,000（10 亿个 URL）
  目标假阳性率：p = 1% = 0.01

每个元素所需的位数：
  m/n = -1.44 * log2(p) = -1.44 * log2(0.01) = -1.44 * (-6.644) = 9.57

  m = 9.57 * 1,000,000,000 = 95.7 亿位 ≈ 1.14 GB

最优哈希函数数量：
  k = 0.693 * 9.57 ≈ 7

+-------------------+----------+-----------+----------+
| 假阳性率          | 每元素   | 总大小    | 哈希函数 |
| (p)               | 位数     | (10亿)    | 数量     |
+-------------------+----------+-----------+----------+
| 10%   (0.1)       | 4.79     | 572 MB    | 3        |
| 5%    (0.05)      | 6.24     | 745 MB    | 4        |
| 1%    (0.01)      | 9.57     | 1.14 GB   | 7        |
| 0.1%  (0.001)     | 14.35    | 1.71 GB   | 10       |
| 0.01% (0.0001)    | 19.17    | 2.29 GB   | 13       |
+-------------------+----------+-----------+----------+
```

以 1.14 GB 存储 10 亿个 URL 且假阳性率为 1%，Bloom filter 比将所有 URL 存储在哈希集（约 50-100 GB）中高效得多。

#### Bloom Filter 实现

```python
import mmh3   # MurmurHash3
import math
from bitarray import bitarray

class BloomFilter:
    def __init__(self, expected_items, fp_rate=0.01):
        self.fp_rate = fp_rate
        self.size = self._optimal_size(expected_items, fp_rate)
        self.hash_count = self._optimal_hash_count(
            self.size, expected_items
        )
        self.bit_array = bitarray(self.size)
        self.bit_array.setall(0)
        self.count = 0

    def _optimal_size(self, n, p):
        """计算最优位数组大小。"""
        m = -(n * math.log(p)) / (math.log(2) ** 2)
        return int(m)

    def _optimal_hash_count(self, m, n):
        """计算最优哈希函数数量。"""
        k = (m / n) * math.log(2)
        return int(k)

    def _get_hash_values(self, item):
        """
        使用双重哈希技术生成 k 个哈希值。
        h_i(x) = h1(x) + i * h2(x)   (mod m)
        """
        h1 = mmh3.hash(item, 0) % self.size
        h2 = mmh3.hash(item, 1) % self.size
        return [
            (h1 + i * h2) % self.size
            for i in range(self.hash_count)
        ]

    def add(self, item):
        for idx in self._get_hash_values(item):
            self.bit_array[idx] = 1
        self.count += 1

    def might_contain(self, item):
        return all(
            self.bit_array[idx]
            for idx in self._get_hash_values(item)
        )
```

#### URL 规范化用于去重

在检查 Bloom filter 之前，URL 必须被规范化为其标准形式。不同的 URL 字符串可能指向相同的资源：

```
以下所有 URL 都指向同一个页面：
  http://Example.com/page
  http://example.com/page
  http://example.com/page/
  http://example.com/page?
  http://example.com/page#section
  http://example.com:80/page
  https://example.com/page?b=2&a=1
  https://example.com/page?a=1&b=2

规范化后，全部变为：
  https://example.com/page?a=1&b=2
```

---

### 3.6 内容去重

URL 去重可以捕获相同的 URL，但不同的 URL 可能提供相同或近似相同的内容（镜像站、聚合文章、不改变内容的 URL 参数）。内容去重解决这个问题。

#### SimHash 近似重复检测

SimHash 是一种局部敏感哈希技术。相似的文档会产生相似的哈希值，哈希值之间的汉明距离表示内容相似度。

```
SimHash 工作原理：

输入："the quick brown fox jumps over the lazy dog"

步骤 1：将文本分词为特征（shingle）
  特征：["the quick", "quick brown", "brown fox",
             "fox jumps", "jumps over", "over the",
             "the lazy", "lazy dog"]

步骤 2：对每个特征计算 64 位哈希值
  hash("the quick")   = 0b1010...0011  (64 位)
  hash("quick brown") = 0b0110...1101
  hash("brown fox")   = 0b1100...0010
  ... 等等。

步骤 3：对每个位位置，累加 +1（如果位=1）或 -1（如果位=0）

  位位置：         63  62  61  60  ...  1   0
  "the quick":     +1  -1  +1  -1       +1  +1
  "quick brown":   -1  +1  +1  -1       -1  +1
  "brown fox":     +1  +1  -1  -1       +1  -1
  ...（对所有特征求和）
  -------------------------------------------------
  累加和：         +3  -1  +5  -7       +1  +3

步骤 4：将累加和转换为位（正数 -> 1，负数 -> 0）
  SimHash:         1    0   1   0  ...   1   1

步骤 5：比较 SimHash 值
  两个文档是"近似重复"的，如果它们的 SimHash 值
  在 <= k 个位位置上不同（汉明距离 <= k）。

  通常对于 64 位 SimHash，k = 3。
```

#### SimHash 实现

```python
import hashlib
import struct

class SimHash:
    def __init__(self, hash_bits=64, shingle_size=3):
        self.hash_bits = hash_bits
        self.shingle_size = shingle_size

    def compute(self, text):
        tokens = text.lower().split()
        if len(tokens) < self.shingle_size:
            return self._simple_hash(text)

        # 创建 shingle
        shingles = [
            ' '.join(tokens[i:i + self.shingle_size])
            for i in range(len(tokens) - self.shingle_size + 1)
        ]

        # 初始化位投票计数器
        votes = [0] * self.hash_bits

        for shingle in shingles:
            h = self._hash_feature(shingle)
            for i in range(self.hash_bits):
                if h & (1 << i):
                    votes[i] += 1
                else:
                    votes[i] -= 1

        # 将投票转换为位
        fingerprint = 0
        for i in range(self.hash_bits):
            if votes[i] > 0:
                fingerprint |= (1 << i)

        return fingerprint

    def _hash_feature(self, feature):
        digest = hashlib.md5(feature.encode()).digest()
        return struct.unpack('<Q', digest[:8])[0]

    @staticmethod
    def hamming_distance(hash1, hash2):
        diff = hash1 ^ hash2
        return bin(diff).count('1')

    @staticmethod
    def is_near_duplicate(hash1, hash2, threshold=3):
        return SimHash.hamming_distance(hash1, hash2) <= threshold
```

#### MinHash 用于 Jaccard 相似度（替代方案）

MinHash 估算两个 shingle 集合之间的 Jaccard 相似度。

```
Jaccard 相似度：  J(A, B) = |A ∩ B| / |A ∪ B|

MinHash 近似：
  1. 创建 N 个随机哈希函数（例如 N=200）
  2. 对每个文档，计算所有 shingle 的 N 个最小哈希值
  3. 估算的 Jaccard = （匹配的最小哈希值数量）/ N

如果 Jaccard >= 0.8（80% 相似），则两个文档为近似重复。
```

---

## 4. 数据模型

### URL 元数据表

```sql
CREATE TABLE url_metadata (
    url_hash        BIGINT PRIMARY KEY,   -- 规范化 URL 的 64 位哈希
    url             TEXT NOT NULL,
    domain          VARCHAR(255) NOT NULL,
    status          ENUM('PENDING', 'IN_PROGRESS', 'COMPLETED',
                         'FAILED', 'ROBOTS_BLOCKED') DEFAULT 'PENDING',
    http_status     SMALLINT,
    last_crawled    TIMESTAMP,
    next_crawl      TIMESTAMP,
    crawl_count     INT DEFAULT 0,
    priority        FLOAT DEFAULT 0.0,
    depth           SMALLINT DEFAULT 0,
    content_hash    BIGINT,               -- SimHash 指纹
    content_size    INT,
    content_type    VARCHAR(100),
    redirect_url    TEXT,
    error_message   TEXT,
    created_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at      TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    INDEX idx_domain (domain),
    INDEX idx_status_priority (status, priority DESC),
    INDEX idx_next_crawl (next_crawl)
);
```

### 页面内容存储

```
存储策略：使用对象存储（S3 / HDFS）存放原始内容

对象键格式：
  s3://crawler-content/{year}/{month}/{day}/{url_hash}.html.gz

附带存储的元数据：
  {
    "url": "https://example.com/page",
    "url_hash": 1234567890,
    "crawl_timestamp": "2026-03-01T12:00:00Z",
    "http_status": 200,
    "content_type": "text/html",
    "content_length": 45230,
    "content_encoding": "gzip",
    "headers": { ... },
    "simhash": "0xABCDEF1234567890"
  }
```

### 链接图

```sql
-- Web 图的边列表表示
CREATE TABLE link_graph (
    source_url_hash   BIGINT NOT NULL,
    target_url_hash   BIGINT NOT NULL,
    anchor_text       TEXT,
    is_nofollow       BOOLEAN DEFAULT FALSE,
    discovered_at     TIMESTAMP DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (source_url_hash, target_url_hash),
    INDEX idx_target (target_url_hash)
);
```

对于大规模的 PageRank 计算，链接图通常以分布式格式存储：

```
+--------------------+------------------------------------------+
| 存储选项           | 用例                                     |
+--------------------+------------------------------------------+
| 邻接表             | 基于 MapReduce 的 PageRank（HDFS 文件）  |
| 图数据库           | 实时图查询（Neo4j, JanusGraph）          |
| 邻接矩阵           | 内存中的 PageRank（稀疏矩阵）            |
| 边列表（Kafka）    | 流式图更新                               |
+--------------------+------------------------------------------+
```

---

## 5. 抓取策略

### BFS vs DFS

```
BFS（广度优先搜索）- 首选：
+------+
|Seed  | -> 第 0 层
+--+---+
   |
   +-----+-----+-----+
   |     |     |     |
   v     v     v     v
  [A]   [B]   [C]   [D]  -> 第 1 层
   |     |     |
   +--+  +--+  +--+
   |  |  |  |  |  |
   v  v  v  v  v  v
  [E][F][G][H][I][J]     -> 第 2 层

优点：
  - 首先发现重要页面（高价值页面通常从知名种子链接）
  - 避免陷入深层站点层级
  - 更适合广泛的网络覆盖
  - 天然适合基于优先级的抓取

DFS（深度优先搜索）- 不推荐用于通用抓取：
+------+
|Seed  |
+--+---+
   |
   v
  [A]
   |
   v
  [E] -> 在探索兄弟节点之前先深入
   |
   v
  [K]
   |
   ...（可能在一个站点上抓取数千个页面）

问题：
  - 可能陷入深层站点层级
  - 覆盖广度差
  - 容易受蜘蛛陷阱影响
  - 对其他域名不公平
```

### 路径上升抓取

当发现一个深层 URL 时（例如来自外部链接），同时抓取其父路径：

```
发现：https://example.com/a/b/c/page.html

路径上升生成：
  https://example.com/a/b/c/
  https://example.com/a/b/
  https://example.com/a/
  https://example.com/

原理：父页面通常包含导航和指向其他重要内容的链接，
这些内容不一定从原始的深层页面直接链接。
```

### 重新抓取策略

```python
def calculate_recrawl_interval(url_metadata):
    """
    基于历史变更率的自适应重新抓取间隔。

    使用变更检测的指数移动平均值。
    """
    if url_metadata.crawl_count < 2:
        return timedelta(days=7)  # 新 URL 的默认值

    # 从历史记录计算变更率
    change_rate = url_metadata.change_rate  # 每天变更次数

    if change_rate > 1.0:
        # 每天变更多次（新闻站点）
        return timedelta(hours=1)
    elif change_rate > 0.1:
        # 大约每周变更
        return timedelta(days=3)
    elif change_rate > 0.01:
        # 大约每月变更
        return timedelta(days=14)
    else:
        # 很少变更
        return timedelta(days=30)
```

### 每域名抓取预算

```
抓取预算 = 每个域名每天的最大抓取页面数

影响因素：
  1. 域名重要性（排名、流量）
  2. 服务器容量（响应时间、错误率）
  3. 内容新鲜度（站点更新频率）
  4. 内容质量（唯一内容 vs 重复内容）

+------------------+------------------+
| 域名层级         | 每日预算         |
+------------------+------------------+
| 第1层（前 1K）   | 100,000 页面     |
| 第2层（前 10K）  | 10,000 页面      |
| 第3层（前 100K） | 1,000 页面       |
| 第4层（其他）    | 100 页面         |
+------------------+------------------+
```

---

## 6. 边缘情况处理

### 蜘蛛陷阱

蜘蛛陷阱是能生成无限数量页面的 URL 模式：

```
常见陷阱类型：

1. 无限查询参数组合：
   /page?sort=asc&page=1&filter=new&tag=...
   （参数的组合爆炸）

2. 日历陷阱：
   /calendar/2026/03/01
   /calendar/2026/03/02
   /calendar/2026/03/03
   ...（无限的未来日期）

3. 会话 ID 陷阱：
   /page?sessionid=abc123
   /page?sessionid=def456
   （相同内容，不同的会话 ID）

4. 软 404：
   /nonexistent/page -> 返回 200 OK 带有"未找到"内容
   （爬虫认为找到了有效页面）

5. 动态生成的路径：
   /a/b/c/d/e/f/g/h/i/j/k/l/...
   （无限深度）
```

**检测和缓解：**

```python
class SpiderTrapDetector:
    def __init__(self):
        self.max_depth = 16
        self.max_params = 5
        self.max_pages_per_path_pattern = 1000
        self.path_pattern_counts = defaultdict(int)

    def is_trap(self, url, depth):
        parsed = urlparse(url)

        # 检查 1：最大抓取深度
        if depth > self.max_depth:
            return True

        # 检查 2：查询参数过多
        params = parse_qs(parsed.query)
        if len(params) > self.max_params:
            return True

        # 检查 3：重复的路径段
        segments = parsed.path.strip('/').split('/')
        if len(segments) != len(set(segments)):
            return True  # 重复的段表明可能是陷阱

        # 检查 4：路径模式频率
        pattern = self._extract_path_pattern(parsed.path)
        self.path_pattern_counts[pattern] += 1
        if self.path_pattern_counts[pattern] > self.max_pages_per_path_pattern:
            return True

        # 检查 5：URL 过长
        if len(url) > 2048:
            return True

        return False

    def _extract_path_pattern(self, path):
        """
        将数字段替换为 {N} 以检测模式。
        /blog/2026/03/01/post -> /blog/{N}/{N}/{N}/post
        """
        segments = path.strip('/').split('/')
        pattern_segments = []
        for seg in segments:
            if seg.isdigit():
                pattern_segments.append('{N}')
            elif len(seg) > 32:
                pattern_segments.append('{HASH}')
            else:
                pattern_segments.append(seg)
        return '/'.join(pattern_segments)
```

### 动态内容 / JavaScript 渲染

```
JS 渲染决策矩阵：

+----------------------------------+------------------+------------------+
| 信号                             | 使用 HTTP 抓取   | 使用无头浏览器   |
+----------------------------------+------------------+------------------+
| 静态 HTML（服务端渲染）          | 是               | 否               |
| 单页应用（SPA）                  | 否               | 是               |
| <body> 内容极少                  | 否               | 是               |
| data-reactroot / ng-app 属性     | 否               | 是               |
| 已知的 JS 密集型域名             | 否               | 是               |
| <noscript> 标签含完整内容        | 是               | 否               |
+----------------------------------+------------------+------------------+

策略：
  1. 首先尝试 HTTP 抓取
  2. 如果页面正文异常小（<1KB 文本）或包含
     JS 框架标记，使用无头浏览器重试
  3. 维护域名级别的"需要无头浏览器"决策缓存
```

### 超大页面

```
保护机制：
  1. 下载正文前检查 Content-Length 头
  2. 流式下载并设置字节限制（默认 10MB）
  3. 每页超时（30 秒）
  4. 丢弃超大页面并记录以供审查

处理方式：
  - 页面 > 10MB：完全跳过
  - 页面 > 1MB：下载但减少解析工作量
  - 页面 < 1MB：完整处理
```

### 畸形 HTML

```
解析器必须具备容错能力：
  - 使用宽容的解析器（BeautifulSoup 配合 lxml 或 html5lib）
  - 遇到畸形 HTML 时绝不崩溃
  - 尽可能提取内容，跳过无法处理的部分
  - 记录解析错误用于监控
```

### 非 HTML 内容

```
+---------------+------------------+----------------------------------+
| 内容类型      | 操作             | 说明                             |
+---------------+------------------+----------------------------------+
| text/html     | 完整解析         | 提取文本 + 链接                  |
| application/  | PDF 提取         | 使用 pdfminer/PyPDF2             |
|   pdf         |                  |                                  |
| text/plain    | 按原样存储       | 无链接提取                       |
| image/*       | 存储元数据       | 提取 EXIF，从引用页面            |
|               |                  | 获取 alt 文本                    |
| application/  | 解析 JSON        | 从值中提取 URL                   |
|   json        |                  |                                  |
| text/xml      | 解析站点地图     | 从站点地图中提取 URL             |
| 其他          | 跳过或存储       | 基于抓取配置                     |
+---------------+------------------+----------------------------------+
```

---

## 7. 分布式抓取

### 架构

```html preview title="架构"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>架构</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>架构</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 740" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="11-web-crawler-2-2-title 11-web-crawler-2-2-desc">
        <title id="11-web-crawler-2-2-title">架构</title>
        <desc id="11-web-crawler-2-2-desc">架构：Architecture图，展示 Coordination Service (ZooKeeper), Crawler Node 1 (domains A-H), Crawler Node 2 (domains I-P), Crawler Node N (domains Q-Z) 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="11-web-crawler-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="11-web-crawler-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="11-web-crawler-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="11-web-crawler-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="11-web-crawler-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#11-web-crawler-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 440,116 V 128 Q 440,136 432,136 H 296 Q 288,136 288,144 V 212" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#11-web-crawler-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 482,116 V 149 Q 482,152 479,152 H 479 Q 476,152 476,155 V 212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 524,116 V 160 Q 524,168 532,168 H 664 Q 672,168 672,176 V 212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 292,280 V 296 Q 292,300 288,300 H 288 Q 284,300 284,304 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 488,280 V 308 Q 488,316 480,316 H 480 Q 472,316 472,324 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 676,280 V 328 Q 676,332 672,332 H 672 Q 668,332 668,336 V 376" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 265,444 V 456 Q 265,464 273,464 H 325 Q 333,464 333,472 V 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 457,444 V 472 Q 457,480 449,480 H 396 Q 388,480 388,488 V 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 649,444 V 488 Q 649,496 641,496 H 451 Q 443,496 443,504 V 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 311,444 V 504 Q 311,512 319,512 H 327 a 6,6 0 0,1 12,0 H 382 a 6,6 0 0,1 12,0 H 437 a 6,6 0 0,1 12,0 H 577 Q 585,512 585,520 V 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 503,444 V 520 Q 503,528 511,528 H 579 a 6,6 0 0,1 12,0 H 612 Q 620,528 620,536 V 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 695,444 V 536 Q 695,544 687,544 H 663 Q 655,544 655,552 V 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-2-2-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 440,116 V 128 Q 440,136 432,136 H 296 Q 288,136 288,144 V 212"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Coordination Service">
          <rect class="dd-mask" x="392" y="48" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="392" y="48" width="180" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="400" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="416" y="63" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="482" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Coordination Service</text>
          <text class="dd-txt-muted" x="482" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(ZooKeeper)</text>
          <text class="dd-wm-accent" x="564" y="110" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Crawler Node 1, Crawler Node 2, Crawler Node N">
          <rect class="dd-mask" x="212" y="212" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="212" y="212" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="220" y="218" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="234" y="227" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="288" y="249" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Crawler Node 1</text>
          <text class="dd-txt-muted" x="288" y="267" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(domains A-H)</text>
          <rect class="dd-mask" x="404" y="212" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="212" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="218" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="426" y="227" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="249" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Crawler Node 2</text>
          <text class="dd-txt-muted" x="480" y="267" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(domains I-P)</text>
          <rect class="dd-mask" x="596" y="212" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="596" y="212" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="604" y="218" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="618" y="227" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="672" y="249" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Crawler Node N</text>
          <text class="dd-txt-muted" x="672" y="267" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(domains Q-Z)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Local Frontier, Local Frontier, Local Frontier">
          <rect class="dd-mask" x="212" y="376" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="212" y="376" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="220" y="382" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="238" y="391" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="288" y="413" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Local Frontier</text>
          <text class="dd-txt-muted" x="288" y="431" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(per-domain queues)</text>
          <rect class="dd-mask" x="404" y="376" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="376" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="412" y="382" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="430" y="391" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="480" y="413" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Local Frontier</text>
          <text class="dd-txt-muted" x="480" y="431" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(per-domain queues)</text>
          <rect class="dd-mask" x="596" y="376" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="596" y="376" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="604" y="382" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="622" y="391" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="672" y="413" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Local Frontier</text>
          <text class="dd-txt-muted" x="672" y="431" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(per-domain queues)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Shared Bloom Filter Cluster, Content Store">
          <rect class="dd-mask" x="268" y="588" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="268" y="588" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="276" y="594" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="294" y="603" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="384" y="625" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shared Bloom Filter Cluster</text>
          <text class="dd-txt-muted" x="384" y="643" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Redis)</text>
          <rect class="dd-mask" x="540" y="588" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="540" y="588" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="548" y="594" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="566" y="603" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="616" y="625" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Content Store</text>
          <text class="dd-txt-muted" x="616" y="643" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(S3 / HDFS)</text>
        </g>
        <line class="dd-rule" x1="40" y1="688" x2="920" y2="688" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="704" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="716" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="724" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="716" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="724" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="275" y="716" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="724" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### URL 空间分区

```python
def assign_url_to_crawler(url, num_crawlers):
    """
    使用一致性哈希按域名分区 URL。
    同一域名的所有 URL 发送到同一个爬虫，
    确保礼貌性在本地执行。
    """
    domain = get_domain(url)
    domain_hash = hash(domain) % num_crawlers
    return domain_hash
```

### 一致性哈希用于爬虫分配

```
带虚拟节点的哈希环：

           Crawler 1 (v1)
               |
    Crawler 3 (v2)---+---Crawler 1 (v2)
         |                       |
         |       Hash Ring       |
         |                       |
    Crawler 2 (v2)---+---Crawler 3 (v1)
               |
           Crawler 2 (v1)

域名哈希 -> 最近的顺时针爬虫节点

优点：
  - 添加/移除爬虫只重新分配约 1/N 的域名
  - 虚拟节点确保均匀分布
  - 故障爬虫的域名自动重路由
```

### 爬虫间通信

当爬虫 A 发现属于爬虫 B 分区的 URL 时：

```
+-------------------+        URL 交换队列          +-------------------+
|   Crawler A       |  -----> (每个爬虫分区       |   Crawler B       |
|   发现属于 B      |         的 Kafka topic)      |   接收 URL        |
|   分区的 URL      |                              |   并加入本地      |
|                   |                              |   Frontier        |
+-------------------+                              +-------------------+

Kafka Topics:
  crawler-urls-partition-0   (Crawler 0 消费)
  crawler-urls-partition-1   (Crawler 1 消费)
  crawler-urls-partition-2   (Crawler 2 消费)
  ...
  crawler-urls-partition-N   (Crawler N 消费)
```

### 容错性

```
故障场景和恢复：

1. 爬虫节点崩溃：
   - ZooKeeper 检测到心跳丢失
   - 崩溃节点 Frontier 中的 URL 被重新分配
   - 其他爬虫接管受影响的域名分区

2. 网络分区：
   - 爬虫继续处理本地排队的 URL
   - 爬虫间 URL 交换在 Kafka 中缓冲
   - 连接恢复后进行协调

3. 存储故障：
   - 内容存储（S3/HDFS）有内置复制
   - Bloom filter 状态定期检查点保存
   - Frontier 状态持久化到磁盘（RocksDB）

4. DNS 故障：
   - 本地 DNS 缓存提供临时弹性
   - 回退到多个 DNS 解析器
   - DNS 失败的 URL 以退避方式重新入队
```

---

## 8. 礼貌性和伦理

### robots.txt 合规性

```
robots.txt 示例：

  User-agent: *
  Disallow: /admin/
  Disallow: /private/
  Crawl-delay: 2

  User-agent: MyCrawler
  Allow: /public/
  Disallow: /
  Crawl-delay: 5

  Sitemap: https://example.com/sitemap.xml

解释：
  - 所有爬虫：禁止访问 /admin/ 和 /private/，2 秒延迟
  - MyCrawler 特定：只允许访问 /public/，5 秒延迟
  - 提供了站点地图位置用于高效 URL 发现
```

### 速率限制策略

```python
class DomainRateLimiter:
    """
    每域名的令牌桶速率限制器。
    """

    def __init__(self, default_delay=1.0):
        self.default_delay = default_delay
        self.domain_states = {}

    def acquire(self, domain):
        """阻塞直到可以礼貌地抓取此域名。"""
        state = self.domain_states.get(domain)
        if state is None:
            state = {
                'last_request': 0,
                'delay': self.default_delay,
                'consecutive_errors': 0
            }
            self.domain_states[domain] = state

        now = time.time()
        wait_time = state['delay'] - (now - state['last_request'])

        if wait_time > 0:
            time.sleep(wait_time)

        state['last_request'] = time.time()

    def update_delay(self, domain, response_time, status_code):
        """基于服务器行为自适应调整延迟。"""
        state = self.domain_states[domain]

        if status_code == 429:  # Too Many Requests
            state['delay'] = min(state['delay'] * 2, 60)  # 退避
            state['consecutive_errors'] += 1
        elif status_code >= 500:
            state['delay'] = min(state['delay'] * 1.5, 30)
            state['consecutive_errors'] += 1
        else:
            state['consecutive_errors'] = 0
            # 如果服务器响应良好，逐渐减少延迟
            if response_time < 1.0 and state['delay'] > self.default_delay:
                state['delay'] = max(
                    state['delay'] * 0.9, self.default_delay
                )
```

### 道德抓取清单

```
+----+--------------------------------------------+
| #  | 实践                                       |
+----+--------------------------------------------+
| 1  | 始终使用描述性的 User-Agent 字符串         |
|    | 进行标识                                   |
| 2  | 在 User-Agent 中包含联系信息或             |
|    | 提供抓取信息页面                           |
| 3  | 遵守 robots.txt 指令                       |
| 4  | 遵守 Crawl-delay 头                        |
| 5  | 及时响应滥用投诉                           |
| 6  | 避免在站点高峰时段抓取                     |
|    | （如已知）                                 |
| 7  | 不要跟随 nofollow 链接来确定抓取            |
|    | 优先级（尊重发布者意图）                   |
| 8  | 识别并遵守 meta robots 标签                 |
|    | （noindex, nofollow）                      |
| 9  | 支持 If-Modified-Since 用于重新抓取         |
| 10 | 未经许可不存储或重新分发                    |
|    | 受版权保护的内容                           |
+----+--------------------------------------------+
```

### 法律考量

```
影响网络爬虫的主要法律框架：

1. 服务条款（ToS）
   - 许多站点明确禁止自动化访问
   - 违反 ToS 可能导致法律诉讼（hiQ v. LinkedIn）

2. CFAA（计算机欺诈和滥用法案）- 美国
   - "未经授权"访问计算机是联邦罪行
   - 法院对什么构成授权的解释各不相同

3. GDPR（通用数据保护条例）- 欧盟
   - 抓取的内容可能包含个人数据
   - 必须有合法的处理依据
   - 数据主体有权要求删除

4. 版权法
   - 抓取本身可能属于合理使用（用于索引目的）
   - 存储和重新分发内容可能违反版权
   - 安全港条款可能适用
```

---

## 9. 存储系统

### 存储层级

```
+-------------------+-----------------+------------------+------------------+
| 数据类型          | 存储系统        | 访问模式         | 保留期限         |
+-------------------+-----------------+------------------+------------------+
| 原始 HTML         | S3 / HDFS       | 写密集型，       | 6 个月           |
|                   |                 | 批量读取         | （压缩）         |
+-------------------+-----------------+------------------+------------------+
| 解析内容          | Elasticsearch   | 读密集型，       | 无限期           |
| （文本 + 元数据） |                 | 全文搜索         | （最新版本）     |
+-------------------+-----------------+------------------+------------------+
| URL 元数据        | Cassandra /     | 读写，           | 无限期           |
|                   | DynamoDB        | 键值查找         |                  |
+-------------------+-----------------+------------------+------------------+
| 链接图            | Neo4j /         | 图遍历，         | 无限期           |
|                   | HDFS（批处理）  | 批处理           | （快照）         |
+-------------------+-----------------+------------------+------------------+
| Bloom filter      | Redis / 内存    | 高频率           | 重启时重建       |
| （URL 已见）      |                 | 查找             |                  |
+-------------------+-----------------+------------------+------------------+
| Robots.txt 缓存   | 本地 + Redis    | 每域名           | 24 小时 TTL      |
|                   |                 | 查找             |                  |
+-------------------+-----------------+------------------+------------------+
| DNS 缓存          | 本地 + 共享     | 每域名           | 1 小时 TTL       |
|                   | (memcached)     | 查找             |                  |
+-------------------+-----------------+------------------+------------------+
```

### 原始 HTML 存储（S3/HDFS）

```
存储布局：

s3://crawler-raw/
  ├── 2026/
  │   ├── 03/
  │   │   ├── 01/
  │   │   │   ├── 00/   (小时)
  │   │   │   │   ├── abc123def456.html.gz
  │   │   │   │   ├── fed789cba012.html.gz
  │   │   │   │   └── ...
  │   │   │   ├── 01/
  │   │   │   └── ...
  │   │   ├── 02/
  │   │   └── ...
  │   └── ...
  └── ...

压缩：gzip（HTML 的典型压缩比为 5:1）
有效存储：500 TB/月 原始 -> ~100 TB/月 压缩后

生命周期策略：
  - 热层（< 7 天）：Standard S3
  - 温层（7-30 天）：S3 Infrequent Access
  - 冷层（30-180 天）：S3 Glacier
  - 180 天后删除（除非标记为存档）
```

### 解析内容存储（Elasticsearch）

```json
{
  "mappings": {
    "properties": {
      "url": { "type": "keyword" },
      "url_hash": { "type": "long" },
      "domain": { "type": "keyword" },
      "title": { "type": "text", "analyzer": "standard" },
      "description": { "type": "text", "analyzer": "standard" },
      "body_text": { "type": "text", "analyzer": "standard" },
      "language": { "type": "keyword" },
      "content_length": { "type": "integer" },
      "crawl_time": { "type": "date" },
      "simhash": { "type": "long" },
      "outlink_count": { "type": "integer" },
      "inlink_count": { "type": "integer" }
    }
  }
}
```

### URL 元数据存储（分布式 KV 存储）

```
针对抓取操作优化的 Cassandra schema：

CREATE TABLE url_metadata (
    domain        TEXT,
    url_hash      BIGINT,
    url           TEXT,
    status        TEXT,
    http_status   INT,
    priority      FLOAT,
    depth         SMALLINT,
    last_crawled  TIMESTAMP,
    next_crawl    TIMESTAMP,
    content_hash  BIGINT,
    crawl_count   INT,
    error_count   INT,
    PRIMARY KEY ((domain), url_hash)
) WITH CLUSTERING ORDER BY (url_hash ASC);

-- 按域名分区的原因：
--   1. 高效的每域名查询（抓取预算）
--   2. 用于礼貌性执行的数据共置
--   3. 在 Cassandra 节点间均匀分布
```

---

## 10. 扩展性

### 爬虫的水平扩展

```
扩展公式：

  所需爬虫数 = (目标每秒页面数 * 平均延迟) / 每节点并发数

示例：
  目标：      400 页面/秒
  平均延迟：  2 秒/页面
  并发数：    100 连接/节点

  所需：(400 * 2) / 100 = 8 个爬虫节点

加上冗余（2倍）：16 个爬虫节点

扩展触发器：
  - 队列深度超过阈值
  - 抓取速率低于目标
  - 平均延迟增加

自动扩展策略：
  - 扩容：如果 crawl_rate < 0.8 * 目标持续 5 分钟
  - 缩容：如果 crawl_rate > 1.2 * 目标持续 15 分钟
  - 最小节点数：8（处理基准负载）
  - 最大节点数：64（成本上限）
```

### DNS 缓存集群

```
架构：

  Crawler Node  --(缓存未命中)-->  本地 DNS 缓存（LRU，100K 条目）
       |
       +--(缓存未命中)-->  共享 DNS 缓存（Memcached 集群）
       |
       +--(缓存未命中)-->  递归 DNS 解析器（Unbound）
       |
       +--(缓存未命中)-->  公共 DNS（8.8.8.8, 1.1.1.1）

缓存命中率：
  本地缓存：~85% 命中率
  共享缓存：~10%（本地未命中的比例）
  DNS 解析器：~4%
  公共 DNS：~1%

实际发送到外部服务器的 DNS 查询：
  400 页面/秒 * 1% = 4 查询/秒（可忽略不计）
```

### 分布式 URL Frontier（基于 Kafka）

```
基于 Kafka 的分布式抓取 Frontier：

生产者（URL 提取器）：
  - 从解析的页面中提取 URL
  - 对域名进行哈希以确定分区
  - 生产到 crawler-urls-partition-{N}

Kafka Topics:
  crawler-urls-high-priority    （按域名哈希分区）
  crawler-urls-medium-priority  （按域名哈希分区）
  crawler-urls-low-priority     （按域名哈希分区）

消费者（爬虫节点）：
  - 每个爬虫从其分配的分区消费
  - 维护本地每域名礼貌性队列
  - 成功抓取后提交偏移量

优点：
  - 内置持久化和重放
  - 通过添加分区进行水平扩展
  - 背压处理
  - 精确一次处理（使用幂等消费者）
```

### 存储分层

```
                     热路径                      冷路径
                   （实时）                     （批处理）
                       |                           |
                       v                           v
              +--------+--------+         +--------+--------+
              | Elasticsearch   |         | HDFS / S3       |
              | （解析内容，    |         | （原始 HTML，   |
              |  URL 元数据）   |         |  链接图）       |
              +--------+--------+         +--------+--------+
                       |                           |
                       v                           v
              +--------+--------+         +--------+--------+
              | SSD 支持的      |         | HDD / 对象      |
              | 节点            |         | 存储             |
              +-----------------+         +-----------------+

数据流：
  1. 抓取的页面 -> Kafka（缓冲）
  2. Kafka -> Elasticsearch（热层，可搜索）
  3. Kafka -> S3（冷层，归档）
  4. S3 -> Spark/MapReduce（批处理：PageRank、分析）
```

---

## 11. 部署架构

### 生产环境部署

```html preview title="生产环境部署"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>生产环境部署</title>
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
      --motion-total: 1600ms;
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
      max-width: 1248px;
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
    svg { display: block; width: 100%; min-width: 1248px; }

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
  <main data-motion-root data-motion-mode="reveal" data-step-count="2" data-step-current="2" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>生产环境部署</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1248 416" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="11-web-crawler-3-3-title 11-web-crawler-3-3-desc">
        <title id="11-web-crawler-3-3-title">生产环境部署</title>
        <desc id="11-web-crawler-3-3-desc">生产环境部署：Architecture图，展示 Control Plane ZooKeeper Cluster (coord) + Monitoring (Prometheus + Grafana), Crawler Cluster (8-16 nodes) -&gt; Kafka Cluster (URL frontier) -&gt; Redis Cluster (Bloom filter + DNS cache), Crawler Clust</desc>
        <defs>
          <pattern id="11-web-crawler-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="11-web-crawler-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="11-web-crawler-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="11-web-crawler-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="11-web-crawler-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#11-web-crawler-3-3-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="492" y="236" width="264" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="504" y="240" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="552" y="249" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">REGION: US-EAST</text>
        <rect class="dd-zone" x="912" y="56" width="264" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="924" y="60" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="972" y="69" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">REGION: EU-WEST</text>
        <rect class="dd-zone" x="628" y="56" width="264" height="112" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="640" y="60" width="124" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="702" y="69" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">REGION: AP-SOUTHEAST</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Control Plane, Crawler Cluster (8-16 nodes) -&gt; Kafka Cluster (URL front">
          <rect class="dd-mask" x="88" y="76" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="88" y="76" width="224" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="96" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="112" y="91" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="200" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Control Plane</text>
          <text class="dd-txt-muted" x="200" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ZooKeeper Cluster (coord) +</text>
          <text class="dd-txt-muted" x="200" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Monitoring (Prometheus + Grafana)</text>
          <text class="dd-wm-accent" x="304" y="154" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="928" y="84" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="928" y="84" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="936" y="90" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="954" y="99" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="1044" y="122" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Crawler Cluster (8-16 nodes)</text>
          <text class="dd-txt-ink" x="1044" y="137" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">-&gt; Kafka Cluster (URL front…</text>
          <rect class="dd-mask" x="644" y="84" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="644" y="84" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="652" y="90" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="670" y="99" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="760" y="122" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Crawler Cluster (8-16 nodes)</text>
          <text class="dd-txt-ink" x="760" y="137" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">-&gt; Kafka Cluster (URL front…</text>
          <rect class="dd-mask" x="364" y="76" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="76" width="228" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="390" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="478" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Global Storage</text>
          <text class="dd-txt-muted" x="478" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- S3 / HDFS (raw HTML content) · -</text>
          <text class="dd-txt-muted" x="478" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Elasticsearch (parsed content)…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Crawler Cluster (8-16 nodes) -&gt; Kafka Cluster (URL front…">
          <rect class="dd-mask" x="508" y="264" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="508" y="264" width="232" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="516" y="270" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="534" y="279" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="624" y="302" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Crawler Cluster (8-16 nodes)</text>
          <text class="dd-txt-ink" x="624" y="317" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">-&gt; Kafka Cluster (URL front…</text>
        </g>
        <line class="dd-rule" x1="40" y1="364" x2="1208" y2="364" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="380" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="392" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="160" y="392" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="400" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>2</span> of 2</span>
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

### 多区域抓取优势

```
+------------------------+---------------------------------------------+
| 优势                   | 描述                                        |
+------------------------+---------------------------------------------+
| 更低延迟               | 从最近的区域抓取地理位置接近的站点          |
+------------------------+---------------------------------------------+
| 更好的覆盖             | 某些站点会屏蔽外国 IP 或按区域              |
|                        | 提供不同内容                                |
+------------------------+---------------------------------------------+
| 法律合规               | 遵守数据驻留要求                            |
|                        | （GDPR 要求欧盟数据留在欧盟）              |
+------------------------+---------------------------------------------+
| 故障隔离               | 区域性故障不会停止全局抓取                  |
+------------------------+---------------------------------------------+
| 带宽分布               | 将网络负载分散到各区域                      |
+------------------------+---------------------------------------------+
```

### 区域分配策略

```python
def assign_domain_to_region(domain):
    """
    将域名分配到最佳抓取区域。
    """
    tld = get_tld(domain)

    # 基于 TLD 的分配
    region_map = {
        '.us': 'us-east',    '.com': 'us-east',
        '.uk': 'eu-west',    '.de': 'eu-west',
        '.fr': 'eu-west',    '.eu': 'eu-west',
        '.cn': 'ap-southeast', '.jp': 'ap-southeast',
        '.kr': 'ap-southeast', '.au': 'ap-southeast',
    }

    if tld in region_map:
        return region_map[tld]

    # 基于 GeoIP 的回退
    ip = dns_resolve(domain)
    geo = geoip_lookup(ip)
    return closest_region(geo.latitude, geo.longitude)
```

---

## 12. 监控

### 关键指标仪表板

```
+--------------------------------------------------------------+
|                 网络爬虫监控仪表板                            |
+--------------------------------------------------------------+
|                                                              |
|  抓取速率               错误率                队列深度       |
|  +-----------+           +-----------+        +-----------+  |
|  |    /\     |           |           |        |      /\   |  |
|  |   /  \  / |           |  ___      |        |     /  \  |  |
|  |  /    \/  |           | /   \     |        |    /    \ |  |
|  | /         |           |/     \__  |        |   /      \|  |
|  |/          |           |          \|        |  /        |  |
|  +-----------+           +-----------+        +-----------+  |
|  目标：400/s             目标：<1%            告警：>1M      |
|  当前：387/s             当前：0.3%           当前：450K     |
|                                                              |
|  存储使用量              DNS 缓存命中          去重率        |
|  +-----------+           +-----------+        +-----------+  |
|  |       __/ |           |_________  |        |    ____   |  |
|  |     _/    |           |          ||        |   /    \  |  |
|  |   _/      |           |          ||        |  /      \ |  |
|  |  /        |           |          ||        | /        \|  |
|  |_/         |           |          ||        |/          |  |
|  +-----------+           +-----------+        +-----------+  |
|  已用 450 TB             命中：95.2%          URL：32%       |
|  容量：2 PB              未命中：4.8%         内容：8%       |
+--------------------------------------------------------------+
```

### 需要跟踪的指标

```
+---------------------------+------------------+------------------+
| 指标                      | 收集方式         | 告警阈值         |
+---------------------------+------------------+------------------+
| 抓取速率（页面/秒）      | 计数器           | < 300 页面/秒    |
| 抓取延迟（p50/p99）      | 直方图           | p99 > 10s        |
| HTTP 错误率               | 按状态码计数     | 5xx > 5%         |
| DNS 解析时间              | 直方图           | p99 > 500ms      |
| Robots.txt 拦截率         | 计数器           | > 20%（异常）    |
| 内容重复率                | 计数器           | > 50%（异常）    |
| URL 重复率                | 计数器           | > 80%（正常）    |
| 队列深度（Frontier）      | 仪表盘           | > 1000 万 URL    |
| 存储写入吞吐量            | 计数器           | < 100 MB/秒      |
| Bloom filter 假阳性率     | 采样计数器       | > 2%             |
| 爬虫节点 CPU              | 仪表盘           | > 80%            |
| 爬虫节点内存              | 仪表盘           | > 85%            |
| 网络带宽                  | 计数器           | > 80% 容量       |
| 蜘蛛陷阱检测              | 计数器           | > 100/小时       |
+---------------------------+------------------+------------------+
```

### 告警规则

```yaml
# Prometheus 告警规则（伪配置）

groups:
  - name: crawler_alerts
    rules:
      - alert: CrawlRateLow
        expr: rate(pages_crawled_total[5m]) < 300
        for: 10m
        labels:
          severity: warning
        annotations:
          summary: '抓取速率低于阈值'

      - alert: HighErrorRate
        expr: >
          rate(crawl_errors_total[5m])
          / rate(crawl_attempts_total[5m]) > 0.05
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: '抓取错误率超过 5%'

      - alert: FrontierQueueOverflow
        expr: frontier_queue_depth > 10000000
        for: 30m
        labels:
          severity: warning
        annotations:
          summary: 'URL Frontier 队列深度超过 1000 万'

      - alert: StorageNearCapacity
        expr: storage_used_bytes / storage_capacity_bytes > 0.9
        for: 1h
        labels:
          severity: critical
        annotations:
          summary: '存储容量达到 90%'

      - alert: BloomFilterHighFPRate
        expr: bloom_filter_false_positive_rate > 0.02
        for: 1h
        labels:
          severity: warning
        annotations:
          summary: 'Bloom filter 假阳性率超过 2%'
```

### 健康检查端点

```python
class CrawlerHealthCheck:
    def check(self):
        checks = {
            'frontier_accessible': self._check_frontier(),
            'storage_writable': self._check_storage(),
            'dns_resolving': self._check_dns(),
            'bloom_filter_loaded': self._check_bloom(),
            'kafka_connected': self._check_kafka(),
        }

        all_healthy = all(checks.values())
        return {
            'status': 'healthy' if all_healthy else 'degraded',
            'checks': checks,
            'metrics': {
                'pages_per_second': self.metrics.crawl_rate(),
                'queue_depth': self.frontier.total_size(),
                'error_rate': self.metrics.error_rate(),
                'uptime_seconds': self.metrics.uptime(),
            }
        }
```

---

## 13. 常见面试追问

### 如何抓取深层网络？

```
"深层网络"是指通过标准链接跟踪无法发现的内容：

1. 基于表单的内容：
   - 识别页面上的搜索表单
   - 从术语词典生成查询
   - 程序化提交表单并抓取结果

2. AJAX 加载的内容：
   - 使用无头浏览器触发动态加载
   - 拦截页面发出的 API 调用
   - 直接调用发现的 API

3. 需要登录的内容：
   - 公共爬虫通常不抓取
   - 对于内部爬虫：使用已认证的会话
   - 遵守 robots.txt 和服务条款

4. 数据库驱动的内容：
   - 从站点地图发现 URL 模式
   - 枚举已知的 ID 模式（/product/1, /product/2, ...）
   - 使用站点搜索功能发现内容

策略：
  表层网络抓取提供到深层网络入口点的链接。
  专门的"深层网络"爬虫专注于这些入口点，
  并使用特定领域的策略来发现隐藏内容。
```

### 如何处理 JavaScript 密集型站点？

```
分层渲染方案：

第 1 层：静态 HTML（90% 的页面）
  - 标准 HTTP 抓取
  - 快速且资源高效
  - 处理服务端渲染内容

第 2 层：延迟渲染（8% 的页面）
  - 先下载 HTML
  - 排队等待无头浏览器渲染
  - 更低优先级，更高资源成本

第 3 层：完整浏览器渲染（2% 的页面）
  - 实时无头浏览器（Playwright/Puppeteer）
  - 用于关键的 JS 密集型站点
  - 最昂贵，有限的吞吐量

实现：
  1. 首先使用 HTTP 客户端抓取
  2. 分析响应：检查 JS 框架标记、
     空 <body>、最少的文本内容
  3. 如果检测到 JS 密集型，路由到无头浏览器池
  4. 无头浏览器池：每个节点 10-20 个浏览器实例
  5. 缓存域名级别的渲染决策

每页成本比较：
  HTTP 抓取：      ~0.001 CPU 秒
  无头浏览器：     ~2-5 CPU 秒（贵 2000-5000 倍）
```

### 如何检测和避免爬虫陷阱？

```
检测策略：

1. URL 模式分析：
   - 跟踪每个域名的 URL 模式
   - 当某个模式生成 > N 个 URL 时发出警报
   - 示例：/calendar/YYYY/MM/DD 生成无限日期

2. 内容相似度：
   - 对同一域名内的页面进行 SimHash
   - 如果某个路径下 > 80% 的页面是近似重复的，
     很可能是陷阱

3. 深度限制：
   - 硬限制：永远不抓取超过深度 16 的页面
   - 软限制：对超过深度 8 的页面降低优先级

4. 页面与外链比率：
   - 正常页面：10-100 个外链
   - 陷阱页面：1000+ 个外链（自动生成的导航）

5. 循环检测：
   - 跟踪 URL 参数模式
   - 检测相同参数以不同顺序出现的情况

6. 响应分析：
   - 检测"软 404"（200 OK 带有"页面未找到"内容）
   - 检测重定向回自身的页面

避免方式：
  - 将已确认的陷阱模式加入每域名的黑名单
  - 对深层页面指数级降低优先级
  - 设置每域名页面预算
  - 对标记的域名进行人工审查
```

### 如何优先抓取重要页面？

```
多信号优先级评分：

信号 1：基于链接的重要性（PageRank）
  - 从链接图离线计算
  - 更高的 PageRank = 更重要的页面
  - 权重：30%

信号 2：域名权威度
  - 基于域名排名（Alexa、Majestic 等）
  - 权威域名上的所有页面获得加成
  - 权重：25%

信号 3：内容新鲜度需求
  - 新闻站点：每小时重新抓取
  - 博客：每天重新抓取
  - 静态页面：每月重新抓取
  - 权重：20%

信号 4：抓取深度
  - 较浅的页面（距种子跳数较少）更重要
  - 与深度成反比关系
  - 权重：15%

信号 5：用户参与度信号（如果可用）
  - 搜索结果的点击率
  - 页面停留时间
  - 社交分享
  - 权重：10%

综合得分：
  priority = 0.30 * pagerank_score
           + 0.25 * domain_authority_score
           + 0.20 * freshness_urgency_score
           + 0.15 * depth_score
           + 0.10 * engagement_score
```

### 如何实现增量抓取？

```
增量抓取避免重新下载未改变的页面。

技术 1：HTTP 条件请求
  请求：GET /page HTTP/1.1
            If-Modified-Since: Thu, 01 Jan 2026 00:00:00 GMT
            If-None-Match: "etag-abc123"

  响应：304 Not Modified（无正文，节省带宽）
   或：200 OK（新内容）

  存储每个响应的 ETag 和 Last-Modified。

技术 2：内容指纹
  - 计算上次抓取的 SimHash
  - 计算本次抓取的 SimHash
  - 如果汉明距离 = 0，页面未变更
  - 仅在内容实际变更时更新存储

技术 3：变更检测频率
  - 跟踪每个 URL 的变更历史
  - 拟合模型预测下次变更
  - 在预期变更前调度重新抓取

技术 4：站点地图变更跟踪
  - 许多站点在站点地图中发布 <lastmod>
  - 将 <lastmod> 与我们的最后抓取时间比较
  - 仅在 <lastmod> 更新时重新抓取

带宽节省：
  无增量抓取：500 TB/月（所有页面重新下载）
  有增量抓取：~100 TB/月（仅变更页面）
  节省：~80%
```

### 如何从抓取数据构建搜索索引？

```html preview title="如何从抓取数据构建搜索索引？"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>如何从抓取数据构建搜索索引？</title>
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
      max-width: 1384px;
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
    svg { display: block; width: 100%; min-width: 1384px; }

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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>如何从抓取数据构建搜索索引？</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1384 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="11-web-crawler-4-4-title 11-web-crawler-4-4-desc">
        <title id="11-web-crawler-4-4-title">如何从抓取数据构建搜索索引？</title>
        <desc id="11-web-crawler-4-4-desc">如何从抓取数据构建搜索索引？：Architecture图，展示 Raw HTML (S3 / HDFS), Text Extract + Clean, Language Detection, Tokenize + Normalize 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="11-web-crawler-4-4-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="11-web-crawler-4-4-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="11-web-crawler-4-4-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="11-web-crawler-4-4-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="11-web-crawler-4-4-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#11-web-crawler-4-4-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 200,146 H 220 V 150 H 292" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#11-web-crawler-4-4-arrow-accent)"/>
        <path class="dd-line-muted" d="M 472,139 H 484 Q 492,139 492,131 V 100 Q 492,92 500,92 H 572" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 472,161 H 500 Q 508,161 508,169 V 190 Q 508,198 516,198 H 564" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 744,187 H 756 Q 764,187 764,179 V 106 Q 764,98 772,98 H 836" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 744,209 H 780 V 204 H 848" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 1000,192 H 1024 Q 1032,192 1032,184 V 150 Q 1032,142 1040,142 H 1104" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#11-web-crawler-4-4-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 200,146 H 220 V 150 H 292"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Raw HTML">
          <rect class="dd-mask" x="48" y="112" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="48" y="112" width="152" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="56" y="118" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="74" y="127" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="124" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Raw HTML</text>
          <text class="dd-txt-muted" x="124" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(S3 / HDFS)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Text Extract + Clean">
          <rect class="dd-mask" x="292" y="112" width="180" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="292" y="112" width="180" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="300" y="118" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="316" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="382" y="161" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Text Extract + Clean</text>
          <text class="dd-wm-accent" x="464" y="182" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Language Detection, Tokenize + Normalize">
          <rect class="dd-mask" x="572" y="60" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="572" y="60" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="580" y="66" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="594" y="75" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="656" y="103" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Language Detection</text>
          <rect class="dd-mask" x="564" y="160" width="180" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="564" y="160" width="180" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="572" y="166" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="586" y="175" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="654" y="209" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tokenize + Normalize</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Stop Word Removal + Stemming, Inverted Index">
          <rect class="dd-mask" x="836" y="64" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="836" y="64" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="844" y="70" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="858" y="79" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="924" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stop Word Removal +</text>
          <text class="dd-txt-ink" x="924" y="117" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stemming</text>
          <rect class="dd-mask" x="848" y="168" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="848" y="168" width="152" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="856" y="174" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="874" y="183" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="924" y="211" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Inverted Index</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Posting Lists">
          <rect class="dd-mask" x="1104" y="112" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1104" y="112" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1112" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1126" y="127" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1216" y="149" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Posting Lists</text>
          <text class="dd-txt-muted" x="1216" y="167" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">term -&gt; [(doc_id, tf, positions)]</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="1344" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="340" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="150" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

## 总结

### 架构决策记录

```
+-------------------------+--------------------+-----------------------------+
| 组件                    | 技术选择           | 理由                        |
+-------------------------+--------------------+-----------------------------+
| URL Frontier            | Kafka + RocksDB    | 持久化、分布式、            |
|                         |                    | 可水平扩展                  |
+-------------------------+--------------------+-----------------------------+
| URL 去重                | Bloom Filter       | 空间高效（10 亿 URL         |
|                         | （Redis 支持）     | 1% 假阳性率仅 1.14 GB）    |
+-------------------------+--------------------+-----------------------------+
| 内容去重                | SimHash（64 位）   | 快速近似重复检测            |
+-------------------------+--------------------+-----------------------------+
| 原始内容存储            | S3 带生命周期策略  | 廉价、持久、分层            |
+-------------------------+--------------------+-----------------------------+
| URL 元数据              | Cassandra          | 高写入吞吐量，              |
|                         |                    | 按域名分区                  |
+-------------------------+--------------------+-----------------------------+
| 搜索索引                | Elasticsearch      | 全文搜索、实时              |
+-------------------------+--------------------+-----------------------------+
| 链接图                  | HDFS（批处理）+    | PageRank 计算 +             |
|                         | Neo4j（查询）      | 实时遍历                    |
+-------------------------+--------------------+-----------------------------+
| DNS 缓存                | 本地 LRU +         | 多层缓存实现                |
|                         | Memcached          | 低延迟查询                  |
+-------------------------+--------------------+-----------------------------+
| 协调                    | ZooKeeper          | 领导者选举、配置、          |
|                         |                    | 健康监控                    |
+-------------------------+--------------------+-----------------------------+
| 监控                    | Prometheus +       | 指标、告警、                |
|                         | Grafana            | 仪表板                      |
+-------------------------+--------------------+-----------------------------+
```

### 关键权衡

```
1. 广度 vs 深度
   广泛抓取覆盖更多域名；深度抓取捕获每个域名更多页面。
   通过特定域名的抓取预算来平衡。

2. 新鲜度 vs 覆盖
   重新抓取现有页面与发现新页面竞争。
   分配约 70% 预算给新 URL，约 30% 给重新抓取。

3. 礼貌性 vs 速度
   激进的抓取能更快获得结果，但有被封禁的风险。
   始终倾向于保持礼貌。

4. 存储 vs 计算
   存储原始 HTML 用于重新处理，还是只存储解析内容？
   原始 HTML 允许后续使用改进的解析器重新处理。

5. 准确性 vs 空间（Bloom Filter）
   更低的假阳性率需要更多内存。
   10 亿 URL 以 1.14 GB 达到 1% 假阳性率是合理的权衡。

6. HTTP 抓取 vs 无头浏览器
   HTTP 比无头渲染便宜 2000-5000 倍。
   仅对已确认的 JS 密集型站点使用无头浏览器。
```
