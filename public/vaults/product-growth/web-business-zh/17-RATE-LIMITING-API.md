# 限流与 API 管理

## 这是什么？

限流是控制客户端在一定时间内能向你的 API 发多少请求。API 管理是更广泛的学科——设计、发布、保护和监控 API，包括内部 API 和对外暴露给开发者的 API。它们一起保护你的系统免受滥用，确保公平使用，并把你的 API 变成一个别人可以可靠使用的产品。

## 为什么要懂？

没有限流，一个行为异常的客户端（或攻击者）就能拖垮你的整个服务。一个爬虫在抓你的数据、客户端代码的 bug 在循环发请求、或者 DDoS 攻击——都会打你的 API。限流是第一道防线。除了防护，如果你的公司把 API 作为产品（像 Stripe、OpenAI），你还需要完善的 API 管理：文档、认证、版本控制、按套餐的限流和用量追踪。

## 业务流程

### 限流流程

1. 客户端发请求到你的 API
2. 限流器检查：这个客户端在当前时间窗口内发了多少请求？
3. 没超限 → 正常处理请求
4. 超限了 → 返回 `429 Too Many Requests` 加一个 `Retry-After` 头
5. 客户端应该尊重 `Retry-After` 头并减速

### 限流响应头

API 通常在响应头中返回限流信息：

```
X-RateLimit-Limit: 100        // 每个窗口最大请求数
X-RateLimit-Remaining: 73     // 当前窗口剩余请求数
X-RateLimit-Reset: 1709312400 // 窗口重置时间（Unix 时间戳）
```

这让客户端能主动管理请求速率，而不是撞墙了才知道。

### API Key 管理

1. 开发者注册你的 API → 获得 API Key
2. 每个请求都带上 API Key（在 Header 或查询参数里）
3. 你的服务器通过 Key 识别客户端，应用对应的限流规则
4. Key 可以被撤销、轮换或限制到特定端点
5. 按 Key 追踪用量，用于计费和监控

### API 版本控制

API 会演化。你需要在不破坏现有客户端的情况下改端点：

1. **URL 版本化**：`/v1/users`、`/v2/users` — 最常见、最直观
2. **Header 版本化**：`Accept: application/vnd.yourapi.v2+json` — URL 更干净
3. **查询参数**：`/users?version=2` — 简单但不太规范

发布 `v2` 时：

- `v1` 继续工作（有弃用期，通常 6-12 个月）
- 新功能只加到 `v2`
- 清晰地沟通迁移时间线

## 常见术语

| 术语                      | 解释                                                               |
| ------------------------- | ------------------------------------------------------------------ |
| **限流**                  | 在时间窗口内允许的最大请求数                                       |
| **节流**                  | 降慢请求而不是直接拒绝                                             |
| **429 Too Many Requests** | 超过限流时返回的 HTTP 状态码                                       |
| **API 网关**              | 在你 API 前面的代理，处理认证、限流、路由（Kong、AWS API Gateway） |
| **API Key**               | API 消费者的唯一标识                                               |
| **配额**                  | 更广泛的使用限制（如每月 10,000 次 API 调用、1GB 存储）            |
| **突发限制**              | 短期限制（如每秒 10 个请求）vs 持续限制（每小时 1,000 个）         |
| **令牌桶**                | 一种限流算法：令牌以固定速率添加，每个请求消耗一个令牌             |
| **滑动窗口**              | 考虑滚动时间窗口而不是固定间隔的限流方式                           |
| **DDoS**                  | 分布式拒绝服务——用大量请求淹没你的 API 使其瘫痪                    |
| **WAF**                   | Web 应用防火墙——在恶意流量到达你的 API 之前过滤它                  |
| **API 版本化**            | 同时维护多个 API 版本                                              |
| **弃用**                  | 宣布某个 API 版本将被移除，给客户端迁移时间                        |
| **SLA**                   | 服务等级协议——保证的正常运行时间和性能（如 99.9%）                 |
| **按计算成本限流**        | 按查询/计算复杂度扣减点数（如 GraphQL 查询复杂度、LLM Token 数量） |
| **并发限流器**            | 限制客户端**同一时刻正在处理中（In-Flight）**的最大请求数          |
| **负载卸载（Load Shedding）** | 当服务器 CPU 或延迟超过危险水位时，主动以 `503` 丢弃低优先级流量 |
| **GCRA 算法**             | 通用信元速率算法——仅需存储单个时间戳的高效令牌桶/漏桶实现          |
| **密钥轮换（Key Rotation）** | 通过新旧双 Key 并存的宽限期窗口，实现零停机更换 API 密钥        |

## 常见模式

### 模式一：固定窗口

在固定时间窗口内计算请求数（如每分钟 100 个请求，每分钟边界重置）。

**适用场景：** 最简单的实现。对大多数情况够用。

**取舍：** 突发问题——客户端可能在 11:59:59 发 100 个请求，12:00:00 又发 100 个（2 秒内 200 个请求）。

### 模式二：滑动窗口

用滚动时间窗口代替固定边界。缓解突发问题。

**适用场景：** 需要更一致的限流执行时。

**取舍：** 实现稍微复杂。使用更多内存。

### 模式三：令牌桶

令牌以固定速率添加到桶中。每个请求消耗一个令牌。桶空了就拒绝请求。允许短时突发同时控制平均速率。

**适用场景：** 大多数生产级限流器。允许突发到桶容量。

**取舍：** 最灵活但要管理更多状态。

### 模式四：分级限流

不同套餐不同限流：

```
免费版：    100 次/小时
专业版：    1,000 次/小时
企业版：    10,000 次/小时
```

**适用场景：** API 即产品的业务（Stripe、OpenAI）。

**取舍：** 需要按客户追踪用量来计费。升级路径要清晰。

## 踩坑提醒

- **按什么限流？**：按 API Key？按 IP 地址？按用户 ID？各有不同影响。IP 限流可能影响 NAT 后面的多个用户。Key 限流抓不住未认证的滥用。
- **别限流健康检查**：监控系统频繁请求你的健康端点。把它排除在限流之外。
- **优雅降级**：与其在限额时硬拒绝，考虑先降低服务质量（返回缓存数据、减少响应详情），然后再切断。
- **Webhook 不理你的限流**：如果第三方突然给你发 10,000 个 Webhook，你的 Webhook 端点需要自己的保护。用队列缓冲入站 Webhook。
- **客户端重试风暴**：如果你的 API 返回 429 然后很多客户端同时重试，你就遭遇了"雷群效应"。在 `Retry-After` 值中加入随机抖动。
- **内部 API 也要限流**：即使是内部服务也应该有限流。服务 A 的 bug 不应该能压垮服务 B。
- **分布式限流**：如果你的 API 跑在多台服务器上，限流需要共享（通常通过 Redis）。每台服务器单独限流不准确。
- **文档是产品的一部分**：如果开发者看不懂你的 API 文档，他们就不会用。投入精力写清楚的示例、错误说明和快速入门指南。

## 行业实战经验与非显而易见的最佳实践

### 1. 按计算成本 / Token 预算限流 vs. 简单请求计数（以及企业 NAT 共享 IP 陷阱）

在真实生产环境中，把每个 HTTP 请求都一视同仁记为 `cost = 1`（例如"每分钟 100 次请求"）会因为两个原因彻底失效：

1. **请求算力成本极度不对称**：`GET /api/v1/users/123` 是一次 0.5ms 的主键查询（`cost = 1`），而 `POST /api/v1/reports/export` 需要扫描 200 万行数据（`cost = 500`），一个深度嵌套的 GraphQL 查询会触发 80 个 Resolver，一次带 100k 上下文的 LLM `/v1/chat/completions` 调用更会独占数秒的 GPU 算力。在简单的"每分钟 100 次请求"规则下，攻击者或有 bug 的脚本每分钟发 100 个重型导出请求，完全没有触发限流阈值，却已经把你的数据库彻底打挂了。
2. **企业级 NAT / 高校校园网 / 运营商级 NAT（CGNAT）的共享 IP 误伤**：如果你在业务接口上按原始 IP 做严格限流（如单 IP 每分钟 60 次），一家大型企业客户总部（2,000 名员工共用同一个出口网关 IP）或科技大会酒店 Wi-Fi 下的所有用户，会在几秒钟内集体收到 `429 Too Many Requests` 而无法办公。

**最佳实践**：
- **加权计算成本令牌桶（Cost-Based Token Bucket）**：为每个客户端分配每时间窗口的**算力点数预算**（例如 1,000 点/分钟）。按端点静态赋权（`GET /item` = 1 点，`GET /search` = 10 点，`POST /export` = 250 点），或动态计算成本（如在执行前分析 GraphQL AST 节点复杂度，或对大模型接口同时限制 `RPM` 每分钟请求数与 `TPM` 每分钟 Token 数）。在请求执行完毕后，还可以根据实际消耗退还多预扣的点数。
- **复合限流键（Composite Rate-Limit Keys）**：已认证接口绝不要仅按 IP 限流，应按 `tenant_id` 或 `api_key_id` 限流。对于未认证接口（如 `/login` 登录），采用**双层限流**：对 `(ip, username)` 组合施加严格限制（如 10 分钟最多失败 5 次），同时对纯 `ip` 设置宽得多的总上限（如 10 分钟 500 次），防止企业内某一个员工输错密码导致整栋办公楼被封 IP。

### 2. 并发在途请求限流器（Concurrency Limiter）与主动负载卸载（Load Shedding）

基于时间窗口的限流器（如 1,000 次/分钟）**在数据库发生延迟抖动时根本保护不了你的系统**。

设想你的数据库因为锁等待或慢查询，单次查询耗时从 10ms 恶化到了 8,000ms。某个客户端依然按完全合法的 10 次/秒速率发请求（远低于 1,000 次/分钟的限流线），但因为请求迟迟不返回，瞬间就会在服务端堆积 **80 个并发在途（In-Flight）请求**，占满 80 个数据库连接！短短几秒内，单一租户就能耗尽整个 Postgres 连接池（`max_connections = 100`），引发全站级联雪崩。

```html preview title="并发在途请求限流器（Concurrency Limiter）与主动负载卸载（Load Shedding）"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>并发在途请求限流器（Concurrency Limiter）与主动负载卸载（Load Shedding）</title>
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
      max-width: 1472px;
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
    svg { display: block; width: 100%; min-width: 1472px; }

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
    <h1>并发在途请求限流器（Concurrency Limiter）与主动负载卸载（Load Shedding）</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1472 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="17-rate-limiting-api-0-0-title 17-rate-limiting-api-0-0-desc">
        <title id="17-rate-limiting-api-0-0-title">并发在途请求限流器（Concurrency Limiter）与主动负载卸载（Load Shedding）</title>
        <desc id="17-rate-limiting-api-0-0-desc">2. 并发在途请求限流器（Concurrency Limiter）与主动负载卸载（Load Shedding）：Architecture图，展示 入站 API 请求, 第 1 层：速率限流器 （加权令牌桶：1000 点/分钟）, 429 Too Many Requests + Retry-After（带随机抖动）, 第 2 层：并发限流器 （单租户最多 15 个在途请求） 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="17-rate-limiting-api-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="17-rate-limiting-api-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="17-rate-limiting-api-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="17-rate-limiting-api-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="17-rate-limiting-api-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#17-rate-limiting-api-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 184,148 H 201 Q 204,148 204,151 V 151 Q 204,154 207,154 H 276" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#17-rate-limiting-api-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 488,139 H 500 Q 508,139 508,131 V 102 Q 508,94 516,94 H 580" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-rate-limiting-api-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 488,161 H 516 Q 524,161 524,169 V 190 Q 524,198 532,198 H 580" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-rate-limiting-api-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 792,187 H 808 Q 816,187 816,179 V 96 Q 816,88 824,88 H 904" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-rate-limiting-api-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 792,209 H 825 Q 832,209 832,202 V 201 Q 832,194 839,194 H 888" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-rate-limiting-api-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1120,183 H 1132 Q 1140,183 1140,175 V 110 Q 1140,102 1148,102 H 1212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-rate-limiting-api-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1120,205 H 1156 V 202 H 1228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-rate-limiting-api-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 184,148 H 201 Q 204,148 204,151 V 151 Q 204,154 207,154 H 276"/>
        <rect class="dd-mask" x="514" y="73" width="60" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="544" y="84" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">超出配额</text>
        <rect class="dd-mask" x="534" y="177" width="36" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="552" y="188" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">通过</text>
        <rect class="dd-mask" x="824" y="130" width="84" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="866" y="141" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">并发槽位已满</text>
        <rect class="dd-mask" x="823" y="173" width="60" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="853" y="184" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">获取槽位</text>
        <rect class="dd-mask" x="1148" y="136" width="60" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1178" y="147" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">系统过载</text>
        <rect class="dd-mask" x="1174" y="181" width="36" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1192" y="192" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">健康</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 入站 API 请求">
          <rect class="dd-mask" x="48" y="120" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="120" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="116" y="152" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">入站 API 请求</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 第 1 层：速率限流器">
          <rect class="dd-mask" x="276" y="112" width="212" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="276" y="112" width="212" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="284" y="118" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="304" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="382" y="152" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">第 1 层：速率限流器</text>
          <text class="dd-txt-muted" x="382" y="170" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">（加权令牌桶：1000 点/分钟）</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 429 Too Many Requests, 第 2 层：并发限流器">
          <rect class="dd-mask" x="580" y="64" width="216" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="580" y="64" width="216" height="60" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="688" y="89" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">429 Too Many Requests</text>
          <text class="dd-txt-muted" x="688" y="107" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">+ Retry-After（带随机抖动）</text>
          <rect class="dd-mask" x="580" y="160" width="212" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="580" y="160" width="212" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="588" y="166" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="608" y="175" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="686" y="200" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">第 2 层：并发限流器</text>
          <text class="dd-txt-muted" x="686" y="218" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">（单租户最多 15 个在途请求）</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 429 Too Many Concurrent Requests, 第 3 层：全局负载卸载器">
          <rect class="dd-mask" x="904" y="64" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="904" y="64" width="204" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="1006" y="89" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">429 Too Many Concurrent</text>
          <text class="dd-txt-ink" x="1006" y="104" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Requests</text>
          <rect class="dd-mask" x="888" y="156" width="232" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="888" y="156" width="232" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="896" y="162" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="916" y="171" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="1004" y="196" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">第 3 层：全局负载卸载器</text>
          <text class="dd-txt-muted" x="1004" y="214" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">（队列等待 / P99 延迟健康检查）</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 503 Service Unavailable, 执行业务并释放并发槽位">
          <rect class="dd-mask" x="1212" y="72" width="204" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1212" y="72" width="204" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1314" y="97" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">503 Service Unavailable</text>
          <text class="dd-txt-muted" x="1314" y="115" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">（优先丢弃低优先级流量）</text>
          <rect class="dd-mask" x="1228" y="168" width="168" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1228" y="168" width="168" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1312" y="200" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">执行业务并释放并发槽位</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="1432" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-input" x="275" y="340" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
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

**生产级防御架构（Stripe / AWS 模式）**：
1. **单租户并发限流器（In-Flight Concurrency Cap）**：使用带短安全 TTL 的 Redis 原子计数器或租约，追踪每个 API Key 当前正在执行中的请求数（例如单租户最多允许 20 个并发在途请求）。请求进入时 `+1`，在 `finally` 块中 `-1`。一旦某个租户的查询卡死，它最多只能占用 20 个工作线程/数据库连接，实现故障舱壁隔离（Bulkhead Pattern）。
2. **基于优先级的主动负载卸载（Priority-Aware Load Shedding）**：当服务器整体 CPU、事件循环延迟或数据库连接池利用率超过 85% 时（可通过基于 Little's Law 的自适应算法监测），在网关层主动以 `503 Service Unavailable` 快速拒绝低优先级流量（埋点上报、后台同步、免费版批量任务），死保核心交易链路（`POST /checkout`、`POST /payments`）存活。

### 3. 零停机双 Key 密钥轮换（Dual-Key Rotation）与细粒度权限作用域（Scoped Tokens）

API Key 的生成、存储和轮换方式，决定了密钥泄露时只是一次普通告警，还是演变成灾难性的数据泄露事故。

#### 绝不在数据库中明文存储 API Key

必须像对待用户密码一样对待 API Secret Key。如果攻击者通过 SQL 注入或备份泄露拖库拿到了你的 `api_keys` 表，明文存储的 Key 会让他们立即冒充所有企业客户。
- **前缀 + 哈希模式（GitHub / Stripe / Slack 标准实践）**：将密钥设计为"可读前缀 + 密钥 ID + 随机密钥 + 校验和"格式，例如 `sk_live_7f9a2b_98xK2mP4qR7vL1nZ...`。
  - 固定前缀（`sk_live_`、`sk_test_`）让 GitHub Secret Scanning 和本地 pre-commit 钩子能通过正则瞬间识别误提交到代码仓库的密钥。
  - 数据库中仅存储 `key_prefix`（`sk_live_7f9a2b`）和完整密钥的 `SHA-256`（或 HMAC-SHA256）哈希值。完整密钥仅在创建成功的那一次向开发者展示。

#### 零停机双活密钥轮换（Rolling Key Rotation）

在生产环境中，如果客户需要轮换疑似泄露或即将过期的 API Key，若在生成新 Key 的瞬间立刻作废旧 Key，客户尚未完成滚动发布的服务端实例会立刻大面积报错停机。

```
零停机密钥轮换时间线：
1. 旧密钥 Key A 正在生产环境运行。
2. 客户在控制台点击"轮换密钥（Roll Key，设置 24 小时宽限期）"：
   - 服务端生成新密钥 Key B（立即生效）。
   - 服务端将 Key A 的过期时间设为 `expires_at = NOW() + 24 小时`（此时 Key A 与 Key B 同时有效！）。
3. 客户将 Key B 灰度部署到所有服务器集群，并在监控面板确认 Key A 的调用量降为 0。
4. 客户点击"立即作废 Key A"（或等待 24 小时倒计时结束后自动作废）。
```

#### 细粒度权限作用域（Scoped Fine-Grained Tokens）

永远不要只给账户签发一把拥有全站最高权限的"万能钥匙"。应允许客户创建多把独立的 API Key 并绑定：
- **资源与操作作用域（Scopes）**：如 `orders:read`、`payments:write`、`webhooks:manage`（确保嵌入在数据分析脚本里的只读 Key 即使泄露也无法发起退款）。
- **环境严格隔离**：严格区分测试沙箱密钥 `sk_test_...` 与生产密钥 `sk_live_...`。
- **可选 IP 白名单**：支持企业客户将高权限 Key 绑定到固定的服务器出口 CIDR 网段（如 `203.0.113.0/24`）。

## 速查表

| 场景               | 限流与防护策略                                                    |
| ------------------ | ----------------------------------------------------------------- |
| 公开 / 合作伙伴 API | 按计算成本的加权令牌桶 + 单租户并发在途请求上限                   |
| LLM / AI 接口      | 双桶限流：`RPM`（每分钟请求数）+ `TPM`（每分钟 Token 数）+ 并发上限 |
| 登录 / 认证端点    | 双层限流：按 `(IP, 用户名)` 严格限制 + 按纯 IP 宽松上限（防 NAT 误伤） |
| Webhook 接收端     | 快速返回 `202 Accepted` → 持久化消息队列（SQS/Kafka）→ 限速消费   |
| 数据库慢查询保护   | 单租户在途并发上限（舱壁隔离）+ 基于优先级的 `503` 负载卸载       |
| API Key 存储与轮换 | 前缀（`sk_live_`）+ 数据库存 SHA-256 哈希 + 轮换时新旧双 Key 宽限期 |

| 算法 / 限流器 | 适用场景                                     |
| ------------- | -------------------------------------------- |
| 固定窗口      | 简单内部计数器、粗粒度的每小时/每日配额      |
| 滑动窗口      | 消除边界双倍突发的平滑限流                   |
| 令牌桶 / GCRA | 允许短时突发、控制平均速率并支持按点数的加权扣费 |
| 并发限流器    | 保护数据库连接池与工作线程池不被慢查询拖垮   |
