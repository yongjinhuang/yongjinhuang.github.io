# 网约车出行调度、动态溢价与本地生活 O2O 平台

## 这是什么？

网约车出行调度与本地生活 O2O 平台（滴滴、Uber、Lyft、Grab、美团、DoorDash）负责在物理世界中实时撮合并履约线下服务。与传统电商（商品静置在确定性的仓库货架上）截然不同，出行平台的供给端是由成千上万名在城市路网中高速移动的独立司机组成的，且运力具有极强的易逝性——车辆空驶的每一秒钟，运力库存都在永久消失。

在底层架构上，出行平台运行着一套城市级的实时闭环控制系统：每秒摄入数百万条带噪 GPS 轨迹点，将供需状态实时映射至**多层级六边形空间网格（H3）**，结合时空动态溢价（Surge Pricing）签发**一口价预估凭证（Upfront Fare Token）**，以数秒为窗口执行**微批二分图全局最优匹配（Micro-Batch Bipartite Matching）**，自动仲裁司乘双边取消责任与 GPS 作弊，并利用贝叶斯置信区间算法对本地生活 O2O 商户进行公平排序。

## 为什么要懂？

出行与本地生活 O2O 是空间索引工程、双边市场动态博弈与反作弊风控的集大成者。若直接套用朴素的几何距离或简单状态机，上线即会遭遇真实物理路网与人性博弈的降维打击：

- **“贪心就近派单”导致全城运力死锁**：按先来后到顺序立即把离乘客 A 最近的司机派给 A（Greedy First-Come, First-Served），往往会抢走 2 秒后下单的乘客 B 身边**唯一**的可用车辆，导致全城平均接驾空驶距离（Deadhead Miles）暴涨 15%～25%。
- **动态溢价边界的“跨六边形跳格（Hexagon Hopping）”**：若网格 A 的溢价倍数为 `2.5x`，而一街之隔的相邻网格 B 为 `1.0x`，乘客会走 20 米过马路到网格 B 下单，而停在网格 B 的司机则会拒接所有 `1.0x` 订单等待网格 A 的高价单，导致边界运力彻底冻结。
- **一口价保障与极端拥堵/改道破产**：乘客下单时锁定去机场的一口价 `¥65`（预计 20 分钟），途中突发连环追尾封路或乘客口头要求绕路接朋友，行程变成 75 分钟。若只按 `¥65` 结算给司机，司机会集体罢工；若轻微堵车就随意撕毁一口价向乘客收 `¥180`，平台信誉则会崩盘。
- **为保完单率奖励而“接单后故意反方向空驶逼退乘客”**：司机为了拿到周末“连完 3 单且接单率 $\ge 90\%$ 奖励 ¥80”的冲单奖，接到不顺路的订单后选择先接单保住接单率，随后停在原地喝茶或朝反方向行驶，逼迫焦急的乘客主动取消，甚至白嫖 ¥5 取消费。

---

## 业务流程与核心机制

### 1. H3 六边形分层空间索引（Hexagonal Spatial Indexing）

为什么 Uber 和主流出行平台要构建 **H3 六边形离散全球网格系统**，而不是直接用经纬度矩形框、Geohash 或 PostGIS 半径查询？

1. **六邻域中心距严格相等**：在矩形网格（Geohash）中，一个格子有 4 个正交邻居（中心距为 $1.0d$）和 4 个对角线邻居（中心距为 $\sqrt{2}d \approx 1.414d$），做径向搜索或溢价平滑时存在严重的方向畸变。而**正六边形拥有 6 个邻居，中心到全部 6 个相邻六边形中心的距离完全相等**，天然契合以人为中心的等距扩散。
2. **$O(1)$ 位运算层级寻址**：地球表面任意分辨率（Res `0` 至 `15`）下的 H3 网格都被编码为一个 **64 位整数（`uint64`）**。将司机经纬度转换为 H3 网格、查询周围 $k$ 圈邻居（`k-ring` / `gridDisk`），或在父子层级间聚合，全部是纯 CPU 位运算，无需任何数据库磁盘 I/O。

| H3 分辨率 | 平均六边形边长 | 平均覆盖面积 | 核心出行与 O2O 业务场景 |
| :--- | :--- | :--- | :--- |
| **Res 7** | `~1.22 km` | `~5.16 km²` | 城市宏观供需预测、司机热力调度引导图 |
| **Res 8** | `~461 m` | `~0.74 km²` | **动态溢价（Surge）计算基本单元**及 `k-ring = 1..2` 高斯空间平滑 |
| **Res 9** | `~174 m` | `~0.105 km²` | **实时派单候选司机召回**（以乘客上车点为中心搜索 `k-ring = 2..4`） |
| **Res 11** | `~25 m` | `~0.002 km²` | 绿波虚拟上车点吸附（机场航站楼通道、商场正门、到达电子围栏判定） |

---

### 2. 为什么“微批二分图全局匹配”完胜“贪心就近派单”？

假设 $T = 0\text{s}$ 时**乘客 A** 下单，$T = 2\text{s}$ 时**乘客 B** 下单：
- **司机 1** 距乘客 A 需 `2 分钟`，距乘客 B 需 `3 分钟`。
- **司机 2** 距乘客 A 需 `4 分钟`，距乘客 B 需 `12 分钟`。

若采用**贪心先来先得（Greedy FCFS）**：
- $T = 0\text{s}$ 时乘客 A 立即抢走最近的**司机 1**（`2 分钟`），导致 2 秒后下单的乘客 B 只能分配给远处的**司机 2**（`12 分钟`）。**全城总接驾等待时长 = $2 + 12 = 14\text{ 分钟}$**。
- 若派单引擎开启 **2～5 秒微批窗口（Micro-Batching）**，构建二分图并用**匈牙利算法（Hungarian Algorithm / 最小费用最大流）**求解全局最优：将**司机 2 派给乘客 A（`4 分钟`）**，将**司机 1 派给乘客 B（`3 分钟`）**。**总接驾时长从 `14 分钟` 骤降至 `7 分钟`**，车队整体空驶效率提升 50%！

#### 连环派单：将“即将到达终点的在途司机（Ending-Soon Trips）”纳入候选池

高峰期离乘客 A 最近的运力，往往**不是**停在 3 个街区外的空闲车辆，而是正载着上一位乘客、还有 `90 秒` 就要在乘客 A 楼下完成下车的**在途车辆**！将**剩余下车 ETA $\le 3\text{ 分钟}$ 的在途司机**纳入二分图候选集，可大幅提升高峰期有效运力密度：

$$\text{接驾总耗时 } \text{ETA}(d_{\text{在途}}, r) = \text{当前单剩余时长}(d_{\text{在途}}) + \text{下车缓冲}(30\text{s}) + \text{路网行驶时长}(\text{上单终点}_{d}, \text{下单起点}_{r})$$

```html preview title="连环派单：将“即将到达终点的在途司机（Ending-Soon Trips）”纳入候选池"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>连环派单：将“即将到达终点的在途司机（Ending-Soon Trips）”纳入候选池</title>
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
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>连环派单：将“即将到达终点的在途司机（Ending-Soon Trips）”纳入候选池</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1236" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="44-ride-sharing-mobility-0-0-title 44-ride-sharing-mobility-0-0-desc">
        <title id="44-ride-sharing-mobility-0-0-title">连环派单：将“即将到达终点的在途司机（Ending-Soon Trips）”纳入候选池</title>
        <desc id="44-ride-sharing-mobility-0-0-desc">连环派单：将“即将到达终点的在途司机（Ending-Soon Trips）”纳入候选池：Architecture图，展示 待派单乘客请求池 R1, R2, ... Rm, H3 k-ring 内空闲司机 D1, D2, ... Dn, 即将到达终点的在途司机 (剩余 ETA &lt;= 180s) D_act1, D_act2, Stage-1: H3 Res-9 k-ring 空间粗筛 (剔除直线距离过远的司机) 等关键节点 之间的关系与流</desc>
        <defs>
          <pattern id="44-ride-sharing-mobility-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="44-ride-sharing-mobility-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="44-ride-sharing-mobility-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="44-ride-sharing-mobility-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="44-ride-sharing-mobility-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#44-ride-sharing-mobility-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="148" y="48" width="664" height="128" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="160" y="52" width="144" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="232" y="63" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">1. 3 秒微批调度窗口…</text>
        <rect class="dd-zone" x="348" y="268" width="264" height="532" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="360" y="272" width="164" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="442" y="283" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">2. 空间粗筛与真实路网代…</text>
        <rect class="dd-zone" x="352" y="860" width="260" height="308" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="364" y="864" width="144" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="436" y="875" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">3. 全局二分图最优求解</text>
        <path class="dd-line-accent" d="M 240,152 V 188 Q 240,196 248,196 H 420 Q 428,196 428,204 V 296" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#44-ride-sharing-mobility-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 452,152 V 204 Q 452,212 460,212 H 474 Q 482,212 482,220 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 692,160 V 220 Q 692,228 684,228 H 544 Q 536,228 536,236 V 296" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 486,384 V 415 Q 486,420 481,420 H 481 Q 476,420 476,425 V 488" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 472,592 V 628 H 468 V 696" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 490,784 V 820 H 494 V 888" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 479,976 V 1012 H 478 V 1080" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 240,152 V 188 Q 240,196 248,196 H 420 Q 428,196 428,204 V 296"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: 待派单乘客请求池, H3 k-ring 内空闲司机, 即将到达终点的在途司机 (剩余 ETA &lt;= 180s)">
          <rect class="dd-mask" x="164" y="84" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="164" y="84" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="172" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="186" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="240" y="121" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">待派单乘客请求池</text>
          <text class="dd-txt-muted" x="240" y="139" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">R1, R2, ... Rm</text>
          <rect class="dd-mask" x="368" y="84" width="168" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="84" width="168" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="452" y="121" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">H3 k-ring 内空闲司机</text>
          <text class="dd-txt-muted" x="452" y="139" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">D1, D2, ... Dn</text>
          <rect class="dd-mask" x="588" y="76" width="208" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="588" y="76" width="208" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="596" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="610" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="692" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">即将到达终点的在途司机 (剩余</text>
          <text class="dd-txt-ink" x="692" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ETA &lt;= 180s)</text>
          <text class="dd-txt-muted" x="692" y="147" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">D_act1, D_act2</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Stage-1: H3 Res-9 k-ring 空间 粗筛">
          <rect class="dd-mask" x="368" y="296" width="228" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="368" y="296" width="228" height="88" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="376" y="302" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="392" y="311" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="482" y="335" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Stage-1: H3 Res-9 k-ring 空间</text>
          <text class="dd-txt-ink" x="482" y="350" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">粗筛</text>
          <text class="dd-txt-muted" x="482" y="368" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(剔除直线距离过远的司机)</text>
          <text class="dd-wm-accent" x="588" y="378" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Stage-2: 路网路由引擎 (OSRM / Valhalla)">
          <rect class="dd-mask" x="364" y="488" width="232" height="104" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="488" width="232" height="104" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="372" y="494" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="388" y="503" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="480" y="527" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Stage-2: 路网路由引擎 (OSRM /</text>
          <text class="dd-txt-ink" x="480" y="542" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Valhalla)</text>
          <text class="dd-txt-muted" x="480" y="560" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">计算含单行道、掉头惩罚与实时路况的</text>
          <text class="dd-txt-muted" x="480" y="575" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">真实通行时间</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 构建二分图代价矩阵 C[i, j]:">
          <rect class="dd-mask" x="368" y="696" width="220" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="696" width="220" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="702" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="711" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="478" y="735" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">构建二分图代价矩阵 C[i, j]:</text>
          <text class="dd-txt-muted" x="478" y="753" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">真实接驾 ETA + 乘客已等待惩罚</text>
          <text class="dd-txt-muted" x="478" y="768" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">- 司机顺路/冲单契合度</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 匈牙利算法 / 最小费用最大流求解器">
          <rect class="dd-mask" x="368" y="888" width="228" height="88" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="368" y="888" width="228" height="88" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="376" y="894" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="390" y="903" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="482" y="927" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">匈牙利算法 / 最小费用最大流求解器</text>
          <text class="dd-txt-muted" x="482" y="945" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">最小化全局总代价 SUM(C[i, j] *</text>
          <text class="dd-txt-muted" x="482" y="960" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">X[i, j])</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Redis 原子锁定司机状态">
          <rect class="dd-mask" x="384" y="1080" width="188" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="384" y="1080" width="188" height="72" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="392" y="1086" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="410" y="1095" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="478" y="1118" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">Redis 原子锁定司机状态</text>
          <text class="dd-txt-muted" x="478" y="1136" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">下发 15 秒倒计时接单卡片</text>
        </g>
        <line class="dd-rule" x1="40" y1="1184" x2="920" y2="1184" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1200" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1212" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1220" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="1212" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1220" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="1212" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1220" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

> **为什么派单严禁直接用球面直线距离（Haversine）？** 高架桥对向车道或隔河相望的司机，直线距离可能仅 `80 米`，但实际开车需往前开 2 公里下匝道掉头，真实路网耗时高达 `9 分钟`。必须以 H3 `k-ring` 做一阶段粗筛，再用路网图引擎（OSRM/Valhalla）计算含掉头与实时路况的二阶段代价矩阵。

---

### 3. 一口价锁价保障（Upfront Fare）与偏航动态重计费（Re-Metering）

现代出行平台普遍采用**预估一口价（Upfront Pricing）**模式消除乘客的价格焦虑，同时通过偏航阈值保护平台与司机利益：

1. **带签名与 TTL 的报价令牌（Signed Quote Token）**：乘客输入起终点后，定价引擎基于预估里程 $\hat{D}$、预估时长 $\hat{T}$ 与当前 H3 溢价系数 $S$，签发加密报价单 `quote_id`（如 `¥32.50`，有效期 `90 秒`）。
2. **司乘双向解耦结算账本**：乘客按锁定的预估一口价支付，而司机端收入则根据实际行驶里程、时长与奖励补贴独立核算。
3. **一口价熔断重算机制（Corridor & Threshold Re-Metering）**：若乘客锁定 4 公里 `¥15` 的一口价后，在车上要求司机改去 18 公里外的目的地，或中途临时增加经停点，系统在落锁结算时会自动触发重计费门禁。

```html preview title="一口价锁价保障（Upfront Fare）与偏航动态重计费（Re-Metering）"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>一口价锁价保障（Upfront Fare）与偏航动态重计费（Re-Metering）</title>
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
    svg { display: block; width: 100%; min-width: 988px; }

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
    <h1>一口价锁价保障（Upfront Fare）与偏航动态重计费（Re-Metering）</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 988 800" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="44-ride-sharing-mobility-1-1-title 44-ride-sharing-mobility-1-1-desc">
        <title id="44-ride-sharing-mobility-1-1-title">一口价锁价保障（Upfront Fare）与偏航动态重计费（Re-Metering）</title>
        <desc id="44-ride-sharing-mobility-1-1-desc">3. 一口价锁价保障（Upfront Fare）与偏航动态重计费（Re-Metering）：Sequence图，展示 乘客端 App, 定价与报价引擎, 行程状态机, 司机端 App (GPS 流) 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="44-ride-sharing-mobility-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="44-ride-sharing-mobility-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="44-ride-sharing-mobility-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="44-ride-sharing-mobility-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="44-ride-sharing-mobility-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#44-ride-sharing-mobility-1-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="110" y1="108" x2="110" y2="724" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="298" y1="108" x2="298" y2="724" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="490" y1="108" x2="490" y2="724" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="682" y1="108" x2="682" y2="724" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="862" y1="108" x2="862" y2="724" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <rect class="dd-zone" x="70" y="132" width="832" height="560" rx="4" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <rect class="dd-mask" x="70" y="132" width="44" height="16" rx="2" fill="#f5f5f5" stroke="rgba(45,49,66,0.22)" stroke-width="1"/>
        <text class="dd-txt-muted" x="92" y="143" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.12em">ALT</text>
        <g data-motion-item data-step="1" aria-label="Step 1: 乘客端 App to 定价与报价引擎">
          <line class="dd-line-link" x1="110" y1="184" x2="298" y2="184" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-1-1-arrow-link)"/>
          <rect class="dd-mask" x="122" y="163" width="164" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="204" y="174" fill="#2e5aa8" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">请求询价 (起点 A -&gt; 终…</text>
          <line class="dd-line-muted" x1="298" y1="232" x2="110" y2="232" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#44-ride-sharing-mobility-1-1-arrow)"/>
          <rect class="dd-mask" x="122" y="211" width="164" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="204" y="222" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">签发加密报价单 Q_77 (¥…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: 乘客端 App to 行程状态机">
          <line class="dd-line-link" x1="110" y1="280" x2="490" y2="280" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-1-1-arrow-link)"/>
          <rect class="dd-mask" x="128" y="259" width="152" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="204" y="270" fill="#2e5aa8" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">携带 Q_77 确认呼叫快车</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: 行程状态机 to 司机端 App">
          <line class="dd-line-muted" x1="490" y1="328" x2="682" y2="328" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-1-1-arrow)"/>
          <rect class="dd-mask" x="508" y="307" width="156" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="586" y="318" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">撮合锁定并指派司机 D_19</text>
          <line class="dd-line-muted" x1="682" y1="376" x2="490" y2="376" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-1-1-arrow)"/>
          <rect class="dd-mask" x="504" y="355" width="164" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="586" y="366" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">进入起点 A 电子围栏 (开…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: 司机端 App to 行程状态机">
          <line class="dd-line-muted" x1="682" y1="424" x2="490" y2="424" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-1-1-arrow)"/>
          <rect class="dd-mask" x="508" y="403" width="156" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="586" y="414" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">接到乘客开始计费 -&gt; 持…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: 司机端 App to 行程状态机">
          <line class="dd-line-muted" x1="682" y1="472" x2="490" y2="472" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-1-1-arrow)"/>
          <rect class="dd-mask" x="508" y="451" width="156" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="586" y="462" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">到达实际终点 B&#x27; 结束行…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: 行程状态机 to 定价与报价引擎">
          <line class="dd-line-muted" x1="490" y1="520" x2="298" y2="520" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-1-1-arrow)"/>
          <rect class="dd-mask" x="324" y="499" width="140" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="394" y="510" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">执行报价偏航校验门禁…</text>
          <line class="dd-line-muted" x1="298" y1="568" x2="862" y2="568" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-1-1-arrow)"/>
          <rect class="dd-mask" x="312" y="547" width="164" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="394" y="558" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">严格兑现乘客一口价 (¥32…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: 定价与报价引擎 to 清结算分账账本">
          <line class="dd-line-muted" x1="298" y1="616" x2="862" y2="616" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-1-1-arrow)"/>
          <rect class="dd-mask" x="316" y="595" width="156" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="394" y="606" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">熔断一口价! 切换为实际…</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: 清结算分账账本 to 乘客端 App">
          <line class="dd-line-accent" x1="862" y1="664" x2="110" y2="664" stroke="#bf4520" stroke-width="1.4" marker-end="url(#44-ride-sharing-mobility-1-1-arrow-accent)"/>
          <rect class="dd-mask" x="126" y="643" width="156" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="204" y="654" fill="#bf4520" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">出具含“路线/终点变更重…</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="40" y="32" width="140" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="48" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="66" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="110" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">乘客端 App</text>
        <rect class="dd-mask" x="228" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="228" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="236" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="250" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="298" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">定价与报价引擎</text>
        <rect class="dd-mask" x="420" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="420" y="32" width="140" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="428" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="444" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="490" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">行程状态机</text>
        <rect class="dd-mask" x="612" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="612" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="620" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="636" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
        <text class="dd-txt-ink" x="682" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">司机端 App</text>
        <text class="dd-txt-muted" x="682" y="84" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">GPS 流</text>
        <rect class="dd-mask" x="792" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="792" y="32" width="140" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="800" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="818" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
        <text class="dd-txt-ink" x="862" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">清结算分账账本</text>
        <line class="dd-rule" x1="40" y1="748" x2="948" y2="748" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="764" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="780" x2="68" y2="780" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#44-ride-sharing-mobility-1-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="783" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="780" x2="212" y2="780" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#44-ride-sharing-mobility-1-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="783" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="780" x2="352" y2="780" stroke="#bf4520" stroke-width="1.4" marker-end="url(#44-ride-sharing-mobility-1-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="783" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

### 4. 时空动态溢价（Surge Pricing）与六边形边界高斯平滑

晚高峰暴雨导致打车需求激增 400% 时，**动态溢价（Surge Pricing）**通过抑制低意愿需求并吸引周边空闲司机驶入热区，恢复市场接单率。

#### “跨街跳格（Hexagon Hopping）”悬崖效应与二维平滑算法

若每个 H3 Res-8 网格完全独立计算供需比：体育馆所在的中心网格 `h_center` 溢价算为 `2.8x`，而仅隔一条马路的相邻网格 `h_neighbor` 溢价为 `1.0x`。这种 `2.8x -> 1.0x` 的断崖会导致乘客纷纷过马路叫车，而马路对面的司机集体拒单。

**生产级时空二维平滑方案（空间 K-Ring 高斯核 + 时间 EMA 阻尼）：**

1. **空间 K-Ring 距离加权平滑**：计算网格 $h$ 的溢价时，将自身（权重 $w_0 = 1.0$）、一阶相邻环 6 个网格（$w_1 = 0.5$）与二阶相邻环 12 个网格（$w_2 = 0.2$）的供需量做高斯卷积平滑，彻底消除街道级价格断崖：

$$S_{\text{spatial}}(h) = \frac{\sum_{r=0}^{K} w_r \sum_{u \in \text{Ring}_r(h)} \text{Demand}(u)}{\sum_{r=0}^{K} w_r \sum_{u \in \text{Ring}_r(h)} \text{Supply}(u)}$$

2. **时间维度的变化率限幅（Temporal EMA & Step Cap）**：通过指数移动平均（EMA）并限制单周期（每 60 秒）最大涨跌幅（如单次最多上调 `+0.3x`、下调 `-0.2x`），防止溢价倍数剧烈闪烁导致乘客下单时频繁报错“价格已过期”。
3. **询价曝光（Eyeballs）按用户去重**：统计潜在需求时需纳入打开 App 询价但未下单的请求，但**必须按 `user_id` 在 5 分钟滑动窗口内严格去重**——防止同一名乘客为了等降价连续刷新 15 次屏幕，被系统误判为 15 个新增需求从而把溢价越刷越高！

---

## 核心术语表

| 术语 | 业务与技术含义 |
| :--- | :--- |
| **H3 Spatial Index** | Uber 开源的六边形分层全球离散网格系统，用 64 位整数编码全球 16 个精度的六边形单元 |
| **K-Ring (`gridDisk`)** | 围绕中心六边形向外扩展 $k$ 步的所有相邻网格集合（$k=1$ 含 7 个网格，$k=2$ 含 19 个网格） |
| **Deadhead Miles（空驶接驾里程）** | 司机接单后从当前位置空车驶往乘客上车点所消耗的无客里程与时间 |
| **Micro-Batch Dispatch（微批派单）** | 缓冲 2～5 秒内的司乘请求，通过匈牙利算法求解全局接驾总耗时最小的二分图匹配 |
| **On-Trip Matching（在途连环派单）** | 将距离当前订单终点仅剩 1～3 分钟的在途载客司机纳入下一单的派单候选池 |
| **Map Matching（路网地图匹配）** | 利用隐马尔可夫模型（HMM / 维特比算法）将漂移的原始 GPS 坐标吸附到真实的单向道路拓扑边上 |
| **Upfront Fare Token（一口价凭证）** | 带加密签名与 90 秒有效期的预估锁价令牌，在未发生重大路线偏离时保障乘客一口价不变 |
| **Hexagon Hopping（跨格跳单）** | 乘客为逃避高溢价，步行几十米跨越未做平滑处理的空间网格边界重新发单的现象 |
| **Bayesian / Wilson Lower-Bound** | 本地生活 O2O 商户排序采用的置信区间修正评分，防止“仅 1 条 5 星好评的新店”排在“2000 条 4.88 星老店”前面 |

---

## 常见架构与业务模式

### 模式 1：基于隐马尔可夫模型（HMM）的城市峡谷 GPS 路网吸附

在高楼林立的市中心（“城市峡谷”），手机原始 GPS 坐标每隔几秒就会发生 `30–80 米` 的多径反射跳变，导致轨迹穿墙、跳到平行辅路甚至在立交桥上折返。
- 严禁直接对原始 `(lat, lng)` 折线累加欧氏距离计费（锯齿噪声会虚增 15%～40% 里程）。
- 必须将滑动窗口内的轨迹点 `(lat, lng, heading, speed, accuracy, ts)` 输入基于 OpenStreetMap 路网拓扑的 **HMM 地图匹配流水线（Viterbi 维特比解码）**，还原出符合单行道与转向限制的最优连续真实行驶路径后再计算里程与 ETA。

### 模式 2：本地生活 O2O 商户排序 —— 时间衰减贝叶斯平均与威尔逊下界

在本地餐饮、汽修、家政等 O2O 频道中，如何对商户做口碑排序？
- **直接按平均分 `AVG(stars)` 排序的缺陷**：新开业店铺找亲戚刷了 1 单 `5.00 分`，就会排在拥有 2,400 条评价、均分 `4.88 分` 的口碑老店前面。
- **生产级解法 —— 时间衰减贝叶斯收缩均值（Time-Decayed Bayesian Shrinkage）**：

$$S_{\text{Bayesian}} = \frac{v}{v + m} \cdot R_{\text{decayed}} + \frac{m}{v + m} \cdot C$$

其中 $v$ 为经过指数时间衰减加权（$w_i = e^{-\lambda \Delta t}$，近期评价权重更高）的有效评价数，$R_{\text{decayed}}$ 为商户加权均分，$C$ 为全城同品类平均分（如 `4.35 分`），$m$ 为最低置信样本阈值（如 `25 条`）。仅 1 条评价的新店得分会被 96% 拉向全城均值 $C$，唯有积累足够多真实好评后才能登顶榜单。

---

## 常见踩坑与边界情况

- **机场航站楼出发层/到达层与高架桥的二维投影失真**：刚在机场出发层（二楼）或高架桥面落客的司机，与一楼到达层出口的乘客水平距离仅 `10 米`，但实际开车需绕场一周耗时 `14 分钟`。机场、火车站与立交枢纽必须引入**三维图层标签（`layer: departures` vs `layer: arrivals`）**与路网级转向惩罚。
- **隧道断网引发的“幽灵运力（Ghost Cars）”**：司机驶入长隧道断网或强行杀掉 App 进程后，若空间索引不设过期机制，该车辆图标会一直停留在隧道口被反复派单。必须为司机位置设置 **15 秒 Redis TTL 心跳租约**，超时未上报心跳立即移出可派单池。
- **中途加点/超时等待的预授权增量追加（Incremental Auth）**：乘客上车后临时增加经停点，导致最终车费（`¥120`）远超发单时的银行卡预授权冻结额度（`¥65`）。行程中修改目的地时必须实时触发**增量预授权（Incremental Authorization）**，若扣款失败则生成账户欠款锁（结清前冻结下次叫车）。

---

## 行业实战教训与非直观最佳实践

### 1. 司乘双边取消责任仲裁：识别“接单后反方向空驶逼退”与虚拟定位作弊

订单派发 4 分钟后被取消时，系统必须在毫秒级内裁定：**究竟是扣乘客 ¥5 取消费补贴司机空驶油费，还是免除乘客费用并判定司机诱导取消？**

若规则简化为*“接单满 2 分钟后乘客取消即扣费”*，黑产与恶意司机会立刻钻空子：
1. 司机正处于“连完 3 单奖 ¥50”的第 3 单，收到一个去远郊的不划算订单。为保住连单奖励，司机先点击接单，随后**把车停在路边不动（或故意朝反方向开）**，逼迫赶时间的乘客主动取消。
2. 更有甚者，作弊团伙使用 Root 手机配合**虚拟定位插件（Mock GPS）**，足不出户把车辆图标瞬移到乘客上车点围栏内，挂机等满 3 分钟后以“乘客未出现（No-Show）”恶意套取 ¥5 取消费。

| 取消仲裁场景 | 轨迹遥测与物理核验指标 | 系统自动裁定结果 |
| :--- | :--- | :--- |
| **1. 接单满 2 分钟乘客取消，且司机正常接驾** | `当前剩余 ETA <= 派单初始 ETA - 已逝时间 + 90s拥堵宽限` 且沿接驾路径靠近 | **判乘客有责**：扣取 ¥5 取消费补偿司机 |
| **2. 接单满 2 分钟乘客取消，但司机原地不动或反方向驶离** | `当前剩余 ETA > 初始 ETA + 120s` 或无拥堵下距上车点路网距离持续增大 | **乘客 $0 免责**：判定为**司机消极接驾诱导取消**（中断司机连单奖！） |
| **3. 司机到达起点申报“乘客爽约（No-Show）”** | 必须同时满足：**真实驶入 50m 电子围栏** + **等待倒计时满 3–5 分钟** + **至少拨打 1 次虚拟号电话** | 三项硬件与通信凭证全部通过才发放爽约补偿费 |
| **4. 检测到 GPS 瞬移 / 模拟器伪造定位** | 相邻轨迹点推算时速 `>160 km/h`、陀螺仪/加速度计方差为 0，或基站/Wi-Fi BSSID 与 GPS 位置不符 | **拦截取消费结算**；触发设备硬件完整性校验并封禁作弊账号 |

---

### 2. 司机冲单奖（Quest / Streak）合谋刷单与“双机原地打转”反作弊

在除夕夜或暴雨晚高峰，平台常推出阶梯冲单奖：*“17:00–23:00 完成 15 单额外奖励 ¥150”*。当司机在 `22:35` 已完成 13 单时，最后 2 单的边际收益高达 ¥150。作弊司机会把车开进偏僻停车场，掏出备用手机（或找同行坐在后排）连续下 2 单 `400 米` 的起步价短单，付给平台 ¥3 抽成即可套走 ¥150 奖励！

**多维反合谋风控防线：**
1. **司乘关系图频次上限**：任意 7 天滑动窗口内，同一 `(rider_id, driver_id)` 组合（含关联支付卡号、同设备指纹）最多仅计入 `1 次` 冲单奖励进度。
2. **发单前同车共现遥测校验（Pre-Trip Co-Location Check）**：比对乘客手机与司机手机在**发单前 10 分钟**的 GPS 轨迹、气压计高度变化与周边 Wi-Fi/蓝牙 BSSID 列表。若发单前两台设备已在同一辆车内同步移动，直接判定为合谋刷单（`COLLUSION_INELIGIBLE`）。
3. **最小物理位移门槛**：起终点直线位移小于 `600 米`、原地绕圈闭环行程或支付未成功结清的订单，一律不计入冲单奖统计。

---

## 速查参考

| 系统核心模块 | 生产环境标准设计规范 |
| :--- | :--- |
| **空间网格索引** | **Uber H3** 六边形网格（`Res 8` 算动态溢价，`Res 9` 召回附近司机，`Res 11` 吸附上车点）；司机位置维护 15 秒 Redis TTL 心跳租约 |
| **派单撮合算法** | **2–5 秒微批窗口** + Stage-1 H3 `k-ring` 粗筛 + Stage-2 路网真实 ETA 矩阵（OSRM/Valhalla）+ **匈牙利全局二分图最优匹配**（含剩余 `ETA <= 180s` 的在途司机） |
| **GPS 轨迹处理** | **隐马尔可夫模型（HMM 维特比算法）路网匹配**，将城市峡谷漂移坐标吸附至单向道路有向边后再计费与算 ETA |
| **一口价与偏航重算** | 签发 90 秒 TTL 加密报价令牌；未改终点且里程/时长偏差 `<= 25%` 时严格兑现一口价，超限则熔断切换为打表重算 |
| **动态溢价平滑** | **空间 K-Ring 高斯加权平滑**（消除跨街跳格）+ **时间 EMA 涨跌幅限幅** + 询价曝光按 `user_id` 5 分钟去重 |
| **双边取消仲裁** | 扣乘客取消费前强制核验**司机接驾路网 ETA 净推进量**；原地不动或反方向驶离一律判为司机诱导取消 |
| **O2O 商户口碑排序** | **时间衰减贝叶斯收缩均值**（$\frac{v}{v+m}R + \frac{m}{v+m}C$）或威尔逊置信区间下界，杜绝“1 条好评新店霸榜” |
