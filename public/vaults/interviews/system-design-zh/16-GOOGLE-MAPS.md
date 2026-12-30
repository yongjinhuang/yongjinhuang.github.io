# 设计 Google Maps / 导航系统

Google Maps 是有史以来构建的最复杂的消费级软件系统之一。它结合了制图学、图论、实时数据处理、机器学习和大规模分布式系统。本指南涵盖核心子系统：地图 tile rendering、路径算法、实时交通、导航和搜索/geocoding。

---

## 1. 需求澄清

### 1.1 功能需求

| 需求             | 描述                                                 |
| ---------------- | ---------------------------------------------------- |
| **地图瓦片显示** | 在 21 个缩放级别渲染地图瓦片（从世界概览到街道视图） |
| **地点搜索**     | 按名称、地址或类别搜索地点                           |
| **路线计算**     | 计算驾车、步行、骑行和公共交通路线                   |
| **实时导航**     | 带语音引导的逐向导航                                 |
| **ETA 估算**     | 结合实时交通的准确到达时间                           |
| **交通可视化**   | 地图上的彩色交通叠加层（绿色/黄色/红色）             |
| **离线地图**     | 下载区域供离线使用                                   |
| **多站路线**     | 包含多个途经点的路线                                 |
| **路线选项**     | 避开收费站、高速公路、渡轮；最短 vs 最快             |

### 1.2 非功能需求

| 需求               | 目标                                 |
| ------------------ | ------------------------------------ |
| **路线延迟**       | 单起点-终点路线计算 < 500ms          |
| **瓦片加载延迟**   | 每个瓦片 < 100ms（CDN 缓存命中时）   |
| **交通数据新鲜度** | 实时交通更新在 30-60 秒内            |
| **可用性**         | 全球 99.99% 正常运行时间             |
| **全球覆盖**       | 220+ 个国家的道路网络                |
| **离线能力**       | 在下载区域上无需网络即可完整路由     |
| **准确性**         | ETA 在实际行程时间的 10% 以内（p90） |

### 1.3 规模估算

```
用户：
  月活跃用户 (MAU)：          1,000,000,000 (10亿)
  日活跃用户 (DAU)：          500,000,000 (5亿)
  并发用户（峰值）：          50,000,000 (5000万)

路线请求：
  每用户每天路线数：          2
  每日总路线请求：            1,000,000,000 (10亿)
  路线 QPS（平均）：          1B / 86,400 ~ 11,574 QPS
  路线 QPS（峰值，5x）：     ~58,000 QPS
  目标：~每分钟 1M 路线请求 = ~16,700 QPS 平均

地图瓦片请求：
  每次地图视图的瓦片数：      ~12-16 个瓦片（4x4 网格）
  每用户每天地图视图数：      10
  每日总瓦片请求：            500M * 10 * 16 = 80,000,000,000 (800亿)
  瓦片 QPS（平均）：          80B / 86,400 ~ 926,000 QPS
  瓦片 QPS（峰值，3x）：     ~2,800,000 QPS（主要由 CDN 提供服务）

交通数据：
  手机 GPS 探测：             ~5亿活跃设备上报
  每设备 GPS 更新：           每 3 秒 1 次（导航期间）
  峰值 GPS 摄入速率：        ~5000万 次更新/秒
  每日交通数据：              ~4万亿 GPS 数据点
```

### 1.4 存储估算

```
地图瓦片存储：
  缩放级别：                  0-20（21 级）
  缩放级别 z 的瓦片数：      4^z 个瓦片
  所有缩放级别总瓦片数：      ~4^20 = ~1.1万亿个瓦片
  平均光栅瓦片大小：          ~15 KB (PNG)
  总光栅瓦片存储：            ~1.1T * 15KB = ~16.5 PB
  矢量瓦片（小 10 倍）：     ~1.65 PB
  多种地图样式（3x）：       ~5 PB（矢量）到 ~50 PB（光栅）

道路网络图：
  交叉口（节点）：            ~500,000,000（全球 5 亿）
  道路段（边）：              ~1,000,000,000（全球 10 亿）
  每节点 (id, lat, lng, meta)：~64 字节
  每边 (id, src, dst, attrs)：~128 字节
  总图大小：                  500M*64 + 1B*128 = ~160 GB
  含邻接表：                  ~250 GB（适合一台大型机器）
  Contraction hierarchy 叠加层：~2x = ~500 GB

交通数据：
  有交通数据的道路段：        ~2亿段
  每段速度记录：              ~32 字节 (segment_id, speed, timestamp, confidence)
  交通快照：                  200M * 32 = ~6.4 GB 每快照
  每日快照数（1/分钟）：      1,440 * 6.4 GB = ~9.2 TB/天
  历史数据（1 年）：          ~3.4 PB

地点/POI 数据：
  总地点数：                  ~250,000,000（2.5亿）
  平均记录：                  ~2 KB
  总计：                      ~500 GB
```

### 1.5 关键观察

1. **瓦片服务是最高 QPS** -- 必须大量使用 CDN（99%+ 缓存命中率）。
2. **道路图适合放在内存中**（~250 GB），可在高内存机器上运行，或可分区。
3. **交通数据量巨大**，但路由只需要最新快照（~6.4 GB）。
4. **路由是 CPU 密集型的**，而非 I/O 密集型 -- 通过计算扩展，而非存储。
5. **离线地图**需要每个区域可下载的图 + 瓦片。

---

## 2. 地图瓦片渲染

### 2.1 瓦片金字塔系统

地图使用分层瓦片方案。在每个缩放级别，世界被划分为逐渐变小的方形瓦片。最常见的方案是 **Slippy Map** 标准（Google Maps、OpenStreetMap、Mapbox 使用）。

```
瓦片金字塔（Mercator 投影）：

缩放 0: 1 个瓦片（整个世界）
┌─────────────────┐
│                  │
│   Whole World    │
│    (256x256)     │
│                  │
└─────────────────┘

缩放 1: 4 个瓦片（2x2 网格）
┌────────┬────────┐
│  NW    │  NE    │
│ (0,0)  │ (1,0)  │
├────────┼────────┤
│  SW    │  SE    │
│ (0,1)  │ (1,1)  │
└────────┴────────┘

缩放 2: 16 个瓦片（4x4 网格）
┌────┬────┬────┬────┐
│0,0 │1,0 │2,0 │3,0 │
├────┼────┼────┼────┤
│0,1 │1,1 │2,1 │3,1 │
├────┼────┼────┼────┤
│0,2 │1,2 │2,2 │3,2 │
├────┼────┼────┼────┤
│0,3 │1,3 │2,3 │3,3 │
└────┴────┴────┴────┘

...

缩放 20: 4^20 = ~1.1万亿个瓦片

各缩放级别的瓦片数量：
  缩放  0:  1 个瓦片            （整个世界）
  缩放  1:  4 个瓦片
  缩放  5:  1,024 个瓦片       （洲级）
  缩放 10:  1,048,576 个瓦片   （城市级）
  缩放 15:  1,073,741,824      （街区级）
  缩放 20:  ~1.1万亿            （单栋建筑）
```

### 2.2 瓦片坐标系统

每个瓦片由三个坐标标识：**(x, y, zoom)**。

```
将经纬度转换为瓦片坐标：

  n = 2^zoom
  tile_x = floor((lng + 180) / 360 * n)
  tile_y = floor((1 - ln(tan(lat_rad) + sec(lat_rad)) / pi) / 2 * n)

URL 模式：
  https://tiles.maps.example.com/{zoom}/{x}/{y}.png
  https://tiles.maps.example.com/15/16826/10770.png

示例：缩放 15 的旧金山
  lat = 37.7749, lng = -122.4194
  n = 2^15 = 32768
  tile_x = floor(((-122.4194) + 180) / 360 * 32768) = 5245
  tile_y = floor((1 - ln(tan(0.6593) + sec(0.6593)) / pi) / 2 * 32768) = 12661
```

### 2.3 矢量瓦片 vs 光栅瓦片

| 属性                   | 光栅瓦片         | 矢量瓦片            |
| ---------------------- | ---------------- | ------------------- |
| **格式**               | 预渲染 PNG/JPEG  | Protobuf / GeoJSON  |
| **大小**               | 每瓦片 ~15-30 KB | 每瓦片 ~2-5 KB      |
| **渲染**               | 服务端           | 客户端 (GPU)        |
| **样式**               | 渲染时固定       | 动态（暗色模式等）  |
| **旋转**               | 旋转时像素化     | 任意角度清晰        |
| **标签放置**           | 嵌入图像中       | 按视口动态放置      |
| **缩放过渡**           | 离散跳跃         | 平滑连续缩放        |
| **离线存储**           | 每都市区 ~5 GB   | 每都市区 ~500 MB    |
| **CPU 使用（客户端）** | 低（仅显示图像） | 较高（解析 + 渲染） |
| **带宽**               | 较高             | 低 5-10 倍          |
| **最适合**             | 旧版、简单地图   | 现代交互式地图      |

现代 Google Maps 大多数视图使用**矢量瓦片**。卫星图像使用光栅瓦片。

### 2.4 瓦片缓存策略

```html preview title="4 瓦片缓存策略"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>4 瓦片缓存策略</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="5" data-step-current="5" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>4 瓦片缓存策略</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 756" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="16-google-maps-0-0-title 16-google-maps-0-0-desc">
        <title id="16-google-maps-0-0-title">4 瓦片缓存策略</title>
        <desc id="16-google-maps-0-0-desc">2.4 瓦片缓存策略：Architecture图，展示 Client Request: GET /tiles/15/5245/12661.pbf, CDN Edge (Cloudflare / Fastly), CDN Cache (per-PoP), Tile Cache (Regional) 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="16-google-maps-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="16-google-maps-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="16-google-maps-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="16-google-maps-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="16-google-maps-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#16-google-maps-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 482,116 V 136 H 478 V 180" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#16-google-maps-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 454,248 V 260 Q 454,268 446,268 H 376 Q 368,268 368,276 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 502,248 V 276 Q 502,284 510,284 H 582 Q 590,284 590,292 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 561,392 V 404 Q 561,412 553,412 H 380 Q 372,412 372,420 V 472" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 619,392 V 420 Q 619,428 611,428 H 590 Q 582,428 582,436 V 472" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 586,540 V 552 Q 586,560 578,560 H 496 Q 488,560 488,568 V 604" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 482,116 V 136 H 478 V 180"/>
        <rect class="dd-mask" x="363" y="275" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="411" y="284" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CACHE HIT (99%)</text>
        <rect class="dd-mask" x="498" y="265" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="546" y="274" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CACHE MISS (1%)</text>
        <rect class="dd-mask" x="418" y="419" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="466" y="428" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CACHE HIT (90%)</text>
        <rect class="dd-mask" x="590" y="444" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="640" y="453" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CACHE MISS (10%)</text>
        <rect class="dd-mask" x="487" y="567" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="537" y="576" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">IF NOT PRE-REND…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Client Request">
          <rect class="dd-mask" x="384" y="48" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="384" y="48" width="196" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="392" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="408" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="482" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client Request</text>
          <text class="dd-txt-muted" x="482" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">GET /tiles/15/5245/12661.pbf</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: CDN Edge">
          <rect class="dd-mask" x="400" y="180" width="156" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="400" y="180" width="156" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="408" y="186" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="426" y="195" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="478" y="217" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN Edge</text>
          <text class="dd-txt-muted" x="478" y="235" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Cloudflare / Fastly)</text>
          <text class="dd-wm-accent" x="548" y="242" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: CDN Cache (per-PoP), Tile Cache (Regional)">
          <rect class="dd-mask" x="280" y="328" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="280" y="328" width="176" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="288" y="334" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="306" y="343" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="368" y="371" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN Cache (per-PoP)</text>
          <rect class="dd-mask" x="496" y="328" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="496" y="328" width="188" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="504" y="334" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="522" y="343" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="590" y="371" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tile Cache (Regional)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Redis / Memcached, Tile Store (S3 / GCS)">
          <rect class="dd-mask" x="288" y="472" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="288" y="472" width="160" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="296" y="478" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="314" y="487" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="368" y="515" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis / Memcached</text>
          <rect class="dd-mask" x="488" y="472" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="488" y="472" width="188" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="496" y="478" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="514" y="487" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="582" y="509" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tile Store (S3 / GCS)</text>
          <text class="dd-txt-muted" x="582" y="527" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pre-rendered tiles</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Tile Render Service">
          <rect class="dd-mask" x="392" y="604" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="604" width="176" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="400" y="610" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="414" y="619" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="480" y="641" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tile Render Service</text>
          <text class="dd-txt-muted" x="480" y="659" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Dynamic / custom tiles)</text>
        </g>
        <line class="dd-rule" x1="40" y1="704" x2="920" y2="704" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="720" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="732" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="740" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="732" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="740" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="270" y="732" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="740" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="380" y="732" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="400" y="740" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

### 2.5 地图数据来源

```html preview title="5 地图数据来源"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>5 地图数据来源</title>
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
      max-width: 1188px;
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
    svg { display: block; width: 100%; min-width: 1188px; }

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
    <h1>5 地图数据来源</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1188 484" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="16-google-maps-1-1-title 16-google-maps-1-1-desc">
        <title id="16-google-maps-1-1-title">5 地图数据来源</title>
        <desc id="16-google-maps-1-1-desc">2.5 地图数据来源：Architecture图，展示 Satellite Imagery (aerial), Street-Level (Street View), Government / Public Data, User Contributions 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="16-google-maps-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="16-google-maps-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="16-google-maps-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="16-google-maps-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="16-google-maps-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#16-google-maps-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 272,80 H 284 Q 292,80 292,88 V 324 Q 292,332 300,332 H 560 Q 568,332 568,324 V 188 Q 568,180 576,180 H 680" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#16-google-maps-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 272,184 H 300 Q 308,184 308,192 V 340 Q 308,348 316,348 H 576 Q 584,348 584,340 V 209 Q 584,201 592,201 H 680" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 268,280 H 286 a 6,6 0 0,1 12,0 H 316 Q 324,280 324,288 V 356 Q 324,364 332,364 H 592 Q 600,364 600,356 V 229 Q 600,221 608,221 H 680" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 544,128 H 611 Q 616,128 616,133 V 134 Q 616,139 621,139 H 680" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 548,228 H 562 a 6,6 0 0,1 12,0 H 578 a 6,6 0 0,1 12,0 H 624 Q 632,228 632,220 V 167 Q 632,159 640,159 H 680" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 852,176 H 866 Q 872,176 872,182 V 182 Q 872,188 878,188 H 944" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-1-1-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 272,80 H 284 Q 292,80 292,88 V 324 Q 292,332 300,332 H 560 Q 568,332 568,324 V 188 Q 568,180 576,180 H 680"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Satellite Imagery (aerial), Street-Level (Street View), Government / Pu">
          <rect class="dd-mask" x="48" y="48" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="48" width="224" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="160" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Satellite Imagery (aerial)</text>
          <rect class="dd-mask" x="48" y="148" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="148" width="224" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="154" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="163" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="160" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Street-Level (Street View)</text>
          <rect class="dd-mask" x="56" y="248" width="212" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="56" y="248" width="212" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="64" y="254" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="78" y="263" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="162" y="291" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Government / Public Data</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: User Contributions, Commercial Partners">
          <rect class="dd-mask" x="376" y="96" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="376" y="96" width="168" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="384" y="102" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="400" y="111" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="460" y="139" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User Contributions</text>
          <rect class="dd-mask" x="372" y="196" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="196" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="202" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="211" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="460" y="239" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Commercial Partners</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Map Data Pipeline">
          <rect class="dd-mask" x="680" y="112" width="172" height="136" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="680" y="112" width="172" height="136" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="688" y="118" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="704" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="766" y="177" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Map Data Pipeline</text>
          <text class="dd-txt-muted" x="766" y="195" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(processing, conflation,</text>
          <text class="dd-txt-muted" x="766" y="208" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">validation)</text>
          <text class="dd-wm-accent" x="844" y="242" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Tile Rendering Engine">
          <rect class="dd-mask" x="944" y="148" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="944" y="148" width="188" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="952" y="154" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="966" y="163" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1038" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tile Rendering Engine</text>
        </g>
        <line class="dd-rule" x1="40" y1="432" x2="1148" y2="432" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="448" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="460" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="468" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="460" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="468" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="265" y="460" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="468" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

---

## 3. 道路网络图

### 3.1 图表示

道路网络被建模为**加权有向图**，其中：

- **节点** = 交叉口（或道路属性变化的点）
- **边** = 连接两个节点的道路段
- **边权重** = 行驶时间（不是距离！）基于限速、道路类型和交通状况

```
道路网络图模型：

  物理道路布局：                 图表示：

    ══A═══════B═══                    A ────(5min)────► B
    ║         ║                       │                 │
    ║  公园   ║                     (3min)            (2min)
    ║         ║                       │                 │
    ══C═══════D═══                    ▼                 ▼
    ║                                 C ────(4min)────► D
    ║                                 │
    ═══E══════                      (6min)
                                      │
                                      ▼
                                      E

  注意：边权重是行驶时间，不是距离。
  一段 10km 的高速公路可能权重为 5min，
  而一段 2km 的城市街道也可能权重为 5min。
```

### 3.2 道路网络数据模型

```
节点（交叉口）：
┌──────────────────────────────────────────────────────┐
│ node_id:    uint64    (8 字节)                       │
│ latitude:   float64   (8 字节)                       │
│ longitude:  float64   (8 字节)                       │
│ elevation:  float32   (4 字节)  -- 用于坡度信息      │
│ type:       uint8     (1 字节)  -- 信号灯、停车标志等│
│ metadata:   bytes     (可变)                         │
│                                    总计: ~32-64 B    │
└──────────────────────────────────────────────────────┘

边（道路段）：
┌──────────────────────────────────────────────────────┐
│ edge_id:       uint64   (8 字节)                     │
│ source_node:   uint64   (8 字节)                     │
│ target_node:   uint64   (8 字节)                     │
│ distance_m:    uint32   (4 字节)  -- 米              │
│ speed_limit:   uint16   (2 字节)  -- km/h            │
│ road_class:    uint8    (1 字节)  -- 高速、本地      │
│ lanes:         uint8    (1 字节)                     │
│ is_oneway:     bool     (1 字节)                     │
│ is_toll:       bool     (1 字节)                     │
│ road_name_id:  uint32   (4 字节)  -- 引用            │
│ geometry:      bytes    (可变)    -- 折线形状        │
│ travel_time:   uint32   (4 字节)  -- 基础秒数        │
│                                    总计: ~64-128 B   │
└──────────────────────────────────────────────────────┘

道路等级（分层）：
  0: 高速公路 / 州际公路
  1: 干线 / 州级公路
  2: 主要道路
  3: 次要道路
  4: 三级道路
  5: 住宅街道
  6: 服务 / 出入道路
  7: 行人 / 自行车道
```

### 3.3 邻接表表示

```
紧凑邻接表 (CSR - Compressed Sparse Row)：

  对于具有 N 个节点、M 条边的图：

  first_out[N+1]:  偏移量数组（每个 4 字节）
  head[M]:         目标节点 ID 数组（每个 4 字节）
  weight[M]:       行驶时间数组（每个 4 字节）

  查找节点 v 的邻居：
    for i in range(first_out[v], first_out[v+1]):
        neighbor = head[i]
        cost     = weight[i]

  内存: 4*(N+1) + 4*M + 4*M 字节
  对于 5 亿节点、10 亿条边：
    = 4*500M + 4*1B + 4*1B = 2GB + 4GB + 4GB = 10 GB

  这完全可以放在单台机器的 RAM 中！
```

### 3.4 图分区

对于分布式存储和处理，图按地理区域进行分区。

```
图分区策略：

  ┌─────────────┬─────────────┬─────────────┐
  │  太平洋      │  山区        │  东部        │
  │  西北         │  区域       │  沿海        │
  │             │             │             │
  │  分区 1      │  分区 2      │  分区 3      │
  └──────┬──────┴──────┬──────┴──────┬──────┘
         │             │             │
         └──────┬──────┘             │
                │    跨分区         │
                │    边界边         │
                └────────────────────┘

  分区方法：
  1. 地理网格（简单但不均匀）
  2. 基于 KD-tree（按节点数平衡）
  3. METIS 图分区（最小化边界边）

  每个分区服务器持有：
  - 其区域的完整子图
  - 分区边界的"影子节点"
  - 到相邻分区的快捷边

  跨分区路由：
  1. 在源分区内路由到边界
  2. 通过覆盖图跨越边界
  3. 在目标分区内从边界路由
```

---

## 4. 路由算法深入分析

### 4.1 Dijkstra 算法

基线最短路径算法。按照距源点递增的顺序探索节点。

```
伪代码：Dijkstra 算法

  function dijkstra(graph, source, target):
      dist = {v: INF for v in graph.nodes}
      dist[source] = 0
      prev = {}
      pq = MinPriorityQueue()
      pq.insert(source, 0)

      while pq is not empty:
          u, d = pq.extract_min()

          if u == target:
              return reconstruct_path(prev, target), d

          if d > dist[u]:
              continue  // 过期条目

          for (v, weight) in graph.neighbors(u):
              alt = dist[u] + weight
              if alt < dist[v]:
                  dist[v] = alt
                  prev[v] = u
                  pq.insert(v, alt)

      return null  // 未找到路径

  时间复杂度:  O((V + E) * log V) 使用二叉堆
  空间复杂度: O(V)
```

```
Dijkstra 探索模式（源 = S，目标 = T）：

  像扩展的圆圈一样向所有方向探索：

          . . . . . . . . . . .
        . . . . . . . . . . . . .
      . . . . * * * * * . . . . . .
    . . . * * * * * * * * * . . . . .
  . . . * * * * * * * * * * * . . . . T
  . . * * * * * S * * * * * * . . . .
  . . . * * * * * * * * * * * . . . .
    . . . * * * * * * * * * . . . . .
      . . . . * * * * * . . . . . .
        . . . . . . . . . . . . .
          . . . . . . . . . . .

  * = 已探索节点（浪费的计算！）

  对于跨大陆路线（例如纽约到洛杉矶）：
    - 美国道路网络有 ~3000 万节点
    - Dijkstra 可能探索 ~1500 万节点
    - 在现代硬件上需要 5-30 秒
    - 对于消费级产品来说太慢了
```

### 4.2 A\* 算法

通过使用**启发函数**引导搜索朝向目标，改进了 Dijkstra。

```
伪代码：A* 算法

  function a_star(graph, source, target):
      g_score = {v: INF for v in graph.nodes}
      g_score[source] = 0
      f_score = {v: INF for v in graph.nodes}
      f_score[source] = heuristic(source, target)
      prev = {}
      open_set = MinPriorityQueue()  // 按 f_score 排序
      open_set.insert(source, f_score[source])

      while open_set is not empty:
          u, f = open_set.extract_min()

          if u == target:
              return reconstruct_path(prev, target), g_score[target]

          for (v, weight) in graph.neighbors(u):
              tentative_g = g_score[u] + weight
              if tentative_g < g_score[v]:
                  g_score[v] = tentative_g
                  f_score[v] = tentative_g + heuristic(v, target)
                  prev[v] = u
                  open_set.insert(v, f_score[v])

      return null

  启发函数（必须是可接受的 = 永不高估）：

  function heuristic(node, target):
      // Haversine 距离 / 最大可能速度
      straight_line_dist = haversine(node.lat, node.lng,
                                      target.lat, target.lng)
      max_speed = 130 km/h  // 最快道路速度
      return straight_line_dist / max_speed
```

```
A* 探索模式（源 = S，目标 = T）：

  优先向目标方向探索：

                        . . . . . .
          . . .       . . * * * * . .
        . . . .     . * * * * * * . .
      . . * * .   . * * * * * * . . . T
    . . * * * . . * * * * * * . . .
  . . * * * S * * * * * * * . . .
    . . * * * * * * * * . . .
      . . * * * * * . . .
        . . . . . . .

  A* 通常比 Dijkstra 探索少 2-5 倍的节点。
  但对于纽约 -> 洛杉矶，仍然探索数百万节点。
  查询时间：1-5 秒。仍然太慢！
```

### 4.3 Contraction Hierarchies (CH)

**使 Google Maps 成为可能的算法。** Contraction Hierarchies 是一种基于预处理的加速技术，使查询比 Dijkstra 快 1000-3000 倍。

#### 4.3.1 核心思想

并非所有节点同等重要。高速公路立交比住宅死胡同更重要。CH 利用了这种层次结构。

#### 4.3.2 预处理阶段

```
Contraction Hierarchies：节点排序和收缩

  步骤 1：按"重要性"对所有节点排序
          （启发式：边差异、已删除邻居等）

  步骤 2：从最不重要到最重要收缩节点

  收缩节点 v：
    - 对于 v 的每对邻居 (u, w)：
      - 如果最短路径 u->w 经过 v：
        - 添加"快捷边" u->w，权重 = w(u,v) + w(v,w)
    - 标记 v 为已收缩

  示例：

  收缩节点 B 之前：

    A ──(3)──► B ──(2)──► C
                │
              (5)
                │
                ▼
                D

  A->B->C 是最短的 A->C 路径吗？如果是，添加快捷边：

    A ──(3)──► B ──(2)──► C       A ──────(5)──────► C
                │                  （已添加快捷边）
              (5)
                │
                ▼
                D

  收缩所有低重要性节点后：

  原始图：                         收缩图：

  a─b─c─d─e─f─g                    a─b─c─d─e─f─g
  │ │ │ │ │ │ │                          │     │
  h─i─j─k─l─m─n      ──────►           H─────M
  │ │ │ │ │ │ │                          │     │
  o─p─q─r─s─t─u                    o─p─q─r─s─t─u

  （H、M 是带有快捷边的高速公路节点
   连接图的远距离部分）
```

#### 4.3.3 查询阶段

```
CH 查询：在层次图上的双向搜索

  关键规则：只遍历层次结构中向上的边。

  从源 S 正向搜索：只去更重要的节点
  从目标 T 反向搜索：只去更重要的节点
  它们在中间某个高重要性节点相遇。

          重要性
            ▲
            │     高速公路     高速公路
            │    立交          立交
            │       ╱ ╲         ╱ ╲
            │     ╱     ╲     ╱     ╲
            │   ╱         ╲ ╱         ╲
            │  干线      干线       干线
            │  ╱  ╲        ╱ ╲       ╱  ╲
            │ 本地 本地 本地 本地 本地 本地
            │  S                              T
            └──────────────────────────────────────►
                        地理位置

  正向搜索（从 S，向上）：
    S → 本地 → 干线 → 高速公路立交

  反向搜索（从 T，向上）：
    T → 本地 → 干线 → 高速公路立交

  交汇点：两个搜索都到达高速公路级节点
  总探索节点数：~500-2000（对比 Dijkstra 的数百万！）

伪代码：

  function ch_query(source, target):
      // 正向 Dijkstra（仅向上边）
      dist_fwd = dijkstra_upward(source)

      // 反向 Dijkstra（仅反向图中的向上边）
      dist_bwd = dijkstra_upward_reverse(target)

      // 找到总距离最小的交汇节点
      best = INF
      meeting = null
      for each node v explored by both searches:
          if dist_fwd[v] + dist_bwd[v] < best:
              best = dist_fwd[v] + dist_bwd[v]
              meeting = v

      // 展开快捷边获取完整路径
      return unpack_path(source, meeting, target), best
```

#### 4.3.4 性能比较

```
CH 在美国道路网络上的性能（~2400万节点，~5800万条边）：

  预处理：
    节点排序：                    ~10 分钟
    收缩：                        ~5 分钟
    总预处理时间：                ~15 分钟
    添加的快捷边：                ~3000万（约原始的 50%）
    CH 中的总边数：               ~8800万

  查询：
    平均探索节点数：              ~800
    平均查询时间：                ~0.3 ms
    相比 Dijkstra 的加速：        ~3,000x
    相比 A* 的加速：              ~500x

  内存：
    原始图：                      ~1.5 GB
    CH 叠加层（快捷边 + 排序）：  ~1 GB
    总计：                        ~2.5 GB
```

### 4.4 ALT 算法（A\* + Landmarks + Triangle Inequality）

一种替代加速技术，实现更简单且比 CH 更好地支持动态边权重。

```
ALT 算法：

  预处理：
    1. 选择 ~16-32 个分布在图中的 "landmark" 节点
    2. 计算所有节点到所有 landmark 的最短距离
       （以及所有 landmark 到所有节点的最短距离）
    3. 将这些距离存储在查找表中

  查询：
    使用三角不等式计算更紧的下界：

    对于 landmark L：
      dist(v, t) >= |dist(v, L) - dist(t, L)|    （三角不等式）

    heuristic(v, t) = 对所有 landmark L 取最大值：
      |dist(v, L) - dist(t, L)|

    此启发式比 Haversine 距离紧得多，
    因此 A* 探索的节点少得多。

  性能：
    预处理: O(k * (V + E) * log V)  其中 k = landmark 数量
    查询: 比普通 A* 加速 ~10-50 倍
    不如 CH 快，但支持动态权重！

  内存：
    Landmark 距离: 2 * k * V * 4 字节
    对于 k=16, V=30M: 2 * 16 * 30M * 4 = 3.84 GB
```

### 4.5 算法比较表

| 属性                   | Dijkstra | A\*      | CH                 | ALT        |
| ---------------------- | -------- | -------- | ------------------ | ---------- |
| **预处理**             | 无       | 无       | 15-30 分钟         | 30-60 分钟 |
| **查询时间（美国）**   | 3-10 秒  | 0.5-2 秒 | 0.1-1 ms           | 10-50 ms   |
| **探索节点数**         | ~1500万  | ~300万   | ~500-2000          | ~5万-20万  |
| **相比 Dijkstra 加速** | 1x       | 3-5x     | 1000-3000x         | 50-200x    |
| **动态权重**           | 是       | 是       | 否（需重新预处理） | 部分       |
| **空间开销**           | O(V)     | O(V)     | O(V + E')          | O(k \* V)  |
| **实现复杂度**         | 简单     | 简单     | 复杂               | 中等       |
| **生产环境使用**       | 很少     | 小图     | Google, Apple      | 部分提供商 |
| **转弯限制**           | 容易     | 容易     | 复杂               | 容易       |
| **多标准**             | 容易     | 容易     | 需要单独的 CH      | 中等       |

---

## 5. 实时交通

### 5.1 交通数据来源

```
交通数据来源及其特征：

┌──────────────────────┬───────────────┬────────────────┬──────────────┐
│ 来源                 │ 覆盖范围      │ 延迟           │ 准确性       │
├──────────────────────┼───────────────┼────────────────┼──────────────┤
│ GPS 轨迹（手机）     │ 优秀          │ 实时（3秒）    │ 高           │
│ 联网车辆             │ 增长中        │ 实时           │ 非常高       │
│ 道路传感器/线圈      │ 有限          │ 实时           │ 非常高       │
│ 交通摄像头           │ 仅城市        │ 近实时         │ 高           │
│ 历史模式             │ 完整          │ 不适用         │ 中等         │
│ 事件信息流           │ 补充性        │ 分钟级         │ 可变         │
│ Waze 用户报告        │ 良好          │ 实时           │ 中等         │
└──────────────────────┴───────────────┴────────────────┴──────────────┘

主要来源：来自运行 Google Maps、Waze、
  Android 位置服务的手机的 GPS 轨迹。这让 Google 获得了
  来自数亿设备的数据。
```

### 5.2 交通数据管线

```html preview title="2 交通数据管线"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>2 交通数据管线</title>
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
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>2 交通数据管线</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1004" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="16-google-maps-2-2-title 16-google-maps-2-2-desc">
        <title id="16-google-maps-2-2-title">2 交通数据管线</title>
        <desc id="16-google-maps-2-2-desc">5.2 交通数据管线：Architecture图，展示 500M+ Mobile Devices (GPS updates: lat, lng, speed, heading every 3s), Ingestion Gateway (Load Balancer), Kafka Cluster (Raw GPS partitioned by geohash), Flink / Spark (Region 1) Map Match, Ag</desc>
        <defs>
          <pattern id="16-google-maps-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="16-google-maps-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="16-google-maps-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="16-google-maps-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="16-google-maps-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#16-google-maps-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 478,132 V 149 Q 478,152 481,152 H 481 Q 484,152 484,155 V 196" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 488,264 V 276 Q 488,284 480,284 H 480 Q 472,284 472,292 V 328" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 441,396 V 408 Q 441,416 433,416 H 234 Q 226,416 226,424 V 492" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 492,396 V 424 Q 492,432 484,432 H 476 Q 468,432 468,440 V 492" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 543,396 V 440 Q 543,448 551,448 H 722 Q 730,448 730,456 V 492" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-2-2-arrow)"/>
        <path class="dd-line-accent" d="M 230,560 V 572 Q 230,580 238,580 H 414 Q 422,580 422,588 V 656" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#16-google-maps-2-2-arrow-accent)"/>
        <path class="dd-line-muted" d="M 481,560 V 593 Q 481,596 478,596 H 478 Q 475,596 475,599 V 656" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 734,560 V 604 Q 734,612 726,612 H 536 Q 528,612 528,620 V 656" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 427,756 V 768 Q 427,776 419,776 H 260 Q 252,776 252,784 V 852" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 480,756 V 784 Q 480,792 472,792 H 470 Q 462,792 462,800 V 852" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-2-2-arrow)"/>
        <path class="dd-line-muted" d="M 533,756 V 800 Q 533,808 541,808 H 682 Q 690,808 690,816 V 852" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-2-2-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 230,560 V 572 Q 230,580 238,580 H 414 Q 422,580 422,588 V 656"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: 500M+ Mobile Devices">
          <rect class="dd-mask" x="376" y="48" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="376" y="48" width="204" height="84" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="384" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="400" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="478" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">500M+ Mobile Devices</text>
          <text class="dd-txt-muted" x="478" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(GPS updates: lat, lng, speed,</text>
          <text class="dd-txt-muted" x="478" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">heading every 3s)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Ingestion Gateway">
          <rect class="dd-mask" x="400" y="196" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="400" y="196" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="408" y="202" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="424" y="211" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="480" y="233" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Ingestion Gateway</text>
          <text class="dd-txt-muted" x="480" y="251" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Load Balancer)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Kafka Cluster">
          <rect class="dd-mask" x="372" y="328" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="328" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="334" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="398" y="343" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="480" y="365" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka Cluster</text>
          <text class="dd-txt-muted" x="480" y="383" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Raw GPS partitioned by geohash)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Flink / Spark (Region 1), Flink / Spark (Region 2), Flink / Spark (Regi">
          <rect class="dd-mask" x="120" y="492" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="120" y="492" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="128" y="498" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="142" y="507" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="226" y="529" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Flink / Spark (Region 1)</text>
          <text class="dd-txt-muted" x="226" y="547" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Map Match, Aggregate, Classify</text>
          <rect class="dd-mask" x="372" y="492" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="372" y="492" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="380" y="498" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="394" y="507" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="478" y="529" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Flink / Spark (Region 2)</text>
          <text class="dd-txt-muted" x="478" y="547" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Map Match, Aggregate, Classify</text>
          <rect class="dd-mask" x="624" y="492" width="212" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="624" y="492" width="212" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="632" y="498" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="646" y="507" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="730" y="529" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Flink / Spark (Region N)</text>
          <text class="dd-txt-muted" x="730" y="547" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Map Match, Aggregate, Classify</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Traffic State Store (Redis Cluster)">
          <rect class="dd-mask" x="368" y="656" width="224" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="368" y="656" width="224" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="376" y="662" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="394" y="671" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="480" y="695" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Traffic State Store (Redis</text>
          <text class="dd-txt-ink" x="480" y="710" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cluster)</text>
          <text class="dd-txt-muted" x="480" y="728" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">key: segment_id -&gt; speed,</text>
          <text class="dd-txt-muted" x="480" y="741" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">confidence, timestamp</text>
          <text class="dd-wm-accent" x="584" y="750" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Routing Service, Traffic Tile Renderer, Traffic History Store">
          <rect class="dd-mask" x="176" y="852" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="176" y="852" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="184" y="858" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="198" y="867" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="252" y="889" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Routing Service</text>
          <text class="dd-txt-muted" x="252" y="907" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(weight update)</text>
          <rect class="dd-mask" x="368" y="852" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="852" width="188" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="858" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="867" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="462" y="889" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Traffic Tile Renderer</text>
          <text class="dd-txt-muted" x="462" y="907" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(colors)</text>
          <rect class="dd-mask" x="596" y="852" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="596" y="852" width="188" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="604" y="858" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="622" y="867" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="690" y="889" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Traffic History Store</text>
          <text class="dd-txt-muted" x="690" y="907" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(HDFS)</text>
        </g>
        <line class="dd-rule" x1="40" y1="952" x2="920" y2="952" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="968" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="980" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="988" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="980" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="988" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="980" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="988" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="980" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="988" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### 5.3 Map Matching

原始 GPS 轨迹必须"吸附"到道路网络上（map matching）。

```
Map Matching 问题：

  原始 GPS 点（有噪声）：      匹配到道路段：

       *                              ═══════════
    *     *                          ║
       *                             ║
         *    *                      ╚══════════
            *
         *                           道路段现在
       *                             有了速度数据！
    *

  算法：基于隐马尔可夫模型 (HMM) 的 map matching
  - 状态：道路段
  - 观测：GPS 点
  - 转移概率：道路连通性
  - 发射概率：GPS 点到道路的距离
  - 使用 Viterbi 算法求解
```

### 5.4 速度剖面和交通分类

```
道路段的速度剖面：

  速度 (km/h)
  80 ┤
     │     ████                               ████
  60 ┤   ██    ██                           ██    ██
     │  █        █                         █        █
  40 ┤ █          █         ████          █          █
     │█            █      ██    ██       █
  20 ┤              █   ██        ██    █
     │               ███            ███
   0 ┤─────────────────────────────────────────────────
     0  2  4  6  8  10 12 14 16 18 20 22 24
                     一天中的小时

  早高峰：7-9 AM（速度降至 15 km/h）
  晚高峰：5-7 PM（速度降至 20 km/h）
  自由流：10 PM - 6 AM（80 km/h）

交通分类：

  ┌─────────────────────────────────────────────────────┐
  │ 分类           │ 速度比*        │ 颜色   │ 代码   │
  ├─────────────────────────────────────────────────────┤
  │ 自由流         │ > 0.75         │ 绿色   │ 0      │
  │ 中等           │ 0.50 - 0.75    │ 黄色   │ 1      │
  │ 缓慢           │ 0.25 - 0.50    │ 橙色   │ 2      │
  │ 拥堵           │ < 0.25         │ 红色   │ 3      │
  │ 关闭/封锁      │ 0              │ 黑色   │ 4      │
  └─────────────────────────────────────────────────────┘

  * 速度比 = 当前速度 / 自由流速度
```

### 5.5 将交通整合到路由中

```
实时交通 + 路由整合：

  静态边权重（无交通）：
    weight(u, v) = distance(u, v) / speed_limit(u, v)

  动态边权重（有交通）：
    weight(u, v) = distance(u, v) / current_speed(u, v)

  时间相关路由：
    当路线需要 2 小时时，目的地的交通应预测为
    2 小时后的情况，而非当前交通。

    weight(u, v, departure_time) =
      distance(u, v) / predicted_speed(u, v, departure_time)

  带交通的 CH：
    选项 1: Customizable CH (CCH)
      - 预处理 CH 拓扑一次
      - 当交通变化时快速更新边权重（~1 秒）
      - 每 60 秒重新运行度量更新

    选项 2: CH + 交通走廊
      - 忽略交通运行 CH 查询（快速，~1ms）
      - 获取候选路径
      - 用实时交通重新加权候选路径
      - 选择最佳路径

    选项 3: Time-dependent CH (TCH)
      - 最复杂，支持适当的时间相关路由
      - 边权重是出发时间的函数，而非常数
```

---

## 6. 高层架构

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
      max-width: 1044px;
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
    svg { display: block; width: 100%; min-width: 1044px; }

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
    <h1>高层架构</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1044 1536" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="16-google-maps-3-3-title 16-google-maps-3-3-desc">
        <title id="16-google-maps-3-3-title">高层架构</title>
        <desc id="16-google-maps-3-3-desc">6. 高层架构：Architecture图，展示 Mobile App, Web App, Embed iFrame, Maps SDK (3rd party) 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="16-google-maps-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="16-google-maps-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="16-google-maps-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="16-google-maps-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="16-google-maps-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#16-google-maps-3-3-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="112" y="48" width="824" height="108" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="124" y="52" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="150" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">CLIENTS</text>
        <path class="dd-line-muted" d="M 204,140 V 168 Q 204,176 212,176 H 422 Q 430,176 430,184 V 388" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 408,140 V 184 Q 408,192 416,192 H 424 a 6,6 0 0,1 12,0 H 466 Q 474,192 474,200 V 388" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 589,140 V 200 Q 589,208 581,208 H 526 Q 518,208 518,216 V 388" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 802,140 V 216 Q 802,224 794,224 H 570 Q 562,224 562,232 V 388" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 496,488 V 516 Q 496,524 488,524 H 400 Q 392,524 392,532 V 640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-accent" d="M 239,140 V 232 Q 239,240 247,240 H 424 a 6,6 0 0,1 12,0 H 468 a 6,6 0 0,1 12,0 H 512 a 6,6 0 0,1 12,0 H 556 a 6,6 0 0,1 12,0 H 703 Q 711,240 711,248 V 404" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#16-google-maps-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 443,140 V 248 Q 443,256 451,256 H 468 a 6,6 0 0,1 12,0 H 512 a 6,6 0 0,1 12,0 H 556 a 6,6 0 0,1 12,0 H 705 a 6,6 0 0,1 12,0 H 744 Q 752,256 752,264 V 404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 635,140 V 264 Q 635,272 643,272 H 705 a 6,6 0 0,1 12,0 H 746 a 6,6 0 0,1 12,0 H 784 Q 792,272 792,280 V 404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 858,140 V 280 Q 858,288 850,288 H 841 Q 833,288 833,296 V 404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 169,140 V 296 Q 169,304 177,304 H 215 Q 223,304 223,312 V 404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 373,140 V 312 Q 373,320 365,320 H 281 Q 273,320 273,328 V 404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 738,468 V 532 Q 738,540 730,540 H 648 Q 640,540 640,548 V 640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 644,704 V 732 Q 644,740 636,740 H 516 Q 508,740 508,748 V 840" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 806,468 V 548 Q 806,556 814,556 H 872 Q 880,556 880,564 V 640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 884,704 V 748 Q 884,756 876,756 H 784 Q 776,756 776,764 V 840" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 248,472 V 564 Q 248,572 240,572 H 180 Q 172,572 172,580 V 640" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 176,704 V 764 Q 176,772 184,772 H 246 Q 254,772 254,780 V 840" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 780,908 V 936 Q 780,944 772,944 H 532 Q 524,944 524,952 V 1012" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 499,1076 V 1104 Q 499,1112 491,1112 H 286 Q 278,1112 278,1120 V 1212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 534,1076 V 1125 Q 534,1128 531,1128 H 531 Q 528,1128 528,1131 V 1212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 569,1076 V 1136 Q 569,1144 577,1144 H 762 Q 770,1144 770,1152 V 1212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 514,1280 V 1308 Q 514,1316 522,1316 H 523 Q 531,1316 531,1324 V 1384" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-3-3-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 239,140 V 232 Q 239,240 247,240 H 424 a 6,6 0 0,1 12,0 H 468 a 6,6 0 0,1 12,0 H 512 a 6,6 0 0,1 12,0 H 556 a 6,6 0 0,1 12,0 H 703 Q 711,240 711,248 V 404"/>
        <rect class="dd-mask" x="400" y="576" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="434" y="585" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CACHE MISS</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Mobile App, Web App, Embed iFrame">
          <rect class="dd-mask" x="128" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="128" y="76" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="136" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="152" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="204" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Mobile App</text>
          <rect class="dd-mask" x="332" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="332" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="340" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="356" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="408" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Web App</text>
          <rect class="dd-mask" x="536" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="536" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="544" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="558" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="612" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Embed iFrame</text>
          <rect class="dd-mask" x="740" y="76" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="740" y="76" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="748" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="762" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="830" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Maps SDK (3rd party)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: CDN (Tile Serving - Cloudflare / Fastly / Akama…, API Gateway (REST / g">
          <rect class="dd-mask" x="380" y="388" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="380" y="388" width="232" height="100" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="388" y="394" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="406" y="403" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="496" y="427" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CDN (Tile Serving -</text>
          <text class="dd-txt-ink" x="496" y="442" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cloudflare / Fastly / Akama…</text>
          <text class="dd-txt-muted" x="496" y="460" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Serves 99%+ of tile requests from</text>
          <text class="dd-txt-muted" x="496" y="473" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">edge</text>
          <rect class="dd-mask" x="664" y="404" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="664" y="404" width="216" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="672" y="410" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="688" y="419" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="772" y="447" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway (REST / gRPC)</text>
          <text class="dd-wm-accent" x="872" y="462" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="168" y="404" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="168" y="404" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="176" y="410" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="192" y="419" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="248" y="442" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">WebSocket Gateway</text>
          <text class="dd-txt-ink" x="248" y="457" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(navigation)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Tile Origin Server, Search / Geocoding Service, Routing Service">
          <rect class="dd-mask" x="308" y="640" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="308" y="640" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="316" y="646" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="330" y="655" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="392" y="683" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Tile Origin Server</text>
          <rect class="dd-mask" x="528" y="640" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="528" y="640" width="224" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="536" y="646" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="550" y="655" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="640" y="683" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Search / Geocoding Service</text>
          <rect class="dd-mask" x="804" y="640" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="804" y="640" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="812" y="646" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="826" y="655" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="880" y="683" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Routing Service</text>
          <rect class="dd-mask" x="88" y="640" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="640" width="168" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="646" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="655" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="172" y="683" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Navigation Service</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Places DB (Elasticsearch), Graph Store (in-memory CH graph), Session St">
          <rect class="dd-mask" x="400" y="840" width="216" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="400" y="840" width="216" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="408" y="846" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="422" y="855" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="508" y="883" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Places DB (Elasticsearch)</text>
          <rect class="dd-mask" x="668" y="840" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="668" y="840" width="216" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="676" y="846" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="694" y="855" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="776" y="878" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Graph Store (in-memory CH</text>
          <text class="dd-txt-ink" x="776" y="893" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">graph)</text>
          <rect class="dd-mask" x="160" y="840" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="160" y="840" width="188" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="168" y="846" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="186" y="855" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="254" y="883" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Session Store (Redis)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Traffic Service">
          <rect class="dd-mask" x="448" y="1012" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="448" y="1012" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="456" y="1018" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="470" y="1027" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="524" y="1055" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Traffic Service</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Traffic Redis (live), Traffic Pipeline (Kafka + Flink), ETA ML Model Se">
          <rect class="dd-mask" x="184" y="1212" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="184" y="1212" width="180" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="192" y="1218" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="210" y="1227" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="274" y="1255" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Traffic Redis (live)</text>
          <rect class="dd-mask" x="416" y="1212" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="416" y="1212" width="216" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="424" y="1218" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="442" y="1227" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="524" y="1250" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Traffic Pipeline (Kafka +</text>
          <text class="dd-txt-ink" x="524" y="1265" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Flink)</text>
          <rect class="dd-mask" x="684" y="1212" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="684" y="1212" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="692" y="1218" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="706" y="1227" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="774" y="1255" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ETA ML Model Service</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: GPS Data Ingest (from devices)">
          <rect class="dd-mask" x="428" y="1384" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="428" y="1384" width="188" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="436" y="1390" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="450" y="1399" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="522" y="1422" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">GPS Data Ingest (from</text>
          <text class="dd-txt-ink" x="522" y="1437" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">devices)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1484" x2="1004" y2="1484" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1500" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="1512" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1520" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-backend" x="150" y="1512" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1520" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="1512" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1520" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="385" y="1512" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="1520" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### 6.1 服务职责

| 服务         | 职责                                           |
| ------------ | ---------------------------------------------- |
| **瓦片服务** | 提供预渲染地图瓦片，缓存未命中时生成自定义瓦片 |
| **搜索服务** | 正向/反向 geocoding、地点搜索、自动补全        |
| **路由服务** | 使用 CH 算法计算最短/最快路径                  |
| **导航服务** | 管理活跃导航会话，推送重新路由更新             |
| **交通服务** | 聚合 GPS 数据，计算每条道路段的实时速度        |
| **ETA 服务** | 基于 ML 的 ETA 预测，结合交通 + 历史数据       |

---

## 7. ETA 预测

### 7.1 ETA 计算方法

```
方法 1：简单（距离 / 限速）
  ──────────────────────────────────────
  ETA = sum of (段距离 / 段限速)

  问题：完全忽略交通。在高峰时段非常不准确。
  准确率：~40% 在实际时间的 10% 以内

方法 2：带实时交通的图遍历
  ──────────────────────────────────────────
  ETA = sum of (段距离 / 段当前速度)

  更好：使用实时交通数据。
  问题：假设交通是静态的。2 小时的行程在终点
           遇到的交通与起点不同。
  准确率：~70% 在实际时间的 10% 以内

方法 3：时间相关的图遍历
  ──────────────────────────────────────────
  对于路线上的每个段：
    departure_time = start_time + 累计行驶时间
    speed = predicted_speed(段, departure_time)
    segment_time = 段距离 / speed

  更好：考虑了行程中交通的变化。
  准确率：~80% 在实际时间的 10% 以内

方法 4：基于 ML 的 ETA（Google 的 DeepMind 方法）
  ──────────────────────────────────────────────────
  特征：
    - 路线几何形状（道路段序列）
    - 一天中的时间、星期几
    - 每段当前交通状态
    - 每段历史交通模式
    - 天气条件
    - 特殊事件（体育赛事、音乐会、节假日）
    - 道路封闭 / 施工
    - 段级特征（道路等级、车道、信号灯）

  模型架构：
    - 道路网络上的图神经网络 (GNN)
    - 路线序列上的 Transformer/attention
    - 输出：预测行驶时间 + 置信区间

  训练数据：
    - 数十亿已完成行程及其实际行驶时间
    - 来自 GPS 轨迹的段级时间戳

  准确率：~95% 在实际时间的 10% 以内
```

### 7.2 ETA 置信区间

```
带置信度的 ETA 预测：

  路线：家 → 办公室（正常 35 分钟）

  时间：8:15 AM（早高峰）

  预测 ETA：        42 分钟
  80% 置信度：     [38 分钟, 48 分钟]
  95% 置信度：     [35 分钟, 55 分钟]

  增加不确定性的因素：
    - 事故多发走廊（方差大）
    - 施工区域（延误不可预测）
    - 天气事件逼近
    - 特殊活动即将结束（附近有体育场）

  向用户显示：
    "此时通常 38-48 分钟"
    "预计 9:00 AM 到达"（使用第 80 百分位）
```

---

## 8. 搜索 / Geocoding

### 8.1 正向 Geocoding

```
正向 Geocoding：文本 → (lat, lng)

  输入：  "Eiffel Tower"
  输出：  { lat: 48.8584, lng: 2.2945, type: "landmark" }

  输入：  "1600 Amphitheatre Parkway, Mountain View, CA"
  输出：  { lat: 37.4220, lng: -122.0841, type: "address" }

  管线：
    ┌───────────┐     ┌──────────┐     ┌──────────┐     ┌──────────┐
    │  查询     │────►│  文本    │────►│  候选    │────►│  排序    │
    │  "Eiffel  │     │  解析    │     │  生成    │     │  & 评分  │
    │   Tower"  │     │  & 归一  │     │  (ES/Lucene│    │  (ML 模型│
    └───────────┘     └──────────┘     │  + 空间) │     │  + 地理  │
                                       └──────────┘     │  上下文) │
                                                        └──────────┘
  文本解析：
    - 归一化：小写、去除重音、展开缩写
    - 分词："1600 Amphitheatre Pkwy" → [1600, amphitheatre, parkway]
    - 分类：是地址、地点名称还是类别？

  候选生成：
    - Elasticsearch 中对地点名称的全文搜索
    - 地址解析 + 街道级查找
    - 拼写纠错的模糊匹配（Levenshtein 距离）

  排序：
    - 文本匹配的相关性分数
    - 与用户当前位置的距离
    - 地点的流行度/重要性
    - 用户的搜索历史和偏好
```

### 8.2 反向 Geocoding

```
反向 Geocoding：(lat, lng) → 地址/地点

  输入：  { lat: 48.8584, lng: 2.2945 }
  输出：  "Champ de Mars, 5 Avenue Anatole France, 75007 Paris, France"

  算法：
    1. 找到离该点最近的道路段（空间索引）
    2. 沿道路段插值门牌号
    3. 查找行政区划（城市、州、国家）
    4. 按当地惯例格式化

  空间索引：R-tree 或 S2 geometry cells
    - O(log N) 查找最近道路段
    - 预建索引适合内存
```

### 8.3 带自动补全的地点搜索

```
自动补全架构：

  用户输入："star"

  客户端：
    防抖 100ms → 发送查询

  服务端：
    ┌──────────────┐
    │  Trie 索引    │  "star" → [starbucks, star pizza, starlight cafe, ...]
    │  （内存中）   │
    └──────┬───────┘
           │ 候选项
           ▼
    ┌──────────────┐
    │  地理过滤    │  按用户视口/位置过滤
    │  (S2 cells)  │  移除 > 50km 的结果
    └──────┬───────┘
           │ 已过滤
           ▼
    ┌──────────────┐
    │  排序 & 评分 │  组合: text_relevance * 0.3
    │              │        + popularity * 0.3
    │              │        + proximity * 0.2
    │              │        + personal * 0.2
    └──────┬───────┘
           │ 前 5-10 个
           ▼
    返回客户端

  响应时间目标：< 50ms
  每次击键更新（防抖后）

  数据结构：
    - Trie：用于地点名称的前缀匹配
    - Elasticsearch：用于模糊/容错搜索
    - S2 cell 索引：用于地理空间过滤
    - Redis：用于缓存每个区域的热门查询
```

---

## 9. 数据模型

### 9.1 核心表

```sql
-- 地图瓦片元数据（瓦片存储在对象存储中）
CREATE TABLE map_tiles (
    zoom_level   SMALLINT     NOT NULL,
    tile_x       INT          NOT NULL,
    tile_y       INT          NOT NULL,
    tile_style   VARCHAR(32)  NOT NULL,  -- 'standard', 'satellite', 'terrain'
    tile_format  VARCHAR(8)   NOT NULL,  -- 'pbf' (矢量), 'png' (光栅)
    storage_url  VARCHAR(256) NOT NULL,
    size_bytes   INT          NOT NULL,
    created_at   TIMESTAMP    NOT NULL,
    updated_at   TIMESTAMP    NOT NULL,
    etag         VARCHAR(64)  NOT NULL,  -- 用于缓存失效
    PRIMARY KEY (zoom_level, tile_x, tile_y, tile_style)
);

-- 道路段（图中的边）
CREATE TABLE road_segments (
    segment_id      BIGINT       PRIMARY KEY,
    source_node_id  BIGINT       NOT NULL REFERENCES intersections(node_id),
    target_node_id  BIGINT       NOT NULL REFERENCES intersections(node_id),
    road_name       VARCHAR(256),
    road_class      SMALLINT     NOT NULL,  -- 0=高速公路, ..., 7=小路
    distance_m      INT          NOT NULL,
    speed_limit_kph SMALLINT     NOT NULL,
    base_travel_sec INT          NOT NULL,
    num_lanes       SMALLINT,
    is_oneway       BOOLEAN      NOT NULL DEFAULT FALSE,
    is_toll         BOOLEAN      NOT NULL DEFAULT FALSE,
    is_tunnel       BOOLEAN      NOT NULL DEFAULT FALSE,
    is_bridge       BOOLEAN      NOT NULL DEFAULT FALSE,
    surface_type    VARCHAR(32),            -- 'paved', 'gravel' 等
    geometry        GEOMETRY(LINESTRING, 4326) NOT NULL,  -- 道路形状
    country_code    CHAR(2)      NOT NULL,
    updated_at      TIMESTAMP    NOT NULL
);
CREATE INDEX idx_segments_source ON road_segments(source_node_id);
CREATE INDEX idx_segments_target ON road_segments(target_node_id);
CREATE INDEX idx_segments_geo ON road_segments USING GIST(geometry);

-- 交叉口（图中的节点）
CREATE TABLE intersections (
    node_id       BIGINT       PRIMARY KEY,
    latitude      DOUBLE PRECISION NOT NULL,
    longitude     DOUBLE PRECISION NOT NULL,
    elevation_m   REAL,
    node_type     SMALLINT     NOT NULL,   -- 0=简单, 1=信号灯, 2=停车标志
    country_code  CHAR(2)      NOT NULL,
    updated_at    TIMESTAMP    NOT NULL
);
CREATE INDEX idx_nodes_geo ON intersections
    USING GIST(ST_SetSRID(ST_MakePoint(longitude, latitude), 4326));

-- 地点 / 兴趣点
CREATE TABLE places (
    place_id       BIGINT       PRIMARY KEY,
    name           VARCHAR(512) NOT NULL,
    category       VARCHAR(128) NOT NULL,   -- 'restaurant', 'gas_station' 等
    latitude       DOUBLE PRECISION NOT NULL,
    longitude      DOUBLE PRECISION NOT NULL,
    address        JSONB,                   -- 结构化地址组件
    phone          VARCHAR(32),
    website        VARCHAR(512),
    rating         REAL,
    review_count   INT          DEFAULT 0,
    hours          JSONB,                   -- 每天营业时间
    price_level    SMALLINT,                -- 1-4 ($-$$$$)
    photos         TEXT[],                  -- 照片存储 URL
    country_code   CHAR(2)      NOT NULL,
    created_at     TIMESTAMP    NOT NULL,
    updated_at     TIMESTAMP    NOT NULL
);
CREATE INDEX idx_places_geo ON places
    USING GIST(ST_SetSRID(ST_MakePoint(longitude, latitude), 4326));
CREATE INDEX idx_places_name ON places USING GIN(to_tsvector('english', name));
CREATE INDEX idx_places_category ON places(category);

-- 交通快照（每条道路段的当前状态）
CREATE TABLE traffic_snapshots (
    segment_id      BIGINT       NOT NULL,
    timestamp       TIMESTAMP    NOT NULL,
    current_speed   SMALLINT     NOT NULL,  -- km/h
    free_flow_speed SMALLINT     NOT NULL,  -- km/h
    confidence      REAL         NOT NULL,  -- 0.0 - 1.0
    traffic_level   SMALLINT     NOT NULL,  -- 0=自由, 1=中等, 2=缓慢, 3=拥堵
    sample_count    INT          NOT NULL,  -- 窗口内的 GPS 样本数
    PRIMARY KEY (segment_id, timestamp)
);
-- 按时间分区以便高效清理
-- 路由只需最新快照；历史数据用于 ML 训练

-- 用户位置历史（匿名化，用于交通 + ML）
CREATE TABLE user_location_pings (
    ping_id         BIGINT       PRIMARY KEY,
    anonymous_id    BIGINT       NOT NULL,  -- 哈希的、轮换 ID
    latitude        DOUBLE PRECISION NOT NULL,
    longitude       DOUBLE PRECISION NOT NULL,
    speed_mps       REAL,                   -- 米/秒
    heading         REAL,                   -- 度 0-360
    accuracy_m      REAL,                   -- GPS 精度
    timestamp       TIMESTAMP    NOT NULL,
    matched_segment BIGINT       REFERENCES road_segments(segment_id)
);
-- 存储在时序数据库中（如 TimescaleDB）或流式处理（Kafka → HDFS）
-- 保留策略：原始数据 30 天，聚合数据永久保留
```

---

## 10. 导航流程

### 10.1 端到端导航序列

```html preview title="1 端到端导航序列"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>1 端到端导航序列</title>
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
    <p class="eyebrow">Sequence · Interviews</p>
    <h1>1 端到端导航序列</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1024" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="16-google-maps-4-4-title 16-google-maps-4-4-desc">
        <title id="16-google-maps-4-4-title">1 端到端导航序列</title>
        <desc id="16-google-maps-4-4-desc">10.1 端到端导航序列：Sequence图，展示 Client (Phone), API / WS Gateway, Routing &amp; Navigation Services 之间的关系与流转。</desc>
        <defs>
          <pattern id="16-google-maps-4-4-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="16-google-maps-4-4-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="16-google-maps-4-4-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="16-google-maps-4-4-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="16-google-maps-4-4-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#16-google-maps-4-4-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="242" y1="108" x2="242" y2="948" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="440" y1="108" x2="440" y2="948" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="654" y1="108" x2="654" y2="948" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <rect class="dd-zone" x="202" y="132" width="492" height="784" rx="4" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <rect class="dd-mask" x="202" y="132" width="44" height="16" rx="2" fill="#f5f5f5" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <text class="dd-txt-muted" x="224" y="143" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.12em">LOOP</text>
        <rect class="dd-zone" x="202" y="164" width="492" height="752" rx="4" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <rect class="dd-mask" x="202" y="164" width="44" height="16" rx="2" fill="#f5f5f5" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <text class="dd-txt-muted" x="224" y="175" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.12em">ALT</text>
        <g data-motion-item data-step="1" aria-label="Step 1: Client to API / WS Gateway">
          <line class="dd-line-link" x1="242" y1="216" x2="440" y2="216" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#16-google-maps-4-4-arrow-link)"/>
          <rect class="dd-mask" x="279" y="197" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="341" y="206" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">1. POST /ROUTE {ORI…</text>
          <line class="dd-line-muted" x1="440" y1="264" x2="654" y2="264" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-4-4-arrow)"/>
          <rect class="dd-mask" x="489" y="245" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="547" y="254" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">2. CALCULATE ROUTE…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Routing &amp; Navigation Services to API / WS Gateway">
          <line class="dd-line-muted" x1="654" y1="312" x2="440" y2="312" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#16-google-maps-4-4-arrow)"/>
          <rect class="dd-mask" x="493" y="293" width="108" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="547" y="302" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">3. ROUTE RESPONSE</text>
          <line class="dd-line-muted" x1="440" y1="360" x2="242" y2="360" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#16-google-maps-4-4-arrow)"/>
          <rect class="dd-mask" x="279" y="341" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="341" y="350" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">4. ROUTE WITH POLYL…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Client to API / WS Gateway">
          <line class="dd-line-link" x1="242" y1="408" x2="440" y2="408" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#16-google-maps-4-4-arrow-link)"/>
          <rect class="dd-mask" x="279" y="389" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="341" y="398" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">6. WS CONNECT /NAVI…</text>
          <line class="dd-line-muted" x1="440" y1="456" x2="654" y2="456" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-4-4-arrow)"/>
          <rect class="dd-mask" x="485" y="437" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="547" y="446" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">7. CREATE NAV SESSI…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Client to API / WS Gateway">
          <line class="dd-line-link" x1="242" y1="504" x2="440" y2="504" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#16-google-maps-4-4-arrow-link)"/>
          <rect class="dd-mask" x="279" y="485" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="341" y="494" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">8. GPS UPDATE {LAT,…</text>
          <line class="dd-line-muted" x1="440" y1="552" x2="654" y2="552" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-4-4-arrow)"/>
          <rect class="dd-mask" x="485" y="533" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="547" y="542" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">9. PROCESS POSITION…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Routing &amp; Navigation Services to API / WS Gateway">
          <line class="dd-line-muted" x1="654" y1="600" x2="440" y2="600" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#16-google-maps-4-4-arrow)"/>
          <rect class="dd-mask" x="485" y="581" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="547" y="590" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NEXT TURN, DISTANCE…</text>
          <line class="dd-line-muted" x1="440" y1="648" x2="242" y2="648" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#16-google-maps-4-4-arrow)"/>
          <rect class="dd-mask" x="279" y="629" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="341" y="638" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">10. NAVIGATION UPDA…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: API / WS Gateway to Routing &amp; Navigation Services">
          <line class="dd-line-muted" x1="440" y1="696" x2="654" y2="696" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-4-4-arrow)"/>
          <rect class="dd-mask" x="485" y="677" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="547" y="686" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">12. RECALCULATE ROU…</text>
          <line class="dd-line-muted" x1="654" y1="744" x2="440" y2="744" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#16-google-maps-4-4-arrow)"/>
          <rect class="dd-mask" x="515" y="725" width="64" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="547" y="734" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NEW ROUTE</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: API / WS Gateway to Client">
          <line class="dd-line-accent" x1="440" y1="792" x2="242" y2="792" stroke="#bf4520" stroke-width="1.4" marker-end="url(#16-google-maps-4-4-arrow-accent)"/>
          <rect class="dd-mask" x="279" y="773" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="341" y="782" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">13. REROUTE PUSH {N…</text>
          <line class="dd-line-link" x1="242" y1="840" x2="440" y2="840" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#16-google-maps-4-4-arrow-link)"/>
          <rect class="dd-mask" x="279" y="821" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="341" y="830" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">14. ARRIVE AT DESTI…</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: API / WS Gateway to Routing &amp; Navigation Services">
          <line class="dd-line-muted" x1="440" y1="888" x2="654" y2="888" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#16-google-maps-4-4-arrow)"/>
          <rect class="dd-mask" x="499" y="869" width="96" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="547" y="878" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">16. END SESSION</text>
        </g>
        <rect class="dd-mask" x="172" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="172" y="32" width="140" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="180" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="198" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="242" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client</text>
        <text class="dd-txt-muted" x="242" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Phone</text>
        <rect class="dd-mask" x="368" y="32" width="144" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="368" y="32" width="144" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="376" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="392" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
        <text class="dd-txt-ink" x="440" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API / WS Gateway</text>
        <rect class="dd-mask" x="568" y="32" width="172" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="568" y="32" width="172" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="576" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="590" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="654" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Routing &amp; Navigation</text>
        <text class="dd-txt-ink" x="654" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Services</text>
        <line class="dd-rule" x1="40" y1="972" x2="920" y2="972" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="988" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="1004" x2="68" y2="1004" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#16-google-maps-4-4-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="1007" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="1004" x2="212" y2="1004" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#16-google-maps-4-4-arrow)"/>
        <text class="dd-txt-muted" x="220" y="1007" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="1004" x2="352" y2="1004" stroke="#bf4520" stroke-width="1.4" marker-end="url(#16-google-maps-4-4-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="1007" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

### 10.2 逐向指令生成

```
生成逐向导航指令：

  路线：道路段序列 [S1, S2, S3, ..., Sn]

  对于连续段之间的每个路口：

  1. 计算方位角变化：
     bearing_before = bearing(S_i.last_point, S_i.end_point)
     bearing_after  = bearing(S_{i+1}.start_point, S_{i+1}.second_point)
     angle = normalize(bearing_after - bearing_before)

  2. 分类机动动作：
     ┌──────────────────────────────────────────────┐
     │ 角度范围           │ 机动动作                │
     ├──────────────────────────────────────────────┤
     │ -15° 到 15°        │ 直行                    │
     │ 15° 到 60°         │ 稍右转                  │
     │ 60° 到 120°        │ 右转                    │
     │ 120° 到 170°       │ 急右转                  │
     │ 170° 到 180°       │ 掉头                    │
     │ -60° 到 -15°       │ 稍左转                  │
     │ -120° 到 -60°      │ 左转                    │
     │ -170° 到 -120°     │ 急左转                  │
     └──────────────────────────────────────────────┘

  3. 添加上下文：
     - 路名："右转进入 Main Street"
     - 距离："200 米后右转"
     - 地标："经过加油站后右转"
     - 车道引导："使用右侧两条车道"
     - 高速公路："走 42 号出口上 101 号公路北向"

  4. 语音指令时机：
     - 提前警告：前方 ~1 km（高速公路）或 300m（城市）
     - 准备：前方 ~500m / 150m
     - 指令：前方 ~200m / 50m
     - 确认："继续行驶 3.2 km"
```

### 10.3 偏离路线检测

```
偏离路线检测算法：

  对于每次 GPS 更新：

  1. 将 GPS 点投影到路线折线上
     → 找到路线上最近的点

  2. 计算到路线的垂直距离
     → 如果距离 > 50m：
        confidence_off_route += 1

  3. 检查航向对齐
     → 如果航向与路线方位差 > 45°：
        confidence_off_route += 1

  4. 触发重新路由条件：
     → confidence_off_route >= 连续 3 次更新
     或
     → 单次更新距路线 > 200m

  重新路由决策：
    ┌───────────────────────────────────────────────┐
    │  GPS 位置 ──────── 距路线 85m                 │
    │  航向 ───────────── 偏离路线方位 90°          │
    │  连续未命中 ─────── 3                         │
    │                                               │
    │  决策：重新路由                               │
    │  动作：从当前位置重新计算                     │
    │        到原始目的地                           │
    │  推送：通过 WebSocket 发送新路线              │
    └───────────────────────────────────────────────┘
```

---

## 11. 离线地图

### 11.1 可下载区域架构

```
离线地图下载：

  ┌──────────────────────────────────────────────────────┐
  │  区域选择                                             │
  │                                                      │
  │  用户选择："旧金山湾区"                              │
  │                                                      │
  │  下载包包含：                                        │
  │  ┌─────────────────────────────────────────────┐    │
  │  │  1. 矢量瓦片（缩放 0-17）       ~150 MB    │    │
  │  │  2. 道路图（区域子图）           ~80 MB     │    │
  │  │  3. CH 叠加层（快捷边）          ~40 MB     │    │
  │  │  4. 地点/POI 数据                ~30 MB     │    │
  │  │  5. 地址数据（geocoding）        ~50 MB     │    │
  │  │  6. 搜索索引                     ~20 MB     │    │
  │  │                                             │    │
  │  │  总计：都市区 ~370 MB                       │    │
  │  └─────────────────────────────────────────────┘    │
  │                                                      │
  │  对比参考：                                          │
  │    - 加利福尼亚州：     ~1.5 GB                      │
  │    - 美国：             ~8 GB                        │
  │    - 西欧：             ~6 GB                        │
  │    - 全球：             ~100 GB（仅矢量瓦片）        │
  └──────────────────────────────────────────────────────┘
```

### 11.2 设备端路由

```
设备端路由管线：

  ┌──────────┐    ┌────────────┐    ┌────────────┐    ┌──────────┐
  │  用户    │───►│  设备端    │───►│  设备端    │───►│  逐向    │
  │  输入    │    │  Geocoding │    │  CH 路由器 │    │  导航    │
  │  "家     │    │  （本地    │    │  （本地    │    │  （本地  │
  │  到单位" │    │   索引）   │    │   图）     │    │  引擎）  │
  └──────────┘    └────────────┘    └────────────┘    └──────────┘

  离线时的功能：
    + 地图浏览（缓存/下载的瓦片）
    + 地点搜索（下载的 POI 索引）
    + 路线计算（下载的 CH 图）
    + 逐向导航
    + 地图上的 GPS 跟踪

  离线时的限制：
    - 无实时交通数据
    - 无基于事故的重新路由
    - ETA 仅基于限速
    - 无卫星图像（太大）
    - 过期的营业时间/信息
```

### 11.3 选择性同步策略

```
智能离线下载：

  优先级 1：频繁访问的区域
    - 家和工作地点（自动检测）
    - 频繁行驶的路线
    - 在 Wi-Fi 下自动下载

  优先级 2：即将到来的行程
    - 如果用户有带位置的日历事件
    - 在出行日前一晚下载

  优先级 3：用户选择的区域
    - 为旅行显式下载区域

  更新策略：
    - 差量更新（仅变化的瓦片/段）
    - 频繁使用区域每周更新
    - 其他区域每月更新
    - 通知用户过期数据（> 3 个月）

  存储管理：
    - LRU 淘汰未使用的离线区域
    - 用户选择的区域被固定
    - 可配置存储限制（默认：2 GB）
```

---

## 12. 扩展性

### 12.1 大规模瓦片服务

```
瓦片服务规模：

  峰值瓦片 QPS：         ~3,000,000 QPS
  CDN 缓存命中率：       99.5%+
  源站 QPS：             ~15,000 QPS（0.5% 缓存未命中）

  CDN 架构：
    ┌─────────────────────────────────────────────────────┐
    │  全球 200+ 个 PoP（接入点）                         │
    │                                                     │
    │  每个 PoP：                                         │
    │    - 50-100 台边缘服务器                            │
    │    - 10-50 TB SSD 缓存                              │
    │    - 每个 PoP 处理 10K-50K 瓦片请求/秒              │
    │                                                     │
    │  热门瓦片（缩放 0-12）缓存在所有 PoP               │
    │  区域瓦片（缩放 13-17）缓存在附近 PoP               │
    │  街道级瓦片（缩放 18-20）按需缓存                   │
    └─────────────────────────────────────────────────────┘

  存储：
    - 对象存储 (S3/GCS)：所有预渲染瓦片
    - 边缘 SSD：热门瓦片（每 PoP ~50 TB）
    - 内存 (CDN)：最热门瓦片（每 PoP ~1 TB）
```

### 12.2 路由服务扩展

```
路由服务扩展：

  峰值路由 QPS：         ~60,000 QPS
  平均查询时间：         ~5 ms（CH 查询 + 交通查找 + 路径展开）
  每核查询数：           ~200/秒（CPU 密集型）
  所需核心数：           60,000 / 200 = 最少 300 核
  3 倍余量：             ~900 核 = ~30 台机器（每台 32 核）

  架构：
    ┌──────────────────────────────────────────────────┐
    │  路由服务集群                                     │
    │                                                  │
    │  区域：美国                                      │
    │  ┌──────┐ ┌──────┐ ┌──────┐      ┌──────┐     │
    │  │ RS-1 │ │ RS-2 │ │ RS-3 │ ...  │ RS-N │     │
    │  │      │ │      │ │      │      │      │     │
    │  │ CH   │ │ CH   │ │ CH   │      │ CH   │     │
    │  │graph │ │graph │ │graph │      │graph │     │
    │  │(RAM) │ │(RAM) │ │(RAM) │      │(RAM) │     │
    │  └──────┘ └──────┘ └──────┘      └──────┘     │
    │                                                  │
    │  每个实例：                                      │
    │    - 256 GB RAM（完整美国图 + CH 在内存中）      │
    │    - 32 核                                       │
    │    - 无状态（任何实例处理任何查询）              │
    │    - 启动时从共享存储加载图                      │
    │                                                  │
    │  图更新：                                        │
    │    - 交通权重刷新：每 60 秒                      │
    │    - 道路网络更新：每周滚动部署                  │
    └──────────────────────────────────────────────────┘

  跨区域路由（例如纽约到伦敦）：
    由连接区域边界的覆盖图处理。
    大多数查询是区域内的（99%+）。
```

### 12.3 交通管线扩展

```
大规模交通数据管线：

  输入速率：      ~5000万 GPS 探测/秒（峰值）
  每次探测数据：  ~64 字节 (lat, lng, speed, heading, timestamp, device_id)
  入口流量：      ~3.2 GB/秒 = ~11.5 TB/小时

  ┌──────────────────────────────────────────────────────┐
  │  Kafka 集群                                          │
  │                                                      │
  │  主题：                                              │
  │    raw-gps-pings:    1024 个分区                     │
  │    map-matched:      256 个分区（按地理区域）        │
  │    segment-speeds:   128 个分区                      │
  │                                                      │
  │  Broker：50-100 个（处理 5000万 消息/秒）            │
  │  保留策略：原始 = 2 小时，处理后 = 24 小时           │
  │  副本因子：3                                         │
  └──────────────────────────────────────────────────────┘

  处理 (Apache Flink)：
    ┌──────────────────────────────────────────────────┐
    │  阶段 1：Map Matching（最重）                     │
    │    - 200+ 个并行实例                              │
    │    - 将 GPS 点吸附到道路段                        │
    │    - 输出：(segment_id, speed, timestamp)         │
    │                                                  │
    │  阶段 2：聚合（1 分钟滚动窗口）                   │
    │    - 每段：平均速度、样本数                       │
    │    - 置信度评分                                   │
    │    - 输出：每段的交通快照                         │
    │                                                  │
    │  阶段 3：分类 + 发布                              │
    │    - 自由流 / 缓慢 / 拥堵标签                    │
    │    - 发布到 Redis（供路由服务使用）               │
    │    - 发布到瓦片渲染器（供交通地图使用）           │
    │    - 归档到 HDFS（供 ML 训练使用）               │
    └──────────────────────────────────────────────────┘

  Redis（实时交通存储）：
    - 集群：20-30 个节点
    - 总内存：~200 GB
    - Key 数：~2亿（每条有交通数据的道路段一个）
    - Value：{speed, free_flow_speed, confidence, level, timestamp}
    - TTL：5 分钟（过期数据自动过期）
    - 读 QPS：~50万（来自路由服务实例）
    - 写 QPS：~300万（来自 Flink 输出）
```

---

## 13. 部署架构

```html preview title="部署架构"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>部署架构</title>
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
      max-width: 1256px;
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
    svg { display: block; width: 100%; min-width: 1256px; }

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
    <h1>部署架构</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1256 464" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="16-google-maps-5-5-title 16-google-maps-5-5-desc">
        <title id="16-google-maps-5-5-title">部署架构</title>
        <desc id="16-google-maps-5-5-desc">13. 部署架构：Architecture图，展示 Global CDN (200+ PoPs) Map tiles (vector + raster), static assets, popular routes, Global DNS (GeoDNS) Route users to nearest regional cluster, API Gateway -&gt; Routing (US graph, 30 nodes) | Traf</desc>
        <defs>
          <pattern id="16-google-maps-5-5-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="16-google-maps-5-5-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="16-google-maps-5-5-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="16-google-maps-5-5-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="16-google-maps-5-5-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#16-google-maps-5-5-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="628" y="252" width="264" height="144" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="640" y="256" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="688" y="265" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">REGION: US-EAST</text>
        <rect class="dd-zone" x="636" y="48" width="264" height="144" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="648" y="52" width="96" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="696" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">REGION: EU-WEST</text>
        <rect class="dd-zone" x="352" y="48" width="264" height="144" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="364" y="52" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="404" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">REGION: APAC</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Global CDN (200+ PoPs), API Gateway -&gt; Routing (EU graph, 25 nodes) | T">
          <rect class="dd-mask" x="936" y="84" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="936" y="84" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="944" y="90" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="962" y="99" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="1052" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Global CDN (200+ PoPs)</text>
          <text class="dd-txt-muted" x="1052" y="141" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Map tiles (vector + raster), static</text>
          <text class="dd-txt-muted" x="1052" y="154" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">assets, popular routes</text>
          <rect class="dd-mask" x="652" y="76" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="652" y="76" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="660" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="678" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="768" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway -&gt; Routing (EU</text>
          <text class="dd-txt-ink" x="768" y="130" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">graph, 25 nodes) | Traffic…</text>
          <text class="dd-txt-muted" x="768" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">| Search (ES EU places) | Navigation</text>
          <text class="dd-txt-muted" x="768" y="161" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(WS, 40 nodes) | Tile Origin (S3/GCS)</text>
          <rect class="dd-mask" x="368" y="76" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="368" y="76" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="376" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="394" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="484" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway -&gt; Routing (APAC</text>
          <text class="dd-txt-ink" x="484" y="130" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">graph, 35 nodes) | Traffic…</text>
          <text class="dd-txt-muted" x="484" y="148" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">| Search (ES APAC places) |</text>
          <text class="dd-txt-muted" x="484" y="161" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Navigation (WS, 60 nodes) | Tile Ori…</text>
          <rect class="dd-mask" x="88" y="84" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="84" width="228" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="202" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cross-Region Overlay Graph</text>
          <text class="dd-txt-muted" x="202" y="141" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(~10K boundary nodes replicated to</text>
          <text class="dd-txt-muted" x="202" y="154" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">all regions)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Global DNS (GeoDNS), API Gateway -&gt; Routing (US graph, 30 nodes) | Traf">
          <rect class="dd-mask" x="380" y="288" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="380" y="288" width="212" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="388" y="294" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="404" y="303" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="486" y="327" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Global DNS (GeoDNS)</text>
          <text class="dd-txt-muted" x="486" y="345" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Route users to nearest regional</text>
          <text class="dd-txt-muted" x="486" y="358" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">cluster</text>
          <text class="dd-wm-accent" x="584" y="366" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="644" y="280" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="644" y="280" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="652" y="286" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="670" y="295" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="760" y="319" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway -&gt; Routing (US</text>
          <text class="dd-txt-ink" x="760" y="334" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">graph, 30 nodes) | Traffic…</text>
          <text class="dd-txt-muted" x="760" y="352" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">| Search (ES US places) | Navigation</text>
          <text class="dd-txt-muted" x="760" y="365" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(WS, 50 nodes) | Tile Origin (S3/GCS)</text>
        </g>
        <line class="dd-rule" x1="40" y1="412" x2="1216" y2="412" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="428" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="440" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="448" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-backend" x="150" y="440" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="448" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="265" y="440" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="448" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### 13.1 故障处理

```
故障场景与缓解措施：

  ┌─────────────────────────────────────────────────────────┐
  │ 故障                   │ 缓解措施                       │
  ├─────────────────────────────────────────────────────────┤
  │ CDN PoP 宕机           │ DNS 故障切换到下一个 PoP       │
  │ 路由节点崩溃           │ 负载均衡器绕过                 │
  │ 交通管线延迟           │ 回退到历史数据                 │
  │ WebSocket 断开         │ 客户端自动重连 + 重新同步      │
  │ 图存储损坏             │ 从版本化快照重新加载           │
  │ 区域故障               │ 路由到最近的健康区域           │
  │ GPS 信号丢失           │ 从最后已知位置航位推算         │
  │ 搜索索引过期           │ 提供缓存结果 + 横幅提示       │
  └─────────────────────────────────────────────────────────┘
```

---

## 14. 常见面试追问

### 14.1 多模式路由（驾车 + 公共交通）

```
多模式路由：

  问题："开车到火车站，坐火车进城，
           然后步行到目的地。"

  方法：
    1. 构建组合图：
       - 驾车边（道路网络）
       - 公交边（铁路/公交及其时刻表）
       - 步行边（行人网络）
       - 换乘边（停车场 → 车站，车站 → 街道）

    2. 时间展开图：
       - 公交是时间相关的（列车按时刻表运行）
       - 每个公交站有对应每个发车时间的节点
       - 边权重 = 等待时间 + 行驶时间

    3. 多标准优化：
       - 最小化总时间
       - 最小化换乘次数
       - 最小化步行距离
       - Pareto 最优路线集

  示例结果：
    方案 A：驾车 15 分钟 → BART 22 分钟 → 步行 8 分钟 = 总计 45 分钟
    方案 B：驾车 5 分钟  → 公交 35 分钟  → 步行 3 分钟 = 总计 43 分钟
    方案 C：全程驾车 = 55 分钟（含交通）
```

### 14.2 "避开收费站" / "避开高速公路"

```
路线偏好：

  实现：根据偏好修改边权重。

  "避开收费站"：
    weight(e) = original_weight(e) + (大额惩罚 if e.is_toll)
    // 惩罚 = 等效 30 分钟（使收费站不具吸引力
    // 但如果没有替代方案仍可使用）

  "避开高速公路"：
    weight(e) = original_weight(e) + (大额惩罚 if e.road_class <= 1)

  "最短距离"（vs "最快时间"）：
    weight(e) = e.distance_meters   // 而非行驶时间

  CH 影响：
    - 每种偏好组合需要单独的 CH 预处理
    - 常见做法：为前 ~8 种偏好组合预计算 CH
    - 罕见组合：回退到 A* 或 ALT 算法
```

### 14.3 多途经点路由

```
多站路线优化：

  问题：以最优顺序访问地点 A、B、C、D。

  如果顺序固定（A → B → C → D）：
    简单连接各段路线。
    总时间 = route(A,B) + route(B,C) + route(C,D)

  如果顺序灵活（旅行商问题 TSP）：
    - N <= 10 个站：通过动态规划获得精确解
      O(N^2 * 2^N) -- 对小 N 可行
    - N = 10-25：近似算法
      - 最近邻启发式
      - 2-opt / 3-opt 局部搜索
      - Christofides 算法（1.5 倍最优保证）
    - N > 25：使用 OR-Tools 或类似求解器

  路线矩阵优化：
    1. 计算途经点之间的全配对最短路径
       （N*(N-1)/2 次 CH 查询 -- 非常快）
    2. 在小距离矩阵上求解 TSP
    3. 返回最优排序及各段路线
```

### 14.4 地图数据更新

```
处理地图变更（新道路、封闭）：

  数据更新管线：
    ┌──────────────┐    ┌──────────────┐    ┌──────────────┐
    │  数据来源    │───►│  验证        │───►│  图          │
    │  - 卫星      │    │  & 融合      │    │  更新        │
    │  - Street View│   │  管线        │    │  服务        │
    │  - 用户编辑  │    │              │    │              │
    │  - 政府      │    │  （验证新    │    │  （添加/删除 │
    │    记录      │    │   道路是否   │    │   边和       │
    └──────────────┘    │   真实）     │    │   节点）     │
                        └──────────────┘    └──────┬───────┘
                                                   │
                                        ┌──────────┼──────────┐
                                        ▼          ▼          ▼
                                   ┌─────────┐ ┌─────────┐ ┌─────────┐
                                   │ 重建    │ │ 更新    │ │ 更新    │
                                   │ CH      │ │ 瓦片    │ │ 搜索    │
                                   │ （每周）│ │ （每天）│ │ 索引    │
                                   └─────────┘ └─────────┘ └─────────┘

  紧急变更（道路封闭）：
    - 在交通层将边标记为关闭（权重 = INF）
    - ~1 分钟内生效（不需要 CH 重建）
    - CH 重建在后台每周进行

  新道路：
    - 添加到图中，为受影响区域重建 CH
    - 区域 CH 重建：~2 分钟（非全局重建）
    - 蓝绿部署：旧 CH 在新 CH 构建期间继续服务查询
```

### 14.5 实时位置共享

```
实时位置共享（"分享您的 ETA"）：

  ┌──────────┐        ┌──────────────┐        ┌──────────┐
  │  分享者  │        │  位置        │        │  查看者  │
  │  （司机）│        │  共享服务    │        │  （朋友）│
  └────┬─────┘        └──────┬───────┘        └────┬─────┘
       │                     │                     │
       │  1. 分享行程        │                     │
       │  {trip_id, viewers} │                     │
       │ ───────────────────►│                     │
       │                     │  2. 生成分享链接
       │                     │  3. 通知查看者      │
       │                     │ ───────────────────►│
       │                     │                     │
       │  4. GPS 更新        │                     │
       │  （来自导航会话）   │                     │
       │ ───────────────────►│  5. 转发位置        │
       │                     │  + ETA 更新         │
       │                     │ ───────────────────►│
       │                     │                     │
       │                     │  （每 3-5 秒重复）  │
       │                     │                     │

  隐私考虑：
    - 限时共享（自动过期）
    - 非亲密联系人位置模糊到 ~100m
    - 分享链接使用一次性 token（不可猜测）
    - 分享者可立即撤销访问权限
    - 不为查看者存储位置历史
```

### 14.6 热门路线缓存

```
路线缓存策略：

  观察：许多路线查询是重复的。
    - "家到单位"模式
    - 机场到市中心
    - 旅游路线

  缓存键：(origin_cell, dest_cell, mode, preferences, time_bucket)
    - origin_cell：S2 cell level 14（~150m x 150m）
    - dest_cell：  S2 cell level 14
    - time_bucket：15 分钟窗口（交通变化）

  缓存层次：
    1. 精确路线缓存（Redis，TTL = 5 分钟）
       - 相同起点/终点 cell，相同时间桶
       - 缓存命中率：~15-25%

    2. 路线走廊缓存（Redis，TTL = 15 分钟）
       - 缓存热门起终点对的道路段"走廊"
       - 用当前交通重新加权（快速：~1ms）
       - 缓存命中率：~40-50%

    3. 无缓存：完整 CH 查询（~5ms）

  预估节省：
    在 60K QPS 下，40% 走廊缓存命中时：
    - 24K QPS 使用缓存走廊（每次 1ms）
    - 36K QPS 需要完整 CH 查询（每次 5ms）
    - 有效平均：~3.4ms（vs 无缓存的 5ms）
    - 路由计算减少 32%
```

---

## 15. 成本分析

```
估算月度基础设施成本（数量级）：

  ┌───────────────────────────────────────────────────────────┐
  │ 组件                     │ 规格               │ 月成本    │
  ├───────────────────────────────────────────────────────────┤
  │ CDN（瓦片服务）          │ 峰值 ~3M QPS       │ $500K     │
  │                          │ 每月 5+ PB 出口    │           │
  ├───────────────────────────────────────────────────────────┤
  │ 瓦片存储 (S3/GCS)       │ ~5 PB              │ $100K     │
  ├───────────────────────────────────────────────────────────┤
  │ 路由集群                 │ ~100 x 256GB RAM   │ $200K     │
  │                          │ （全球）           │           │
  ├───────────────────────────────────────────────────────────┤
  │ 交通管线                 │ Kafka (100 broker) │ $300K     │
  │ (Kafka + Flink)          │ Flink (500 核)     │           │
  ├───────────────────────────────────────────────────────────┤
  │ Redis（交通状态）        │ ~200 GB 集群       │ $50K      │
  ├───────────────────────────────────────────────────────────┤
  │ 搜索 (Elasticsearch)    │ 全球 ~50 节点      │ $150K     │
  ├───────────────────────────────────────────────────────────┤
  │ 导航 (WebSocket)        │ 全球 ~150 节点     │ $100K     │
  ├───────────────────────────────────────────────────────────┤
  │ GPS 摄入网关             │ ~5000万 消息/秒    │ $100K     │
  ├───────────────────────────────────────────────────────────┤
  │ ML/ETA 模型服务          │ GPU 集群           │ $200K     │
  ├───────────────────────────────────────────────────────────┤
  │ HDFS / 数据湖            │ ~100 PB（历史）    │ $300K     │
  ├───────────────────────────────────────────────────────────┤
  │ 总计（粗略估算）         │                    │ ~$2M/月   │
  └───────────────────────────────────────────────────────────┘

  注意：Google 运营自有基础设施，因此实际成本
  远低于云定价。此估算使用云等效定价作参考。
```

---

## 16. 总结速查表

```
┌─────────────────────────────────────────────────────────────────┐
│                  GOOGLE MAPS 设计总结                            │
├─────────────────────────────────────────────────────────────────┤
│                                                                  │
│  地图瓦片：  瓦片金字塔（缩放 0-20），矢量瓦片，               │
│              CDN 优先架构（99.5%+ 缓存命中）                    │
│                                                                  │
│  道路图：    ~5亿节点，~10亿边，加权有向图                      │
│              适合放在 RAM 中（含 CH 叠加层 ~250 GB）            │
│                                                                  │
│  路由：      Contraction Hierarchies (CH) 实现 1000x 加速       │
│              每次查询 ~0.3ms vs Dijkstra 的 ~5s                 │
│              层次图上的双向搜索                                  │
│                                                                  │
│  交通：      来自 5亿+ 设备的 GPS 轨迹                          │
│              Kafka → Flink → Redis（60 秒刷新）                 │
│              Map matching (HMM) 将 GPS 吸附到道路               │
│                                                                  │
│  ETA：       ML 模型 (GNN + Transformer)                        │
│              长途行程的时间相关路由                              │
│              可靠性的置信区间                                    │
│                                                                  │
│  导航：      WebSocket 实时推送更新                              │
│              偏离路线检测 + 自动重新路由                         │
│              基于方位角分析的逐向导航                            │
│                                                                  │
│  搜索：      Elasticsearch + Trie（自动补全）                    │
│              正向/反向 geocoding                                 │
│              S2 cells 地理空间过滤                               │
│                                                                  │
│  离线：      可下载区域（每都市区 ~370 MB）                     │
│              无需网络的设备端 CH 路由                            │
│                                                                  │
│  扩展性：    区域图分区                                          │
│              无状态路由服务（水平扩展）                          │
│              CDN 瓦片服务（PB 级规模）                           │
│                                                                  │
│  核心洞察：  Contraction Hierarchies 是使大规模                  │
│              实时路由成为可能的关键算法。                        │
│              其他一切（交通、ETA、导航）都                       │
│              建立在这个快速路由原语之上。                        │
│                                                                  │
└─────────────────────────────────────────────────────────────────┘
```
