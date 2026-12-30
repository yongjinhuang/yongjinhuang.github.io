# 功能开关与灰度发布

## 这是什么？

功能开关（也叫 Feature Toggle）是代码中的开关，让你不用部署新代码就能开启或关闭功能。不再一次性把功能推给所有人，而是把代码带着功能开关部署上去，然后逐步启用——先给内部测试人员，然后 Beta 用户，然后 10% 的所有用户，然后所有人。它把"部署代码"和"发布功能"分开，这种分离非常强大。

## 为什么要懂？

没有功能开关，发布新功能意味着部署代码然后祈祷不出事。如果出了事，你得回滚整个部署。有了功能开关，你可以瞬间关闭一个坏掉的功能而不用动部署。你可以在生产环境用真实用户测试、跑 A/B 实验、给企业客户提前体验。Facebook、Netflix、字节跳动就是这样安全地给数十亿用户发布功能的。

## 业务流程

### 基本功能开关

```javascript
if (featureFlags.isEnabled('new-checkout-flow', user)) {
  renderNewCheckout();
} else {
  renderOldCheckout();
}
```

开关判断在运行时发生。开关状态可以在不重新部署的情况下改变。

### 开关生命周期

1. **创建**：开发者为新功能创建一个开关（默认：关闭）
2. **开发**：代码在开关后面写。只有开发者能看到（开发环境开关打开）
3. **内测**：给内部用户/QA 团队开启
4. **Beta / 内测体验**：给一组 Beta 用户开启
5. **灰度发布**：给 5% → 25% → 50% → 100% 的用户开启
6. **全量发布**：所有人都开启。功能完全发布了
7. **清理**：从代码中移除开关。这步经常被遗忘（见踩坑提醒）

### 定向规则

开关不只是开和关。可以针对特定用户或群组：

- **用户 ID**：给用户 "abc123" 开启（QA 测试）
- **邮箱域名**：给 `@yourcompany.com` 开启（内部测试）
- **国家**：先给加拿大用户开启（区域发布）
- **套餐等级**：只给企业版客户开启
- **百分比**：给 10% 的所有用户开启（随机但每个用户固定）
- **自定义属性**：给 2026 年 1 月之后注册的用户开启

### 用开关做 A/B 测试

1. 创建一个多变体的开关（不只是开/关）
2. 变体 A：当前设计。变体 B：新设计
3. 用户被随机分配到一个变体（而且一直在这个变体——"粘性分桶"）
4. 追踪你关心的指标（转化率、互动、收入）
5. 达到统计显著性后，选出赢家推给 100%

### 紧急关停

功能开关最基本的用途——给出问题的功能一个紧急关闭按钮。

1. 功能上线正常运行
2. 出了问题（性能问题、bug、第三方依赖故障）
3. 值班工程师在功能开关面板中把开关关掉
4. 功能对所有用户瞬间禁用
5. 不需要部署。事故在几秒内解决。

## 常见术语

| 术语                          | 解释                                                      |
| ----------------------------- | --------------------------------------------------------- |
| **功能开关 / Feature Toggle** | 控制功能可见性的条件开关                                  |
| **开关判断**                  | 判断某个开关对特定用户/请求是开还是关的过程               |
| **定向规则**                  | 决定谁看到功能的条件（用户 ID、百分比、属性）             |
| **灰度发布**                  | 逐步增加看到功能的用户百分比                              |
| **金丝雀发布**                | 先给极小百分比发布，监控，再扩大                          |
| **紧急关停**                  | 不用部署就能在生产环境瞬间禁用功能                        |
| **变体**                      | 一个开关中的多个选项（对照组、变体 A、变体 B）            |
| **粘性分桶**                  | 确保用户一旦被分配就一直看到同一个变体                    |
| **开关债务**                  | 代码中遗留的旧的、未使用的开关。必须清理的技术债          |
| **暗发布**                    | 把功能部署到生产但不展示给用户（后端处理在进行，UI 隐藏） |
| **百分比灰度**                | 给 X% 用户启用功能，逐步增加                              |
| **功能门控**                  | 控制功能访问的开关（通常和套餐或权限挂钩）                |
| **本地评估 SDK**              | 将完整规则集缓存在服务端内存中、以 `< 1 µs` 零网络开销完成判断的 SDK |
| **一致性哈希分桶**            | 通过确定性哈希（`MurmurHash3(flag + salt + id) % 100`）保证分桶粘性 |
| **分桶键（Bucketing Key）**   | 参与灰度哈希计算的标识（C 端用 `user_id`，B 端用 `organization_id`） |
| **中继代理（Relay Proxy）**   | 部署在内网的规则缓存代理，防止外部开关 SaaS 故障影响业务实例启动 |
| **僵尸开关（Zombie Flag）**   | 已全量或废弃却未从代码中清理的遗留开关，导致测试组合爆炸与事故隐患 |

## 常见模式

### 模式一：布尔开关（简单开/关）

最简单的开关。功能要么启用要么禁用。

**适用场景：** 紧急关停、功能发布、隐藏未完成的功能。

**取舍：** 没有细粒度。不能针对特定用户或做实验。

### 模式二：百分比灰度

给 X% 的用户启用。逐步增加。

```
第 1 天：5%（监控指标）
第 3 天：25%（还行）
第 5 天：50%
第 7 天：100%（全量发布）
```

**适用场景：** 任何有风险的功能发布。减小 bug 的爆炸半径。

**取舍：** 需要一致性哈希，保证用户不会在看到和看不到功能之间来回跳。

### 模式三：用户分群定向

按用户属性（套餐、国家、角色、注册日期）启用。

**适用场景：** Beta 计划、企业专属功能、区域发布。

**取舍：** 定向规则更复杂。需要在判断时有最新的用户属性。

### 模式四：多变体开关（A/B/C 测试）

开关有多个变体，不只是开/关。用于实验。

**适用场景：** 测试不同设计、定价、文案、算法。

**取舍：** 需要实验追踪基础设施和统计分析。

## 踩坑提醒

- **开关清理很重要**：每加一个开关就是技术债。全量发布后设提醒来移除开关。公司会积累几百个死开关，让代码越来越难读难维护。
- **测试所有路径**：5 个活跃开关就有 32 种组合。测试变成指数级。减少活跃开关数量，测试最重要的组合。
- **服务端 vs 客户端判断**：服务端判断更安全（用户看不到也改不了开关值）。客户端判断更快（不用请求服务端），但暴露了开关配置。
- **开关依赖链**：开关 A 启用的功能依赖开关 B 也打开。记录依赖关系并测试。
- **数据库迁移和开关**：你可以给代码加开关，但不能轻松给数据库 Schema 变更加开关。数据库变更要兼容开关的两种状态。
- **一致的体验**：如果用户周一看到新结账（开关开了），周二看到旧结账（维护时关了），会很困惑。开关状态的变更要深思熟虑。
- **开关服务宕机**：如果你的功能开关服务（LaunchDarkly、Split）挂了怎么办？你的应用必须有合理的默认值。大多数 SDK 会在本地缓存开关值。
- **权限 vs 开关**：不要用功能开关当永久的授权系统。开关是临时的。长期的访问控制用正经的 RBAC。

## 行业实战经验与非显而易见的最佳实践

### 1. 本地规则评估 SDK（零网络跳数架构）

很多初学者的误区是：以为每次调用 `featureFlags.isEnabled('new-checkout', user)` 都会向 LaunchDarkly、Unleash 或配置中心发起一次实时 HTTP 请求。如果一个 API 请求内部要判断 15 个功能开关，每次耗时 20ms 网络往返，接口延迟就会凭空增加 300ms——更可怕的是，一旦开关服务商宕机，你的整个核心业务就会陪葬。

**生产级服务端 SDK 的真实工作机制：**
1. **流式规则集同步（Streaming Ruleset Sync）**：应用服务器启动时，服务端 SDK 会将所有活跃开关的**完整规则集 JSON**（例如 `"当 user.plan == 'enterprise' 或 murmurhash3(user.id) < 25% 时返回 true"`）拉取到进程内存中，并通过长连接 **SSE（Server-Sent Events）** 实时接收增量变更推送。
2. **亚微秒级纯内存计算**：当用户请求到达时，`isEnabled('new-checkout', userContext)` 只是拿着内存里的规则树做一次纯 CPU 计算，耗时 **`< 1 微秒（µs）`**，**网络 I/O 为 0**。
3. **内网中继代理（Relay Proxy）与持久化兜底**：为了应对 Serverless 函数冷启动或防止外部开关 SaaS 宕机时新扩容的 Kubernetes Pod 拉不到初始配置，大型架构会在内网部署基于 Redis 的 **Relay Proxy**。即使外部云服务彻底断网，新启动的容器依然能从内网 Redis 秒级加载规则集，并在极端情况下回退到代码中显式声明的安全默认值。

```html preview title="本地规则评估 SDK（零网络跳数架构）"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>本地规则评估 SDK（零网络跳数架构）</title>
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
      max-width: 1068px;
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
    svg { display: block; width: 100%; min-width: 1068px; }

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
    <h1>本地规则评估 SDK（零网络跳数架构）</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1068 384" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="19-feature-flags-0-0-title 19-feature-flags-0-0-desc">
        <title id="19-feature-flags-0-0-title">本地规则评估 SDK（零网络跳数架构）</title>
        <desc id="19-feature-flags-0-0-desc">1. 本地规则评估 SDK（零网络跳数架构）：Architecture图，展示 开关控制平面 （LaunchDarkly / Unleash）, 内网 Relay Proxy / Redis, 应用服务器内存 SDK, 入站用户请求 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="19-feature-flags-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="19-feature-flags-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="19-feature-flags-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="19-feature-flags-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="19-feature-flags-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#19-feature-flags-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 228,98 H 240 Q 248,98 248,106 V 140 Q 248,148 256,148 H 320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-feature-flags-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 524,152 H 538 Q 544,152 544,146 V 145 Q 544,139 550,139 H 616" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#19-feature-flags-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 216,200 H 256 Q 264,200 264,208 V 244 Q 264,252 272,252 H 552 Q 560,252 560,244 V 169 Q 560,161 568,161 H 616" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-feature-flags-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 768,158 H 781 Q 788,158 788,151 V 151 Q 788,144 795,144 H 860" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-feature-flags-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 524,152 H 538 Q 544,152 544,146 V 145 Q 544,139 550,139 H 616"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: 开关控制平面, 入站用户请求">
          <rect class="dd-mask" x="48" y="64" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="64" width="180" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="70" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="79" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="138" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">开关控制平面</text>
          <text class="dd-txt-muted" x="138" y="119" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">（LaunchDarkly / Unleash）</text>
          <rect class="dd-mask" x="64" y="168" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="64" y="168" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="72" y="174" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="88" y="183" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="140" y="211" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">入站用户请求</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 内网 Relay Proxy / Redis">
          <rect class="dd-mask" x="320" y="116" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="320" y="116" width="204" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="328" y="122" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="346" y="131" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="422" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">内网 Relay Proxy / Redis</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 应用服务器内存 SDK">
          <rect class="dd-mask" x="616" y="112" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="616" y="112" width="152" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="624" y="118" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="638" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="692" y="161" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">应用服务器内存 SDK</text>
          <text class="dd-wm-accent" x="760" y="182" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 执行对应功能分支">
          <rect class="dd-mask" x="860" y="116" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="860" y="116" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="868" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="882" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="936" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">执行对应功能分支</text>
        </g>
        <line class="dd-rule" x1="40" y1="332" x2="1028" y2="332" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="348" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="360" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="360" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-store" x="265" y="360" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="375" y="360" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

*（注：浏览器/移动端等客户端 SDK 机制完全不同——为了防止把未公开的客户邮箱名单或内部规则暴露在浏览器 DevTools 中，客户端 SDK 在会话初始化时将当前用户信息发给评估节点，只拉取计算好的布尔结果列表。）*

### 2. B2B 多租户一致性分桶（按 `organization_id` 而非 `user_id` 哈希）

在 C 端消费级应用中，百分比灰度通常对 `user_id` 做一致性哈希：
$$\text{bucket} = \text{MurmurHash3}(\text{flag\_key} + \text{salt} + \text{user\_id}) \bmod 10000$$

但如果你在 **B2B 企业级 SaaS 应用**（如飞书、钉钉、Notion、Jira、Figma）中上线一套新的协作流程或账单界面，并盲目按 `user_id` 开启 20% 灰度，就会引发灾难：
- 在同一家客户公司（如 `Acme Corp`）内部，员工 **Alice**（`bucket = 1400`，`< 20%`）命中了灰度，看到了**新版审批流 v2** 并创建了 v2 格式的单据。
- 坐在她工位旁边的同事 **Bob**（`bucket = 8200`，`>= 20%`）未命中灰度，停留在**旧版审批流 v1**——他不仅打不开 Alice 发来的文档，在投屏开会时两人看到的界面完全不同，甚至在保存设置时互相覆盖搞坏整个企业工作区的共享数据！

**最佳实践：**
- 在多租户 B2B 产品中，凡是涉及共享数据模型、团队协作工作流或企业级 UI 的功能开关，其**分桶键（Bucketing Key / `by` 属性）必须设为 `organization_id` / `tenant_id` / `workspace_id`**，绝不能用 `user_id`。
- 哈希计算必须拼入每个开关独立的随机盐值（`salt`），确保命中 `flag_A` 的前 5% 租户与命中 `flag_B` 的前 5% 租户是独立打散的，避免多个并行实验集中叠加在同一批"小白鼠"客户身上造成样本偏差。

### 3. 开关技术债、"僵尸开关"生产事故与 AST 自动清理

2012 年，华尔街高频交易巨头 **Knight Capital（骑士资本）** 在 **45 分钟内巨亏 4.6 亿美元**并直接破产。事故根源正是工程师在部署新功能时，复用了代码库中一个遗留了 **8 年未删的废弃功能开关（`Power Peg`）**，而集群中有一台服务器漏更了新代码，导致这个开关意外唤醒了 8 年前早已废弃的测试下单死代码，每秒向市场疯狂发送数千笔错误订单。

将已 100% 全量或已放弃的**僵尸开关（Zombie Flags）**留在代码库中会带来两大致命隐患：
1. **测试组合指数级爆炸**：模块中每增加 $N$ 个布尔开关，就会产生 $2^N$ 条执行路径（仅 10 个开关就有 $1,024$ 种状态组合）。CI 单元测试和端到端测试通常只测"全开"或"全关"，导致混合开关状态成为测试盲区。
2. **旧分支被意外唤醒**：如果某天配置中心重置、或者代码里的兜底默认值还是两年前写的 `default = false`（实际上生产环境已经开了两年 `true`），一旦配置拉取失败回退到默认值，系统会瞬间切回两年前早已与当前数据库表结构不兼容的废弃代码分支！

**生产级治理规范：**
- **按生命周期严格分类**：
  - **发布 / 实验开关（临时开关，TTL：14–30 天）**：创建时必须强制绑定负责人（Owner）和过期时间。全量 100% 稳定运行 7 天后，由 CI 机器人自动发提醒或生成清理 PR。
  - **运维熔断开关 / 降级开关（永久 Kill Switch）**：显式标记为永久运维开关；代码中的默认回退值**必须**对应正常健康的生产状态，且 CI 自动化测试必须在每次构建时同时覆盖其 `ON` 和 `OFF` 两个分支。
- **基于 AST 的死代码自动清理**：大厂（如 Uber 开源的 `Piranha`，或基于 `ts-morph` / Babel Codemod 的脚本）会在开关全量后自动扫描抽象语法树（AST），删掉 `if (flags.isEnabled('rolled-out-flag'))` 判断外壳并只保留胜出的代码分支。

## 速查表

| 业务场景               | 开关类型与分桶键                         | 举例                                                    |
| ---------------------- | ---------------------------------------- | ------------------------------------------------------- |
| 主干开发隐藏未完成代码 | 临时发布开关（布尔：关）                 | `new-dashboard: false`（设置 30 天过期清理 SLA）        |
| C 端功能安全渐进发布   | 百分比灰度（按 `user_id` 分桶）          | `new-player: 5% → 25% → 100%`                           |
| B2B SaaS 团队功能灰度  | 百分比灰度（按 `organization_id` 分桶）  | `team-approval-v2: 10% 企业工作区`                      |
| 企业客户 Beta 内测     | 分群规则定向                             | `ai-copilot: org.plan == 'enterprise' OR org.beta`      |
| A/B 增长实验           | 多变体（按 `user_id` + 独立随机 Salt）   | `checkout-cta: [control: 50%, var-a: 25%, var-b: 25%]`  |
| 非核心子系统故障熔断   | 永久运维紧急关停（Kill Switch）          | 数据库压力飙升时 `enable-recommendations: true → false` |

| 工具                  | 类型            | 说明                                                 |
| --------------------- | --------------- | ---------------------------------------------------- |
| LaunchDarkly          | SaaS            | 行业标杆，支持 SSE 流式同步与 Relay Proxy，价格较贵  |
| OpenFeature           | CNCF 标准规范   | 供应商中立的统一 SDK 接口标准，方便无痛切换底层平台  |
| Unleash / Flagsmith   | 开源 / SaaS     | 支持私有化自托管，服务端 SDK 原生支持本地内存评估    |
| PostHog               | SaaS + 自托管   | 将功能开关、会话录屏（Session Replay）与产品分析合一 |
| 自建（Redis + SSE）   | DIY             | 适合轻量级熔断开关与租户白名单控制                   |
