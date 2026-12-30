# 社交信息流与内容审核

## 这是什么？

社交信息流（Social Feed）是用户打开 App 看到的那条由帖子、图片、视频组成的内容流。微博首页、朋友圈、抖音推荐页都是信息流。背后有两个核心难题：一是如何高效地把内容分发给数百万用户（信息流生成），二是如何确保平台上不出现违规内容（内容审核）。

信息流的技术挑战在于规模——一个大 V 发一条动态，可能有几千万粉丝需要看到。内容审核的挑战在于平衡——审太严伤害创作者积极性，审太松平台会被有害内容淹没，还可能面临法律风险。两者结合，构成了社交产品最核心的业务逻辑。

## 为什么要懂？

几乎所有带"社交"属性的产品都要面对这两个问题：电商的评论区、在线教育的讨论区、企业内部的动态流、游戏社区的帖子。不是只有微博和抖音才需要信息流和审核。作为开发者，你需要理解 Fan-out 策略对系统架构的影响、UGC 审核流程对产品体验的影响、以及社区治理决策背后的商业考量。这些知识直接影响你的系统设计和技术选型。

## 业务流程

### 内容创作与发布

1. 用户创建内容（文字、图片、视频、链接）
2. 客户端上传媒体文件至对象存储（OSS/S3），获取 URL
3. 提交内容到后端，写入数据库，状态标记为"待审核"或"已发布"（取决于审核策略）
4. 触发内容审核流水线（异步）
5. 审核通过 → 进入信息流分发；审核不通过 → 通知用户并标记原因

### 信息流生成与分发

```
写扩散（Fan-out on Write）：发布时推送到每个粉丝的 Feed 缓存
读扩散（Fan-out on Read）：用户刷新时实时拉取关注者的最新内容
```

1. **写扩散**：用户发布内容后，系统将内容 ID 写入每个粉丝的 Feed 列表（通常用 Redis Sorted Set）
2. **读扩散**：用户请求 Feed 时，系统实时从所有关注者的发布列表中拉取、合并、排序
3. **混合策略**：普通用户用写扩散，大 V（粉丝数超阈值）用读扩散，避免写扩散的爆炸开销

### 互动系统

1. **点赞/反应**：用户对内容表达态度（点赞、爱心、大笑等），写入计数器和关系表
2. **评论**：支持一级评论和嵌套回复，需要独立的审核流水线
3. **分享/转发**：生成新的 Feed 条目，保留原始内容引用
4. **关注/粉丝**：维护关注关系图谱，影响 Feed 生成和推荐

### 内容审核流水线

```html preview title="内容审核流水线"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>内容审核流水线</title>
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
      max-width: 1260px;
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
    svg { display: block; width: 100%; min-width: 1260px; }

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
    <h1>内容审核流水线</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1260 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="24-social-feed-moderation-0-0-title 24-social-feed-moderation-0-0-desc">
        <title id="24-social-feed-moderation-0-0-title">内容审核流水线</title>
        <desc id="24-social-feed-moderation-0-0-desc">内容审核流水线：Architecture图，展示 新内容, AI/ML 自动审核, 直接处决（通过 / 拦截）, 进入人工审核队列 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="24-social-feed-moderation-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="24-social-feed-moderation-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="24-social-feed-moderation-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="24-social-feed-moderation-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="24-social-feed-moderation-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#24-social-feed-moderation-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 200,148 H 217 Q 220,148 220,151 V 151 Q 220,154 223,154 H 292" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#24-social-feed-moderation-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 444,139 H 456 Q 464,139 464,131 V 104 Q 464,96 472,96 H 536" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-social-feed-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 444,161 H 472 Q 480,161 480,169 V 188 Q 480,196 488,196 H 552" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-social-feed-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 704,200 H 728 Q 736,200 736,192 V 152 Q 736,144 744,144 H 808" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-social-feed-moderation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 960,158 H 972 Q 980,158 980,150 V 144 Q 980,136 988,136 H 1052" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-social-feed-moderation-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 200,148 H 217 Q 220,148 220,151 V 151 Q 220,154 223,154 H 292"/>
        <rect class="dd-mask" x="470" y="75" width="60" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="500" y="86" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">置信度高</text>
        <rect class="dd-mask" x="486" y="175" width="60" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="516" y="186" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">置信度低</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 新内容">
          <rect class="dd-mask" x="48" y="116" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="116" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="124" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">新内容</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: AI/ML 自动审核">
          <rect class="dd-mask" x="292" y="112" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="292" y="112" width="152" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="300" y="118" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="316" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="368" y="161" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">AI/ML 自动审核</text>
          <text class="dd-wm-accent" x="436" y="182" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 直接处决（通过 / 拦截）, 进入人工审核队列">
          <rect class="dd-mask" x="536" y="64" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="536" y="64" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="544" y="70" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="558" y="79" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="626" y="107" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">直接处决（通过 / 拦截）</text>
          <rect class="dd-mask" x="552" y="164" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="552" y="164" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="560" y="170" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="578" y="179" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="628" y="207" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">进入人工审核队列</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 人工审核">
          <rect class="dd-mask" x="808" y="116" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="808" y="116" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="816" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="830" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="884" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">人工审核</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 通过 / 删除 / 降权">
          <rect class="dd-mask" x="1052" y="116" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1052" y="116" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1060" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1074" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1128" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">通过 / 删除 / 降权</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="1220" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

1. **第一层：自动化审核**——AI/ML 模型对文本、图片、视频进行分类（正常/违规/可疑）
2. **第二层：规则引擎**——关键词过滤、URL 黑名单、重复内容检测
3. **第三层：人工审核**——AI 不确定的内容交给审核员，按优先级排队
4. **第四层：用户举报**——社区成员举报触发二次审核

### 举报与申诉

1. 用户点击举报按钮，选择举报原因（色情、暴力、虚假信息、骚扰等）
2. 举报写入队列，按类型和紧急程度排优先级
3. 审核员处理举报，做出判定（删除内容/警告用户/封禁账号/驳回举报）
4. 被处罚用户收到通知，可发起申诉
5. 申诉进入高级审核队列，由资深审核员复审

## 常见术语

| 术语                                     | 解释                                                         |
| ---------------------------------------- | ------------------------------------------------------------ |
| **Fan-out on Write（写扩散）**           | 内容发布时主动推送到所有粉丝的 Feed 缓存，读取快但写入开销大 |
| **Fan-out on Read（读扩散）**            | 用户请求 Feed 时实时拉取并合并关注者内容，写入轻但读取慢     |
| **UGC（用户生成内容）**                  | 用户自己创作的内容，区别于平台官方生产的 PGC（专业生成内容） |
| **Feed Ranking（信息流排序）**           | 决定用户看到内容顺序的算法，基于时间、互动率、用户兴趣等信号 |
| **内容审核（Content Moderation）**       | 检测和处理违规内容的流程，包括自动化和人工两种方式           |
| **NSFW（不适合工作场合）**               | 包含色情、暴力等不宜公开展示的内容标签                       |
| **影子封禁（Shadow Ban）**               | 用户不知道自己被限制，发的内容只有自己能看到，但不通知用户   |
| **社区准则（Community Guidelines）**     | 平台制定的内容规范，定义什么可以发、什么不能发               |
| **Trust & Safety**                       | 负责平台安全与合规的团队或系统，涵盖审核、反欺诈、反骚扰     |
| **置信度（Confidence Score）**           | AI 审核模型对判定结果的确定程度，低置信度的交给人工          |
| **降权（Demotion/Downrank）**            | 不删除内容但降低其在 Feed 中的排名，减少曝光                 |
| **创作者系统（Creator Program）**        | 平台为网红/内容创作者提供的变现、分析、流量扶持等工具        |
| **Engagement（互动率）**                 | 衡量内容被点赞、评论、分享、停留的程度，是 Feed 排序核心信号 |
| **热门检测（Trending/Viral Detection）** | 识别短时间内互动量激增的内容，用于推荐或风控                 |

## 常见模式

### 模式一：混合 Fan-out 策略

普通用户（粉丝 < 1 万）用写扩散，大 V（粉丝 > 1 万）用读扩散。用户刷 Feed 时，先读缓存中的写扩散结果，再实时拉取大 V 的最新内容，合并排序后返回。

**适用场景：** 所有中大规模社交平台。Twitter/X、Instagram 都采用类似策略。

**取舍：** 架构复杂度高，需要维护两套逻辑。但这是唯一能同时兼顾读写性能的方案。大 V 的粉丝阈值需要根据系统负载动态调整。

### 模式二：多层审核流水线

AI 自动审核处理 90%+ 的内容（毫秒级），可疑内容进入人工队列（分钟到小时级），用户举报触发复审。三层形成漏斗。

**适用场景：** 任何 UGC 平台。日活越高，对自动化的依赖越强。

**取舍：** AI 审核有误判（正常内容被误删、违规内容漏网）。需要持续用人工审核的标注数据反哺模型训练。审核员的心理健康也是必须关注的问题。

### 模式三：发布后审核（Post-first, Review-later）

内容先发布让用户看到，AI 异步审核。如果发现违规，几秒到几分钟内下架。

**适用场景：** 注重创作者体验和内容时效性的平台（Twitter/X、抖音）。

**取舍：** 违规内容可能在审核完成前被大量传播。需要配合热门检测——互动量激增的内容优先审核。

### 模式四：预发布审核（Review-first, Post-later）

内容必须通过审核才能展示。用户发布后看到"审核中"状态。

**适用场景：** 合规要求严格的平台（国内部分平台、儿童社交产品、企业内部社区）。

**取舍：** 延迟高，影响用户体验和创作积极性。但在某些法律环境下是强制要求。

### 模式五：基于互动信号的 Feed 排序

不再纯按时间倒序，而是用算法综合用户兴趣、内容质量、互动预测、时效性等信号排序。

**适用场景：** 追求用户留存和参与度的平台。Facebook、抖音、Instagram 都是算法排序。

**取舍：** 算法排序能提高 Engagement，但可能造成信息茧房、放大争议内容。需要在商业目标和社会责任之间找平衡。部分用户强烈偏好时间序。

### 模式六：影子封禁与渐进式处罚

不直接封号，而是逐步降低违规用户的内容可见度：降权 → 影子封禁 → 限时禁言 → 永久封禁。

**适用场景：** 需要温和处理擦边行为、避免激怒用户的场景。

**取舍：** 影子封禁有伦理争议——用户不知道自己被限制，缺乏透明度。部分司法管辖区可能要求平台告知用户处罚情况。

## 踩坑提醒

1. **写扩散的大 V 问题**：如果不做混合策略，一个千万粉丝的大 V 发一条内容，写扩散要写千万次 Redis，直接拖垮系统。这是面试和实际生产中最经典的坑。
2. **审核延迟与病毒传播**：违规内容一旦成为热门，传播速度远超审核速度。必须建立热门内容快速通道——互动量异常增长的内容自动提升审核优先级。
3. **AI 审核的偏见**：模型可能对特定语言、文化、肤色产生偏见（比如把正常的母乳喂养照片标为 NSFW）。需要多样化的训练数据和定期审计。
4. **审核员心理健康**：长期看违规内容（暴力、色情、虐待）对审核员的心理伤害巨大。需要轮岗机制、心理辅导、限制每日审核量。
5. **举报武器化**：用户恶意举报竞争对手或不喜欢的人，导致正常内容被误删。需要举报者信誉系统——频繁虚假举报的用户降低其举报权重。
6. **Feed 缓存一致性**：用户删除内容后，写扩散已经推给所有粉丝的缓存不会自动更新。需要异步清理或标记删除机制。
7. **创作者流失**：审核过于严格或不透明，创作者会迁移到其他平台。必须提供清晰的社区准则、及时的申诉通道、透明的处罚说明。
8. **年龄限制难执行**：未成年人可以轻松谎报年龄。仅靠注册时填写生日是不够的，需要结合行为分析、家长控制功能、特定内容的年龄门控。
9. **跨语言审核**：平台国际化后，审核模型需要支持多语言。中文谐音梗、英文俚语、阿拉伯语的从右到左排版，都会给审核带来额外挑战。
10. **法律差异**：同一内容在不同国家可能合法或违法。需要根据用户所在地区应用不同的审核策略，这极大增加了系统复杂度。

## 行业实战经验与非显而易见的最佳实践

### 1. 影子封禁（Shadowbanning / 自见他不见）与延迟封禁：打破黑产的规则探测闭环

如果黑产脚本注册账号、发了一条引流黑话，你的接口立刻返回 `403 账号已被封禁` 或提示“包含敏感词”，这等于给黑产提供了一个**毫秒级的免费探测预言机（Oracle）**：攻击者会在几分钟内通过二分法不断微调谐音字、图片噪点或代理 IP，直到试出绕过你风控规则的精确边界。
- **主流内容社区的对抗策略**：
  1. **自见他不见（Shadowban / Ghosting）**：当高风险账号或擦边内容命中策略时，接口照常返回 `200 OK`，且**作者本人（甚至同一设备指纹/局域网 IP 下的关联小号）刷新页面时能看到帖子正常展示、点赞数正常跳动**；但该内容实际上已被拦截在个人沙箱中，不会进入任何公域推荐流、搜索索引或粉丝时间线。黑产脚本会以为发送成功，在死胡同里空耗数天算力。
  2. **随机抖动与批次封禁（Ban Waves）**：对于非紧急的机器养号团伙，风控系统只打标不立即处罚，通过随机延迟（15 分钟~数小时）或定期批次收网，彻底斩断“动作 -> 处罚”之间的因果关联。

### 2. 爆款流量熔断器（Viral Velocity Circuit Breaker：“高互动 ≠ 安全”）

普通人工审核队列的平均响应时间（SLA）可能是 15 分钟。但在短视频或算法推荐信息流（For You Page）中，一条漏过机审的猎奇违规内容往往因为极高的完播率和评论争议，在**人工审核员看到的这 15 分钟内就已经被算法推爆了 200 万次曝光**！

```html preview title="爆款流量熔断器（Viral Velocity Circuit Breaker：“高互动 ≠ 安全”）"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>爆款流量熔断器（Viral Velocity Circuit Breaker：“高互动 ≠ 安全”）</title>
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
      max-width: 1380px;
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
    svg { display: block; width: 100%; min-width: 1380px; }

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
    <h1>爆款流量熔断器（Viral Velocity Circuit Breaker：“高互动 ≠ 安全”）</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1380 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="24-social-feed-moderation-1-1-title 24-social-feed-moderation-1-1-desc">
        <title id="24-social-feed-moderation-1-1-title">爆款流量熔断器（Viral Velocity Circuit Breaker：“高互动 ≠ 安全”）</title>
        <desc id="24-social-feed-moderation-1-1-desc">2. 爆款流量熔断器（Viral Velocity Circuit Breaker：“高互动 ≠ 安全”）：Architecture图，展示 新内容发布, 一级实时机审 (违法哈希库 / 视觉多模态 / 文本模型), 冷启动流量池 (100 - 1,000 曝光), 曝光增速或举报率 是否触发阈值？ 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="24-social-feed-moderation-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="24-social-feed-moderation-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="24-social-feed-moderation-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="24-social-feed-moderation-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="24-social-feed-moderation-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#24-social-feed-moderation-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 184,148 H 201 Q 204,148 204,151 V 151 Q 204,154 207,154 H 276" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-social-feed-moderation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 508,158 H 520 Q 528,158 528,150 V 150 Q 528,142 536,142 H 600" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-social-feed-moderation-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 764,162 H 776 Q 784,162 784,154 V 146 Q 784,138 792,138 H 856" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#24-social-feed-moderation-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 1008,145 H 1020 Q 1028,145 1028,137 V 100 Q 1028,92 1036,92 H 1128" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-social-feed-moderation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 1008,167 H 1036 Q 1044,167 1044,175 V 186 Q 1044,194 1052,194 H 1100" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#24-social-feed-moderation-1-1-arrow)"/>
        <path data-motion-item data-step="4" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 764,162 H 776 Q 784,162 784,154 V 146 Q 784,138 792,138 H 856"/>
        <rect class="dd-mask" x="546" y="121" width="36" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="564" y="132" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">通过</text>
        <rect class="dd-mask" x="1060" y="71" width="36" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1078" y="82" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">正常</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 新内容发布">
          <rect class="dd-mask" x="48" y="120" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="120" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="116" y="152" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">新内容发布</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 一级实时机审">
          <rect class="dd-mask" x="276" y="112" width="232" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="276" y="112" width="232" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="392" y="138" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">一级实时机审</text>
          <text class="dd-txt-muted" x="392" y="156" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(违法哈希库 / 视觉多模态 / 文本模</text>
          <text class="dd-txt-muted" x="392" y="171" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">型)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 冷启动流量池">
          <rect class="dd-mask" x="600" y="120" width="164" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="600" y="120" width="164" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="682" y="145" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">冷启动流量池</text>
          <text class="dd-txt-muted" x="682" y="163" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(100 - 1,000 曝光)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 曝光增速或举报率">
          <rect class="dd-mask" x="856" y="112" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="856" y="112" width="152" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="864" y="118" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="884" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="932" y="152" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">曝光增速或举报率</text>
          <text class="dd-txt-muted" x="932" y="170" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">是否触发阈值？</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 进入更大级别推荐流量池, 推荐流量熔断">
          <rect class="dd-mask" x="1128" y="64" width="168" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1128" y="64" width="168" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1212" y="96" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">进入更大级别推荐流量池</text>
          <rect class="dd-mask" x="1100" y="156" width="224" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1100" y="156" width="224" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1212" y="182" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">推荐流量熔断</text>
          <text class="dd-txt-muted" x="1212" y="200" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(保留老粉可见，暂停公域算法推荐</text>
          <text class="dd-txt-muted" x="1212" y="215" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">+ 插队强审)</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="1340" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

- **生产级护栏（发布与放大解耦）**：把“允许发布（Freedom of Speech）”与“允许算法放大（Freedom of Reach）”彻底解耦。任何新内容一旦跨过曝光增速阈值（例如每分钟新增曝光破万，或即将进入二级大流量池），或者单位曝光举报率偏离基线 $3\sigma$，立即触发**推荐流熔断（Distribution Hold）**——老粉丝和直接链接依然可见，但公域推荐引擎暂停加推，同时工单自动置顶到高优人工复核队列（先审后推）。

### 3. 零宽字符/同形异义字清洗（UTS #39）与审核员双盲校准

- **对抗性文本归一化**：灰产常用零宽空格（`​`）、双向文本翻转控制符（`‮`）或西里尔字母同形字（用俄文字母 `а` 替代英文字母 `a`）绕过分词与敏感词匹配。生产环境在进入任何正则或模型前，必须强制执行 **Unicode NFKC 标准归一化 + 剥离不可见控制字符 + Unicode Confusables 骨架映射（UTS #39）**。
- **审核员保护与多审一致性（Inter-Annotator Agreement）**：不同审核员对边缘社区规则的理解差异极大。成熟平台一方面对高危血腥画面默认开启灰度模糊与静音保护，另一方面将 5% 的边缘工单同时分发给 3 名审核员进行“双盲交叉标注”，实时监控策略漂移与模型误判率。

## 速查表

| 场景                    | 推荐方案                  | 说明                                 |
| ----------------------- | ------------------------- | ------------------------------------ |
| 小型社区（< 10 万用户） | 纯写扩散 + 时间序         | 规模小时写扩散完全够用，不必过早优化 |
| 中大型平台（百万级）    | 混合 Fan-out + 算法排序   | 大 V 读扩散，普通用户写扩散          |
| UGC 审核起步            | 第三方 AI API + 人工兜底  | 不必自建模型，用现成服务快速上线     |
| 高合规场景              | 预发布审核 + 双人复核     | 宁可慢也不能出事                     |
| 创作者平台              | 创作者分级 + 流量扶持工具 | 留住头部创作者是核心竞争力           |
| 直播场景                | 实时 AI 审核 + 关键帧抽检 | 直播无法预审，必须实时处理           |

| 技术组件  | 常用选型                                           | 备注                         |
| --------- | -------------------------------------------------- | ---------------------------- |
| Feed 存储 | Redis Sorted Set / Cassandra                       | 按时间戳排序，支持分页拉取   |
| 关系图谱  | Redis / Neo4j / 图数据库                           | 关注/粉丝/好友关系           |
| 内容存储  | MySQL / PostgreSQL + OSS                           | 结构化数据 + 媒体文件分离    |
| 消息队列  | Kafka / RabbitMQ                                   | Fan-out 异步处理、审核流水线 |
| AI 审核   | Google Cloud Vision / AWS Rekognition / 自建模型   | 图片和视频分类               |
| 文本审核  | OpenAI Moderation API / Perspective API / 自建 NLP | 文本分类和毒性检测           |
| NSFW 检测 | Yahoo Open NSFW / 自建 CNN 模型                    | 色情内容图片分类             |
| 搜索/热门 | Elasticsearch                                      | 热门话题发现、内容搜索       |

| 问题             | 解决方案                                         |
| ---------------- | ------------------------------------------------ |
| Feed 加载慢      | 预计算 Feed 缓存、分页加载、CDN 加速媒体         |
| 大 V 发帖延迟高  | 切换为读扩散、异步处理、拆分写入批次             |
| 误删正常内容     | 降低 AI 阈值进人工队列、建立快速申诉通道         |
| 违规内容漏网     | 提高 AI 敏感度、增加人工抽检比例、优化举报入口   |
| 审核积压         | 提升 AI 自动处理比例、增加审核人员、按优先级分流 |
| 用户恶意举报     | 举报者信誉评分、频繁误报降权、反向处罚           |
| 热门违规内容扩散 | 热门检测 + 自动提升审核优先级 + 临时限流         |
