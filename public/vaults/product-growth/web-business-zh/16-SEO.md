# SEO

## 这是什么？

SEO（搜索引擎优化）是让你的网站能被搜索引擎（Google、百度、Bing）找到并获得好排名。当有人搜"最好的项目管理工具"，SEO 决定了你的网站出现在第 1 页还是第 50 页。它涵盖技术因素（Google 能爬到你的网站吗？）、内容因素（你的页面回答了搜索意图吗？）和权威因素（其他网站链接到你吗？）。作为开发者，你负责技术 SEO——代码层面决定网站搜索可见性的那些决策。

## 为什么要懂？

自然搜索流量是免费的，通常是网站最大的流量来源。一个优化好的网站可以在不花广告费的情况下带来数百万访问。但一个技术错误——屏蔽了 Google 的爬虫、缺少 meta 标签、页面加载太慢——可以让网站排名一夜之间暴跌。开发者犯这些错是因为不懂 SEO 基础。你不需要成为 SEO 专家，但你需要知道足够多，不至于不小心搞砸。

## 业务流程

### 搜索引擎的工作原理

1. **抓取**：Googlebot 访问你的网站，沿着链接发现页面
2. **索引**：Google 读取页面内容，存入它的索引（一个巨大的数据库）
3. **排名**：用户搜索时，Google 从索引中找到相关页面，按质量/相关性排序
4. **展示**：排序后的结果显示在搜索结果页（SERP）上

### 技术 SEO（开发者的职责）

**可爬取性——Google 能找到你的页面吗？**

- 你的网站必须对搜索引擎爬虫可访问
- `robots.txt` 告诉爬虫哪些部分可以爬、哪些跳过
- XML 站点地图列出所有你想被索引的页面（通过 Google Search Console 提交）
- 内链确保所有重要页面都能从其他页面到达
- JavaScript 渲染的内容必须可被爬取（SSR/SSG 优于纯客户端渲染）

**可索引性——Google 能理解你的页面吗？**

- 每个页面需要唯一的、描述性的 `<title>` 标签（50-60 个字符）
- 每个页面需要 `<meta name="description">`（150-160 个字符）
- 使用正确的标题层级（每页一个 `<h1>`，然后 `<h2>`、`<h3>`）
- 规范 URL（`<link rel="canonical">`）防止重复内容问题
- `noindex` meta 标签告诉 Google 不要索引某个页面（用于管理页面、感谢页面）

**性能——你的网站快吗？**

- **Core Web Vitals**：Google 的性能指标，影响排名
  - **LCP**（最大内容绘制）：主要内容在 2.5 秒内加载
  - **INP**（交互到下一次绘制）：页面在 200 毫秒内响应交互
  - **CLS**（累积布局偏移）：布局不要跳来跳去（分数 < 0.1）
- 快的网站排名更好。优化图片、减少 JavaScript、使用 CDN

**移动优先**

- Google 优先索引你网站的移动版本
- 响应式设计是必须的——不是单独的移动站
- 触摸目标要足够大，文字不用缩放就能阅读

### 结构化数据（Schema 标记）

机器可读的元数据，帮助 Google 理解你的内容：

```html
<script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": "跑步鞋",
    "image": "https://example.com/shoes.jpg",
    "description": "轻量跑步鞋",
    "offers": {
      "@type": "Offer",
      "price": "89.99",
      "priceCurrency": "CNY"
    }
  }
</script>
```

这能在 Google 中启用富文本结果——星级评分、价格信息、FAQ 折叠、食谱卡片等。

## 常见术语

| 术语                | 解释                                                               |
| ------------------- | ------------------------------------------------------------------ |
| **SERP**            | 搜索引擎结果页——你 Google 某个东西看到的页面                       |
| **自然流量**        | 通过搜索找到你的访客（不是广告）                                   |
| **关键词**          | 你想排名的搜索词（"项目管理工具"）                                 |
| **外链**            | 从其他网站链接到你的网站。质量外链越多 = 权威越高                  |
| **域名权威**        | 估算一个域名排名可能性的分数（不是 Google 的官方指标，但广泛使用） |
| **抓取预算**        | Google 在给定时间内会爬取你网站的页面数量。对大网站很重要          |
| **索引**            | Google 的网页数据库。"被索引" = 出现在 Google 的数据库中           |
| **规范 URL**        | 当存在重复版本时，某个页面的"官方"版本                             |
| **301 重定向**      | 从旧 URL 永久重定向到新 URL。传递 SEO 价值                         |
| **404 页面**        | 页面未找到。太多 404 = 差的用户体验 = 排名惩罚                     |
| **富文本结果**      | 带额外视觉信息的增强搜索结果（星级、价格、图片），由结构化数据驱动 |
| **Core Web Vitals** | Google 的页面体验指标（LCP、INP、CLS）                             |
| **站点地图**        | 列出网站所有 URL 的 XML 文件，提交给搜索引擎                       |
| **robots.txt**      | 告诉爬虫哪些 URL 可以爬、哪些跳过的文件                            |
| **分面导航（Faceted Nav）** | 多选分类筛选器（颜色、尺码、价格、排序），极易衍生出数百万个排列组合 URL |
| **软 404（Soft 404）** | 页面内容为空或显示"未找到"，但 HTTP 状态码却返回 `200 OK`，污染搜索索引 |
| **hreflang**        | 告知搜索引擎某个 URL 针对哪种语言或国家/地区用户的 HTML 标签或响应头 |
| **x-default**       | `hreflang` 的兜底回退值，指向语言选择页或默认的全球通用版本        |
| **noindex**         | Meta robots 指令（`<meta name="robots" content="noindex">`），指示爬虫不要将该页编入索引 |

## 常见模式

### 模式一：服务端渲染（SSR）/ 静态站生成（SSG）

HTML 在服务端生成，搜索引擎收到完整内容。

**适用场景：** 内容密集的网站、电商、博客。Next.js、Nuxt.js、Astro。

**取舍：** 对爬虫更友好（不需要执行 JavaScript）。比纯 SPA 稍微复杂。

### 模式二：客户端渲染 + 预渲染

SPA 使用预渲染服务（Prerender.io）给爬虫提供 HTML 快照。

**适用场景：** 无法切换到 SSR 但需要 SEO 的 SPA。

**取舍：** 多一个要维护的服务。爬虫看到的内容可能是过时的。

### 模式三：无头 CMS + 静态生成器

内容在 CMS 中管理，构建时静态生成页面。

**适用场景：** 博客、文档站点、营销网站。

**取舍：** 性能最好（静态 HTML 在 CDN 上）。但内容更新需要重新构建。

## 踩坑提醒

- **SPA 对 SEO 天生不友好**：一个纯客户端渲染的 React SPA 给 Google 看的是空的 `<div>`。用 SSR/SSG 或确保内容是服务端渲染的。
- **改 URL 不做重定向**：把 `/blog/my-post` 移到 `/articles/my-post` 不做 301 重定向会丢掉该 URL 积累的所有 SEO 价值。始终做重定向。
- **在 robots.txt 里屏蔽 JavaScript**：如果你屏蔽了 CSS/JS 文件，Google 无法正确渲染你的页面，可能不会正确索引。
- **重复内容**：同一内容在多个 URL（http vs https、www vs 非 www、带斜杠 vs 不带）会分散排名信号。设置规范 URL。
- **页面加载慢**：5 秒的页面加载不只是差的用户体验——直接影响排名。优化 Core Web Vitals。
- **图片缺少 alt 文本**：Google 看不到图片。alt 文本为搜索引擎和屏幕阅读器描述图片。始终包含。
- **多语言内容**：多语言网站要用 `hreflang` 标签告诉 Google 给哪些用户显示哪个语言版本。
- **软 404**：页面内容显示"未找到"但返回 200 状态码。Google 会困惑。返回正确的 404 状态码。

## 行业实战经验与非显而易见的最佳实践

### 1. 分面导航（Faceted Navigation）的抓取预算黑洞

在电商、房产或招聘网站中，**分面导航**（侧边栏按颜色、品牌、尺码、价格区间、评分、排序方式的多选筛选器）是吞噬自然搜索流量的头号隐形杀手。

假设一个商品分类页（`/shoes`）有 15 个筛选项复选框和 4 种排序方式。如果每次点击筛选都生成一个可被爬虫顺着 `<a href="/shoes?color=black&size=10&sort=price_asc">` 抓取的链接：
- 仅仅 15 个二元筛选项就会产生 $2^{15} = 32,768$ 种 URL 组合——如果查询参数的顺序不固定（`?a=1&b=2` 与 `?b=2&a=1`），每个分类下的 URL 排列组合会直接突破**数百万个**。
- Googlebot 会把给你网站分配的 99% **抓取预算（Crawl Budget）** 浪费在爬取毫无搜索价值的空筛选组合（如 `/shoes?color=purple&size=14&brand=acme`）上，导致真正高毛利的新上架商品页几周都无法被发现和收录。

```html preview title="分面导航（Faceted Navigation）的抓取预算黑洞"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>分面导航（Faceted Navigation）的抓取预算黑洞</title>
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
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>分面导航（Faceted Navigation）的抓取预算黑洞</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 628" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="16-seo-0-0-title 16-seo-0-0-desc">
        <title id="16-seo-0-0-title">分面导航（Faceted Navigation）的抓取预算黑洞</title>
        <desc id="16-seo-0-0-desc">1. 分面导航（Faceted Navigation）的抓取预算黑洞：Architecture图，展示 商品分类页：/shoes, 筛选深度与真实搜索需求, 可索引的干净路径 SSR + 自引用 Canonical + 加入 Sitemap, 抓取预算黑洞 （数百万种参数排列组合） 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="16-seo-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="16-seo-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="16-seo-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="16-seo-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="16-seo-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#16-seo-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 480,104 V 124 H 484 V 168" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#16-seo-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 454,232 V 244 Q 454,252 446,252 H 376 Q 368,252 368,260 V 312" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-seo-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 506,232 V 260 Q 506,268 514,268 H 602 Q 610,268 610,276 V 320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-seo-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 614,380 V 400 Q 614,408 606,408 H 484 Q 476,408 476,416 V 452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-seo-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 480,104 V 124 H 484 V 168"/>
        <rect class="dd-mask" x="337" y="259" width="148" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="411" y="270" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">高搜索量单一维度 （如…</text>
        <rect class="dd-mask" x="492" y="247" width="156" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="570" y="258" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">2 个以上筛选、价格滑块…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 商品分类页：/shoes">
          <rect class="dd-mask" x="404" y="48" width="152" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="404" y="48" width="152" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">商品分类页：/shoes</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 筛选深度与真实搜索需求">
          <rect class="dd-mask" x="396" y="168" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="396" y="168" width="168" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="404" y="174" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="424" y="183" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="211" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">筛选深度与真实搜索需求</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 可索引的干净路径, 抓取预算黑洞">
          <rect class="dd-mask" x="256" y="312" width="224" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="256" y="312" width="224" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="368" y="338" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">可索引的干净路径</text>
          <text class="dd-txt-muted" x="368" y="356" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">SSR + 自引用 Canonical + 加入</text>
          <text class="dd-txt-muted" x="368" y="371" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Sitemap</text>
          <rect class="dd-mask" x="520" y="320" width="180" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="520" y="320" width="180" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="610" y="345" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">抓取预算黑洞</text>
          <text class="dd-txt-muted" x="610" y="363" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">（数百万种参数排列组合）</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 1. Canonical 指向基础页 &#x27;/shoes&#x27;">
          <rect class="dd-mask" x="368" y="452" width="224" height="92" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="452" width="224" height="92" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="478" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">1. Canonical 指向基础页</text>
          <text class="dd-txt-ink" x="480" y="493" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">&#x27;/shoes&#x27;</text>
          <text class="dd-txt-muted" x="480" y="511" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">2. Meta robots 设为</text>
          <text class="dd-txt-muted" x="480" y="526" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">&#x27;noindex, follow&#x27; · 3. 用 J…</text>
        </g>
        <line class="dd-rule" x1="40" y1="576" x2="920" y2="576" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="592" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="604" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="612" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="604" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="612" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="604" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="612" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

**生产级防御策略**：
1. **将高搜索意图的单维筛选提升为干净路径**：仅对确实有用户搜索量的单层品类词开放索引（如 `/shoes/running` 或 `/shoes/nike`）。
2. **严格拦截多维组合筛选与排序参数**：一旦激活了 2 个及以上筛选项、价格区间或 `sort=` 参数：
   - 将 `<link rel="canonical" href="https://example.com/shoes">` 指回干净的父级分类页。
   - 添加 `<meta name="robots" content="noindex, follow">`，或者直接在 `robots.txt` 中封禁无 SEO 价值的查询参数（`*?sort=*`、`*?price_min=*`），从源头阻止爬虫发请求。
   - 在前端 URL 构造函数中强制按字母序排列 Query 参数，杜绝 `?b=2&a=1` 与 `?a=1&b=2` 并存。
   - 将纯粹交互性质的筛选控件（如排序下拉框、多选框）渲染为 `<button>` 并通过 `history.pushState` 更新地址栏，而不是渲染成爬虫会盲目跟进的 `<a href>` 标签。

### 2. SPA 中的软 404（Soft-404）与流式 SSR 状态码陷阱

当某个 URL 实际不存在（商品已下架、职位已过期、路径拼写错误），页面渲染了友好的*"抱歉，未找到该商品"*提示，**但服务器却返回了 HTTP `200 OK` 状态码**时，就发生了**软 404（Soft 404）**。

为什么现代前端技术栈频繁出现这个问题？
1. **纯客户端 SPA 的 `index.html` 兜底重写**：S3/CloudFront 或 Nginx 通常配置了将所有未知路径（`/* -> /index.html`）以 `200` 状态码返回，交给前端 React Router 渲染 404 组件。当 Googlebot 请求 `/products/deleted-item-999` 时，它收到了 `HTTP 200 OK`，执行 JS 后发现页面只有薄薄一行"未找到"，就会在 Google Search Console 中报出大量 Soft-404 警告，并持续浪费抓取预算反复重爬死链。
2. **React 18/19 流式 SSR（`renderToPipeableStream`）的时序陷阱**：在流式 SSR 中，服务器会**立即**向客户端刷出 HTTP 响应头（`HTTP 200 OK`）和首屏 `<head>` 外壳，同时让 `<Suspense>` 边界异步等待数据库查询。如果某个嵌套的异步服务端组件稍后发现数据库中没有该商品并抛出 `notFound()`，**此时 `200 OK` 响应头早已通过 TCP 套接字发出，根本无法再撤回改成 `404`！**

**最佳实践**：
- **在开启流式传输前先校验核心实体是否存在**：在 Next.js App Router 中（如在 `generateMetadata` 或 `<Suspense>` 之前的顶层 Server Component 中），先查询主资源是否存在；若不存在立即调用 `notFound()`，确保服务器在刷出流之前返回真正的 HTTP `404 Not Found`（若是永久删除的内容则返回 `410 Gone`）。
- **动态注入 `<meta name="robots" content="noindex">`**：如果响应头已经发出、流式边界内部才捕获到"资源不存在"，框架会在 HTML 流中动态插入 `<meta name="robots" content="noindex">`，明确告知 Googlebot 不要将该错误页面编入索引。
- **零结果站内搜索页**：站内搜索无结果页（`/search?q=asdfghjkl`）同样会被 Google 判定为软 404——当 `results.length === 0` 时务必输出 `noindex`。

### 3. 国际化 `hreflang` 双向互惠原则与 Geo-IP 自动重定向事故

将网站扩展到多语言或多地区（`example.com/en/`、`example.com/de/`、`example.com/fr/`）时，有两个反直觉的工程错误经常导致所有非英语页面在一夜之间从 Google 索引中消失：

#### 陷阱 A：根据 Geo-IP 自动重定向导致 Googlebot 被关在门外

产品经理经常提需求：*"如果检测到用户来自美国 IP，自动 `302` 重定向到 `/en/`。"*
- **为什么这会摧毁国际站 SEO**：Googlebot 绝大部分时间都是从**美国加州（Mountain View）的数据中心 IP** 发起抓取的！如果你的中间件把所有美国 IP 强制重定向到 `/en/`，那么每当 Googlebot 尝试抓取 `/de/pricing`（德语）或 `/fr/pricing`（法语）时，你的服务器都会把它强行踢回 `/en/pricing`！结果 Googlebot 永远看不到你的德语、法语、日语页面，最终将所有非英语页面全部从索引中剔除。
- **正确做法**：**绝不要在可索引的公开 URL 上根据 IP 或 `Accept-Language` 做强制自动跳转。** 应当直接渲染用户所请求的 URL（`/de/pricing`），并在页面顶部展示一个可关闭的非侵入式提示条（*"检测到您位于美国，是否切换到英文版？"*）。

#### 陷阱 B：缺失 `hreflang` 双向互惠（Return Tags）与自引用 Canonical 错误

`hreflang` 标签用于告诉搜索引擎某个页面的各语言/地区对应版本（例如让美国用户搜到显示美元的 `/en-us/`，英国用户搜到显示英镑的 `/en-gb/`，同时避免重复内容惩罚）。但 Google 强制要求**双向互惠确认（Reciprocity）**：
- 如果页面 A（`/en/`）通过 `hreflang="de"` 指向页面 B（`/de/`），那么页面 B（`/de/`）**必须**同样包含指向页面 A（`/en/`）的 `hreflang="en"`。只要有一方漏掉了回链，**Google 就会直接忽略整组 `hreflang` 声明**。
- 此外，每个页面都必须包含**指向自身的 `hreflang`** 以及一个兜底的 **`x-default`** 标签：

```html
<!-- 位于 https://example.com/de/pricing 的 <head> 中 -->
<link rel="canonical" href="https://example.com/de/pricing" />
<link rel="alternate" hreflang="en" href="https://example.com/en/pricing" />
<link rel="alternate" hreflang="de" href="https://example.com/de/pricing" />
<link rel="alternate" hreflang="zh-Hans" href="https://example.com/zh/pricing" />
<link rel="alternate" hreflang="x-default" href="https://example.com/en/pricing" />
```

特别注意：德语页面的 `canonical` 必须指向**德语页面自己**（`/de/pricing`），**千万不能**指回 `/en/pricing`——一旦把 `/de/pricing` 的 canonical 写成 `/en/pricing`，就等于告诉 Google"德语页是英文页的重复副本，请把德语页从索引里删掉"！

## 速查表

| SEO 因素      | 开发者操作                                                       |
| ------------- | ---------------------------------------------------------------- |
| 页面标题      | 每页唯一的 `<title>`，50-60 字符，包含目标关键词                 |
| Meta 描述     | 每页唯一的 `<meta description>`，150-160 字符                    |
| 标题          | 每页一个 `<h1>`，逻辑层级                                        |
| URL           | 干净、描述性、小写（`/blog/seo-guide` 不是 `/page?id=123`）      |
| 分面筛选器    | 2 个以上筛选或排序参数使用 `noindex` + Canonical 指向基础分类页  |
| 图片          | 压缩、懒加载（首屏 LCP 主图除外）、带描述性 alt 文本             |
| 性能          | LCP < 2.5s、INP < 200ms、CLS < 0.1                               |
| 移动端        | 响应式设计、可读文字、可点击按钮                                 |
| 渲染与 404    | 内容页用 SSR/SSG；流式输出响应头前先校验资源存在性以返回真 `404` |
| 站点地图      | 自动生成 XML 站点地图（仅含 `200 OK` 规范 URL），提交到 GSC      |
| 重定向        | URL 永久变更用 301；绝不按 Geo-IP 强制重定向搜索引擎爬虫         |
| 结构化数据    | 商品、文章、FAQ 用 JSON-LD schema 标记                           |
| 规范与多语言  | 每个页面加自引用 `canonical` + 双向互惠 `hreflang` + `x-default` |
