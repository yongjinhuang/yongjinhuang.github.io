# 实时协作办公空间与文档 SaaS 业务逻辑（Notion / Figma 模式）

## 这是什么？

实时协作办公空间与文档 SaaS 平台（Notion、Figma、Linear、Coda、飞书文档、Miro）用云端原生的**多玩家块树（Block Tree）**与**场景图节点画布（Scene-Graph Node Canvas）**取代了传统的本地静态文件。数十名团队成员可以同时在同一个活文档中输入排版、拖拽嵌套块、在动态移动的文本区间上锚定行内评论、通过能力链接（Capability Link）跨组织边界共享内容，并在多层级的树状空间（`组织 Organization -> 团队空间 Teamspace -> 文件夹 Folder -> 页面 Page -> 子块 Sub-Block`）中沉淀知识库。

在底层架构上，协作办公 SaaS 绝非简单的“富文本编辑器 + WebSocket”，而是将**分布式无冲突状态同步（CRDT / OT）**、**基于关系图的层级权限继承（ReBAC）**与**病毒式席位商业化计费状态机（Editor / Viewer / Guest Seat True-Up）**深度耦合的复杂业务系统。

## 为什么要懂？

实时协作空间已成为现代 B2B SaaS 的标配形态——无论你在构建企业知识库、设计白板、AI 协同画布还是多维表格数据库。如果用传统 CRUD 思维设计这类系统，极易在生产环境引爆经典灾难：

- **“误触编辑席位”引发的病毒式天价账单（Accidental Editor Bill-Shock）**：产品经理将路线图文档设为*“任何拥有链接的 `@acme.com` 成员可编辑”*并甩进 200 人的公司大群。200 名工程师点开链接仅仅为了阅读文档，若系统在页面加载瞬间就将所有打开可编辑链接的访客自动升级为 $16/月的付费编辑席位（Billable Editor），月底客户收到近 4 万美元的意外账单会立刻引发激烈投诉与退订。
- **行内评论字符偏移漂移（Character-Offset Drift）**：用户 A 选中段落第 `[40..55]` 个字符（`“预算 120 万”`）添加评论*“请确认该金额”*。5 秒后用户 B 在段首（`offset 0`）插入了 30 个字。若评论锚点绑定的是静态整数下标而非 **CRDT 相对位置（Relative Position）**，高亮黄条会向左错位 30 个字符，挂在完全无关的词句上。
- **CRDT 墓碑（Tombstone）内存膨胀崩盘**：CRDT 算法（Yjs、Automerge）为了保证离线节点重连时确定性合并，删除字符时不会真正抹除数据，而是标记为不可见的**墓碑（Tombstone）**。一份高频迭代两年的周报文档会累积上百万个墓碑，导致仅 4KB 可见文字的文档体积膨胀至 50MB，直接卡死浏览器主线程。
- **关联数据库过滤视图（Filtered View）越权泄密**：HR 在主页面创建了《全员薪资总表》，又在公开页面插入了一个过滤条件为 `部门 == 市场部` 的关联视图并分享给市场部。由于前端渲染会拉取底层表结构与数据源，任何打开浏览器控制台修改查询过滤器的市场部员工都能直接读取高管薪资。

---

## 业务流程与核心机制

### 1. 万物皆块（Block / Node Tree）与字典序分数索引（Fractional Indexing）

现代协作文档不会将整篇页面存为一坨巨大的 HTML 或 Markdown 字符串，而是将每个段落、标题、待办项、表格行或 Figma 图层建模为树状结构中的独立寻址节点（Block/Node）：

```json
{
  "id": "blk_01HXYZ98",
  "workspace_id": "ws_acme",
  "type": "todo_item",
  "parent_id": "page_roadmap_q4",
  "sort_key": "a0V",
  "properties": {
    "title": [["上线企业级 SSO", [["b"]]], [" 本周五截止"]],
    "checked": false
  },
  "alive": true,
  "version": 42
}
```

#### 为什么整数排序列会崩溃？字典序分数索引如何实现 $O(1)$ 移动？

若页面有 500 个子块且用整数列（`position = 1, 2, 3...`）维护顺序，把第 500 块拖拽到第 2 位需要执行 `UPDATE blocks SET position = position + 1 WHERE position >= 2`，一次拖拽改写 498 行记录，多人并发拖拽时锁冲突与死锁频发。

生产级引擎（Figma、Linear、Notion）普遍采用**字典序分数索引（Lexicographical Fractional Indexing）**：
- 每个块存储一个 Base-62 字符串 `sort_key`（如 `"a0"`、`"a1"`、`"a2"`）。
- 当把一个块插入到 `"a0"` 与 `"a1"` 之间时，客户端直接计算两者的字典序中点字符串 `"a0V"`，**仅需更新被移动那 1 个块的记录**（$O(1)$ 写入）。
- **并发中点碰撞防抖（Client Jitter）**：若两名离线用户同时在 `"a0"` 与 `"a1"` 之间插入新块，双方都会算出 `"a0V"`。生产级算法会在中点后追加 2～4 位确定性客户端标识或随机抖动后缀（`"a0V_c1"` vs `"a0V_c2"`），确保全局全序且永不冲突。
- **跨节点移动的环路检测（Cycle Guard）**：当用户 1 将文件夹 A 拖入文件夹 B，同时用户 2 将文件夹 B 拖入文件夹 A 时，并发修改 `parent_id` 会形成脱离根节点的死循环孤岛（`A <-> B`）。服务端事务在提交 `parent_id` 变更前必须加祖先路径锁执行环路检测，或采用带移动撤销日志的 **Tree CRDT** 算法。

---

### 2. 多人在线状态与瞬态光标通道（Ephemeral Awareness Channel）

协作空间在 WebSocket 连接上严格隔离两条实时数据平面：

| 数据平面 | 传输内容示例 | 持久化与可靠性要求 | 发送频率与扇出策略 |
| :--- | :--- | :--- | :--- |
| **1. 持久文档状态通道（CRDT / OT）** | 文本增删、块属性修改、节点拖拽重排、评论锚点变更 | **100% 持久可靠**：写入 WAL 与对象存储，严格保证因果顺序与离线重连合并 | 事件驱动触发；经 Yjs / Automerge 或中心 OT 序列器合并 |
| **2. 瞬态感知通道（Awareness / Presence）** | 鼠标实时 `(x, y)` 画布坐标、文本高亮选区、当前聚焦块边框、正在输入状态 | **零数据库持久化**：仅驻留房间网关内存，网络拥塞时可直接丢包 | 客户端节流至 `15–20 Hz`（每 50–66ms）上报；接收端通过**三次样条/弹簧插值**渲染出 `60–120 fps` 丝滑光标轨迹 |

#### “500 人全员大会文档风暴”与旁观者溢出模式（Spectator Overflow Mode）

当公司开全员大会、500 名员工同时打开同一份会议纪要时，若每个客户端以 20 Hz 向其余 499 人广播鼠标移动，房间网关每秒需扇出 $500 \times 499 \times 20 \approx 500\text{ 万}$条消息，瞬间打挂网关与浏览器主线程。
1. **活跃协作者广播上限（Active-Editor Cap）**：仅允许房间内**前 $K$ 名活跃编辑者**（如 $K = 50$，最近 60 秒内有键盘输入或选区操作的用户）广播实时光标。
2. **旁观者降级模式（Spectator Mode）**：第 51 名之后的访客自动进入旁观模式——仍能实时接收文档正文变更（按 250ms 微批合并推送），但不再发送或渲染个人浮动光标，顶部头像栏聚合显示为 `“+450 人正在浏览”`。

---

### 3. 层级 ACL 权限继承（ReBAC）与打破继承边界

企业知识库呈现深层有向图结构：`Organization -> Teamspace -> Folder -> Page -> Sub-Page -> Block`。判断用户对深层节点的最终有效权限（`read` / `comment` / `edit` / `manage`），通常基于 Google Zanzibar 风格的**关系型访问控制（ReBAC）**：

```html preview title="层级 ACL 权限继承（ReBAC）与打破继承边界"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>层级 ACL 权限继承（ReBAC）与打破继承边界</title>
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
    <h1>层级 ACL 权限继承（ReBAC）与打破继承边界</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1200" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="43-collaborative-workspace-saas-0-0-title 43-collaborative-workspace-saas-0-0-desc">
        <title id="43-collaborative-workspace-saas-0-0-title">层级 ACL 权限继承（ReBAC）与打破继承边界</title>
        <desc id="43-collaborative-workspace-saas-0-0-desc">3. 层级 ACL 权限继承（ReBAC）与打破继承边界：Architecture图，展示 工作空间 Workspace: Acme Corp 默认规则: 全员 = Viewer, 团队空间 Teamspace: 产研中心 群组授权: eng_team = Editor, 父页面 Page: Q4 架构规划 继承权限: eng_team = Editor, 子页面 Sub-Page: 并购标的评估 🔒 打破继承 break_inheri</desc>
        <defs>
          <pattern id="43-collaborative-workspace-saas-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="43-collaborative-workspace-saas-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="43-collaborative-workspace-saas-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="43-collaborative-workspace-saas-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="43-collaborative-workspace-saas-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#43-collaborative-workspace-saas-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 608,152 V 184 Q 608,188 604,188 H 604 Q 600,188 600,192 V 272" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-collaborative-workspace-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 604,332 V 360 Q 604,368 596,368 H 480 Q 472,368 472,376 V 452" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-collaborative-workspace-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 476,512 V 544 Q 476,548 472,548 H 472 Q 468,548 468,552 V 616" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-collaborative-workspace-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 507,692 V 720 Q 507,728 515,728 H 564 Q 572,728 572,736 V 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-collaborative-workspace-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 437,692 V 736 Q 437,744 429,744 H 313 Q 305,744 305,752 V 840" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#43-collaborative-workspace-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 344,140 V 199 Q 344,204 339,204 H 339 Q 334,204 334,209 V 272" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-collaborative-workspace-saas-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 338,328 V 376 Q 338,384 346,384 H 466 a 6,6 0 0,1 12,0 H 740 Q 748,384 748,392 V 752 Q 748,760 740,760 H 578 a 6,6 0 0,0 -12,0 H 359 Q 351,760 351,768 V 840" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#43-collaborative-workspace-saas-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 309,908 V 948 Q 309,956 317,956 H 322 Q 330,956 330,964 V 1040" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-collaborative-workspace-saas-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 355,908 V 964 Q 355,972 363,972 H 604 Q 612,972 612,980 V 1040" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-collaborative-workspace-saas-0-0-arrow)"/>
        <path data-motion-item data-step="5" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 338,328 V 376 Q 338,384 346,384 H 466 a 6,6 0 0,1 12,0 H 740 Q 748,384 748,392 V 752 Q 748,760 740,760 H 578 a 6,6 0 0,0 -12,0 H 359 Q 351,760 351,768 V 840"/>
        <rect class="dd-mask" x="338" y="991" width="120" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="398" y="1002" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">是 (私有子树隔离)</text>
        <rect class="dd-mask" x="424" y="951" width="120" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="484" y="962" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">否 (标准向上继承)</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 工作空间 Workspace: Acme Corp, 1. 优先检查组织级封禁 / 显式拒绝 (Explicit Deny)">
          <rect class="dd-mask" x="508" y="76" width="200" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="508" y="76" width="200" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="608" y="102" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">工作空间 Workspace: Acme</text>
          <text class="dd-txt-ink" x="608" y="117" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Corp</text>
          <text class="dd-txt-muted" x="608" y="135" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">默认规则: 全员 = Viewer</text>
          <rect class="dd-mask" x="232" y="84" width="224" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="232" y="84" width="224" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="344" y="109" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">1. 优先检查组织级封禁 / 显式拒绝</text>
          <text class="dd-txt-ink" x="344" y="124" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Explicit Deny)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 团队空间 Teamspace: 产研中心, 2. 收集目标节点上的直接授权 (Direct Grants)">
          <rect class="dd-mask" x="488" y="272" width="224" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="488" y="272" width="224" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="600" y="297" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">团队空间 Teamspace: 产研中心</text>
          <text class="dd-txt-muted" x="600" y="315" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">群组授权: eng_team = Editor</text>
          <rect class="dd-mask" x="232" y="272" width="204" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="232" y="272" width="204" height="56" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="334" y="297" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">2. 收集目标节点上的直接授权</text>
          <text class="dd-txt-ink" x="334" y="312" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Direct Grants)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 父页面 Page: Q4 架构规划">
          <rect class="dd-mask" x="360" y="452" width="224" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="360" y="452" width="224" height="60" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="472" y="477" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">父页面 Page: Q4 架构规划</text>
          <text class="dd-txt-muted" x="472" y="495" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">继承权限: eng_team = Editor</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 子页面 Sub-Page: 并购标的评估">
          <rect class="dd-mask" x="360" y="616" width="224" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="360" y="616" width="224" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="472" y="642" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">子页面 Sub-Page: 并购标的评估</text>
          <text class="dd-txt-muted" x="472" y="660" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">🔒 打破继承 break_inheritance</text>
          <text class="dd-txt-muted" x="472" y="675" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">= TRUE · 显式白名单: alice…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 孙页面 Sub-Sub-Page: 估值财务模 型, 当前节点是否开启">
          <rect class="dd-mask" x="456" y="828" width="232" height="92" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="456" y="828" width="232" height="92" rx="20" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <text class="dd-txt-ink" x="572" y="854" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">孙页面 Sub-Sub-Page: 估值财务模</text>
          <text class="dd-txt-ink" x="572" y="869" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">型</text>
          <text class="dd-txt-muted" x="572" y="887" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">继承自 P2 + 外部访客授权: ·</text>
          <text class="dd-txt-muted" x="572" y="902" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">banker@advisor.io = Comment…</text>
          <rect class="dd-mask" x="252" y="840" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="252" y="840" width="152" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="260" y="846" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="280" y="855" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="328" y="877" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">当前节点是否开启</text>
          <text class="dd-txt-muted" x="328" y="895" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">break_inheritance?</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: 3a. 停止向上回溯!, 3b. 沿 parent_id 向上递归;">
          <rect class="dd-mask" x="216" y="1040" width="228" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="216" y="1040" width="228" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="330" y="1066" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">3a. 停止向上回溯!</text>
          <text class="dd-txt-muted" x="330" y="1084" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">忽略上层 Teamspace/Workspace</text>
          <text class="dd-txt-muted" x="330" y="1099" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">宽泛授权</text>
          <rect class="dd-mask" x="496" y="1040" width="232" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="1040" width="232" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="612" y="1066" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">3b. 沿 parent_id 向上递归;</text>
          <text class="dd-txt-muted" x="612" y="1084" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">计算 MAX(当前节点直接角色, 父节点</text>
          <text class="dd-txt-muted" x="612" y="1099" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">有效角色)</text>
        </g>
        <line class="dd-rule" x1="40" y1="1148" x2="920" y2="1148" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1164" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1176" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1184" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="155" y="1176" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="175" y="1184" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-external" x="285" y="1176" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="305" y="1184" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-focal" x="405" y="1176" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="425" y="1184" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

#### 极易踩坑的三大权限边界问题

1. **“私有父页面下的共享子页面”面包屑标题泄密**：高管在私有父页面《Q4 部门裁员计划》（`break_inheritance = true`）下创建了子页面《补偿金常见问题》，并将该子页面单独分享给外部人事顾问。如果顶部导航面包屑直接返回 `高管空间 / Q4 部门裁员计划 / 补偿金常见问题`，父页面标题就会造成严重泄密！
   - **安全铁律**：当用户对子节点 `Node C` 有权限、但对父节点 `Parent P` 无权限时，服务端接口必须**脱敏抹除父节点的标题、图标与元数据**，面包屑仅渲染 `私有页面 / 补偿金常见问题`，并在侧边栏将其挂载于“与我共享（Shared with Me）”虚拟根目录下。
2. **跨权限边界拖拽移动页面**：当用户把私有文件夹下的页面拖入公开团队空间时，页面的受众范围瞬间扩大。前端必须对比 `effective_principals(new_parent)` 与 `old_parent`，弹出二次确认框（*“移动后将向产研中心 140 名成员授予编辑权限”*）。
3. **关联数据库的过滤视图（Filtered Linked View）不是安全边界**：在共享页面中嵌入“仅显示 `负责人 == 当前用户`”的数据库视图，仅仅是前端查询过滤。若要实现真正的数据隔离，服务端必须强制校验用户对底层源数据库的完整读权限（并在分享时明确警告），或者在服务端实现**行级安全策略（Row-Level ACL）/ 视图能力代理查询**。

---

### 4. 基于 CRDT 相对位置（Relative Positions）的行内评论锚定

当用户在协作段落中划选一段文字点击**“添加评论”**时，如何持久化高亮锚点？
- **错误做法（存绝对字符偏移量）**：存储 `{ block_id: "b1", start_index: 24, end_index: 39 }`。只要协作者在段首插入 12 个字符，`24..39` 就会整体错位。
- **生产级方案（绑定 CRDT 逻辑字符 ID）**：在序列 CRDT（如 Yjs 的 YATA 或 Automerge 的 RGA）中，历史上插入的每一个字符都拥有全局唯一且不可变的**逻辑项标识 `(client_id, lamport_clock)`**。
  - 评论锚点不存数组下标，而是存储起止字符的 CRDT ID：`{ start_item: (client_7, clock_104), end_item: (client_7, clock_119) }`。
  - 无论其他人在段落上方或下方并发插入、删除多少文字，客户端都能在 $O(\log N)$ 时间内将 `(client_7, clock_104)..(client_7, clock_119)` 解析还原为准确的当前字符区间。
  - **被评论文本被整段删除的兜底处理**：若协作者删光了被评论的整句话，对应 CRDT 项变为墓碑（`deleted = true`），解析出的区间长度变为 `0`。此时利用创建评论时冗余保存的**原文引用快照（`quoted_text_snapshot`）**，将该评论串优雅移入页面顶部的**“已归档 / 原文已删除”**抽屉中，确保讨论上下文永不丢失。

---

## 核心术语表

| 术语 | 业务与技术含义 |
| :--- | :--- |
| **Block Tree / Scene Graph** | 将文档或设计画布表示为细粒度有类型节点（段落、表格行、矢量画板）组成的树，而非单一文本大字段 |
| **Fractional Indexing（分数索引）** | 用字典序字符串（`"a0"`, `"a0V"`, `"a1"`）表示同级节点顺序，实现单行写入的 $O(1)$ 插入与拖拽重排 |
| **CRDT（无冲突复制数据类型）** | 支持多端离线/并发编辑并在无中心锁条件下确定性收敛为一致状态的数据结构（如 Yjs、Automerge） |
| **Tombstone（CRDT 墓碑）** | 删除字符或节点时保留在 CRDT 内部的软删除标记，用于保障离线节点重连时的相对位置定界 |
| **Relative Position（相对位置锚点）** | 将行内评论或光标选区绑定至不可变的 CRDT 字符项 ID `(client_id, clock)`，彻底消除并发编辑偏移漂移 |
| **Awareness Channel（瞬态感知通道）** | 不落盘、允许丢包的内存级广播流，专用于同步高频鼠标坐标、选区高亮与在线头像 |
| **ReBAC（关系型访问控制）** | 通过遍历图关系（`用户 -> 属于团队 -> 拥有文件夹 -> 包含页面`）动态解析最终权限的模型 |
| **Breaking Inheritance（打破权限继承）** | 关闭子节点对上层父容器（工作空间/团队空间）宽泛权限的继承，仅允许显式授权列表中的主体访问 |
| **Capability Link（能力共享链接）** | 携带加密令牌的分享链接，允许持有链接的任何人（或同企业域名成员）获得查看、评论或编辑权限 |
| **Provisional Editor（临时编辑席位）** | 允许用户零阻力立即开始编辑，同时给予企业管理员在账单出账前 7～14 天审核批准或免费降级为只读席位的宽限期 |
| **External Guest（外部单页访客）** | 仅被邀请至特定单页的外部合作伙伴（通常按付费席位配比免费赠送额度），区别于拥有全空间访问权的企业正式成员 |

---

## 常见架构与业务模式

### 模式 1：双层持久化架构 —— 热增量操作日志（WAL）+ 冷压缩快照（Compacted Snapshot）

如果每次打开文档都从头重放 25 万条历史按键记录，前端解析需要数秒；反之，如果每敲一个字都把 5MB 的完整文档快照重写进 PostgreSQL/S3，存储写入吞吐会瞬间被打爆。
1. **热增量操作日志（WAL）**：房间活跃编辑期间，WebSocket 网关每几百毫秒将二进制 CRDT 增量包（`100–500 Bytes`）追加写入高速存储（Redis Streams / DynamoDB / Postgres WAL 表）。
2. **空闲异步合并快照（Snapshot Compaction）**：当房间所有连接断开满 60 秒或增量包累计满 `500 条` 时，后台 Worker 将增量合并进基础状态，生成最新的 `snapshot_vN.bin` 上传至对象存储（S3/R2），并清理已合并的 WAL 记录。
3. **极速冷启动**：后续用户打开文档时，直接从 CDN 拉取 `snapshot_vN.bin`，再补齐序号 `seq > N` 的少量尾部 WAL 即可。

### 模式 2：智能版本历史聚合（Session Checkpoint Coalescing）

“历史版本”侧边栏若直接展示 4 万条单字符级别的 CRDT 修改，对人类毫无意义。生产系统按**同一用户在 10 分钟滑动静默窗口内（最长不超过 30 分钟硬边界）**将连续按键聚合为一个可读的“编辑会话版本”；同时在**手动保存命名版本**、**权限变更**、**单次大批量删除（删去 >20% 块）**或**外部访客首次编辑**时强制打下独立快照点。

---

## 常见踩坑与边界情况

- **复制粘贴块 ID 冲突**：用户在页面内复制 10 个块并粘贴（或复用页面模板）时，客户端必须递归为所有新块重新生成全新 UUID，并重写块间的内部引用关系后再提交 CRDT 事务，严禁复用源 `block_id`。
- **多人协作中的撤销栈串扰（`Ctrl+Z` 陷阱）**：Alice 在段尾打了一行字，Bob 紧接着在页面顶部改了标题，此时 Alice 按下 `Ctrl+Z`——如果使用全局操作栈，Alice 会把 **Bob 刚改的标题**给撤销掉！多人编辑器必须使用**限定本地源的撤销管理器（Local-Origin Undo Manager，如 `Y.UndoManager` 绑定 `origin == local_client_id`）**，仅逆转当前用户自己产生的操作。
- **离线编辑期间权限被吊销的竞态漏洞**：前员工在飞机模式下离线编辑敏感情报文档 3 小时，期间管理员已将其移出企业空间。当其重连尝试推送 3 小时的离线 CRDT 增量包时，同步网关必须在**每个 WebSocket 数据帧入站时实时复核 ACL 权限**，立即拒绝合并并下发 `403 Access Revoked` 指令清空其本地 IndexedDB 缓存。
- **“私人邮箱冒充外部免费访客”逃单漏洞**：为逃避 50 名员工每人 $20/月的席位费，某企业仅购买 1 个管理员席位（`boss@corp.com`），然后用 49 名员工的个人 `@gmail.com` 邮箱将其作为“免费外部访客（Free Guest）”邀请进根文件夹。防御策略包括：限制单付费席位可携带的免费访客配比（如 `1:5`）、禁止 Guest 访问 Teamspace 根目录，以及对长期从同一办公网 IP / 设备指纹登录的高频同源 Guest 触发合规席位转化提醒。

---

## 行业实战教训与非直观最佳实践

### 1. 能力链接共享与“误触编辑席位”病毒式账单惊吓（Viral Bill-Shock）

在 PLG（产品驱动增长）协作软件（Figma、Notion、Miro）中，用户点击“分享”，将链接设为**“任何 `@acme.com` 成员可通过链接编辑”**并发到公司大群：
1. 120 名同事点开链接仅仅为了**浏览**方案。
2. 若后端因链接携带 `capability = edit`，在页面打开瞬间就将这 120 人写入付费成员表并调用 Stripe 接口增加 120 个付费席位，月底客户收到数万美元的意外账单会引发强烈反弹。

**生产级最佳实践 —— 默认只读入场（View-First Entry）+ 临时席位对账宽限期状态机：**

```html preview title="能力链接共享与“误触编辑席位”病毒式账单惊吓（Viral Bill-Shock）"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>能力链接共享与“误触编辑席位”病毒式账单惊吓（Viral Bill-Shock）</title>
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
    <p class="eyebrow">State Machine · Product Growth</p>
    <h1>能力链接共享与“误触编辑席位”病毒式账单惊吓（Viral Bill-Shock）</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 596" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="43-collaborative-workspace-saas-1-1-title 43-collaborative-workspace-saas-1-1-desc">
        <title id="43-collaborative-workspace-saas-1-1-title">能力链接共享与“误触编辑席位”病毒式账单惊吓（Viral Bill-Shock）</title>
        <desc id="43-collaborative-workspace-saas-1-1-desc">1. 能力链接共享与“误触编辑席位”病毒式账单惊吓（Viral Bill-Shock）：State Machine图，展示 [start], ViewerSeat, ProvisionalEditor, BillableEditor 之间的关系与流转。</desc>
        <defs>
          <pattern id="43-collaborative-workspace-saas-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="43-collaborative-workspace-saas-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="43-collaborative-workspace-saas-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="43-collaborative-workspace-saas-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="43-collaborative-workspace-saas-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#43-collaborative-workspace-saas-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 496,64 V 76 Q 496,84 504,84 H 527 Q 535,84 535,92 V 160" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#43-collaborative-workspace-saas-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 504,224 V 236 Q 504,244 512,244 H 513 Q 521,244 521,252 V 304" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-collaborative-workspace-saas-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 496,368 V 380 Q 496,388 504,388 H 519 Q 527,388 527,396 V 448" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-collaborative-workspace-saas-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 471,304 V 268 Q 471,260 463,260 H 404 Q 396,260 396,252 V 108 Q 396,100 404,100 H 457 Q 465,100 465,108 V 160" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-collaborative-workspace-saas-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 481,448 V 412 Q 481,404 473,404 H 388 Q 380,404 380,396 V 124 Q 380,116 388,116 H 390 a 6,6 0 0,1 12,0 H 459 a 6,6 0 0,1 12,0 H 492 Q 500,116 500,124 V 160" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#43-collaborative-workspace-saas-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 496,64 V 76 Q 496,84 504,84 H 527 Q 535,84 535,92 V 160"/>
        <rect class="dd-mask" x="543" y="115" width="156" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="621" y="126" fill="#bf4520" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">用户点开 &quot;拥有链接者可…</text>
        <rect class="dd-mask" x="529" y="267" width="144" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="601" y="278" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">用户点击 &quot;编辑&quot; 按钮…</text>
        <rect class="dd-mask" x="535" y="411" width="156" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="613" y="422" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">管理员批准 或 宽限期满…</text>
        <rect class="dd-mask" x="232" y="173" width="156" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="310" y="184" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">管理员一键 &quot;降级回只读…</text>
        <rect class="dd-mask" x="208" y="253" width="164" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="290" y="264" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">管理员通过 SCIM / 席位…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Transition">
          <circle class="dd-filled-dia" cx="496" cy="56" r="6" fill="#2d3142"/>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: ViewerSeat">
          <rect class="dd-mask" x="424" y="160" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="424" y="160" width="152" height="64" rx="8" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="432" y="166" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="450" y="175" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="500" y="203" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ViewerSeat</text>
          <text class="dd-wm-accent" x="568" y="218" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: ProvisionalEditor">
          <rect class="dd-mask" x="416" y="304" width="160" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="416" y="304" width="160" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="424" y="310" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="442" y="319" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="496" y="347" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ProvisionalEditor</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: BillableEditor">
          <rect class="dd-mask" x="424" y="448" width="152" height="64" rx="8" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="424" y="448" width="152" height="64" rx="8" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="432" y="454" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="450" y="463" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STATE</text>
          <text class="dd-txt-ink" x="500" y="491" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">BillableEditor</text>
        </g>
        <line class="dd-rule" x1="40" y1="544" x2="920" y2="544" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="560" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="572" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="580" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="572" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="580" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

1. **只读态延迟升级（Lazy Seat Upgrade）**：通过可编辑链接打开文档时，永远以 `$0 Viewer` 身份加载，仅当用户实际发生写操作或主动点击“进入编辑模式”时才触发席位状态转换。
2. **临时编辑者宽限期（Provisional Grace Window）与席位硬上限**：新触发编辑的用户先进入**临时编辑者（Provisional Editor）**状态，企业管理员在账单结算前 7～14 天收到汇总通知，可一键将误触同事降级回 Viewer 且**不产生任何费用**；同时支持企业开启“席位硬上限（Hard Cap）”或“升级需管理员审批”策略。

---

### 2. CRDT 墓碑压缩（Tombstone Compaction）与安全世代水位线（Safe Epoch Watermark）

一份仅 4KB 可见文字的团队周报文档，连续两年每周由 15 名工程师删掉上周内容重写新内容。由于序列 CRDT 删除字符只将标志位置为 `deleted = true`（保留墓碑以供离线节点定位），100 周后文档内会堆积 **180 万个墓碑节点**，二进制体积膨胀至 `35 MB`，每次打开页面主线程阻塞超过 4 秒。

**如何在不破坏离线节点合并的前提下安全清理墓碑：**
1. **维护文档压缩世代号（Compaction Epoch）**：每次执行深度去墓碑压缩时，将文档世代号单调递增（`epoch = 12 -> 13`）。
2. **空闲窗口回收冷墓碑**：当文档连续 24 小时无活跃连接且墓碑占比超过 `10:1` 时，后台压缩任务剥离早于**安全保留窗口（如 14 天）**的冷墓碑，重新编码生成轻量化的 `epoch = 13` 快照，同时将 `epoch = 12` 归档至冷存储供历史版本回放。
3. **超期离线客户端安全分叉（Forked Recovery Page）**：若某台笔记本电脑断网 21 天后重连，携带基于 `epoch = 12` 的未同步修改（低于当前文档支持的最小世代 `epoch = 13`），服务端拒绝直接执行二进制 CRDT 合并（避免悬挂指针破坏文档树），而是将该用户的离线增量自动另存为一篇**分叉恢复子页面**（`“离线修改恢复副本 — 10月12日”`），并为其干净加载最新的 `epoch = 13` 主文档。

---

## 速查参考

| 核心架构挑战 | 生产环境标准解法 |
| :--- | :--- |
| **同级块/图层拖拽排序** | **字典序分数索引（Fractional Indexing）**（`"a0"`, `"a0V"`, `"a1"`）配合客户端抖动后缀，单行更新 $O(1)$ 完成插入与重排 |
| **多人实时光标与在线状态** | 独立**瞬态感知通道（Awareness Channel）**（客户端 15–20 Hz 节流上报 + 接收端 60fps 样条插值）；限制前 50 名活跃广播者，超限自动转入**旁观者模式** |
| **多人协作中的撤销/重做** | **本地源撤销管理器（Local-Origin Undo Manager）**（仅匹配 `origin == local_client_id`），确保 `Ctrl+Z` 绝不误撤队友的并发修改 |
| **行内评论锚定防漂移** | 将评论起止锚点绑定至不可变的 **CRDT 逻辑字符项 ID `(client_id, clock)`**，并冗余保存 `quoted_text_snapshot` 应对原文整段删除 |
| **层级权限继承与隔离** | 类 Zanzibar **ReBAC** 图遍历 + `break_inheritance` 私有子树开关；对无权限的父级面包屑强制脱敏（显示为 `私有页面 / 子页面`） |
| **防范病毒式账单惊吓** | 可编辑链接**默认只读入场（View-First）** + **临时编辑席位宽限期（Provisional Grace Window）**（出账前允许管理员免费降级误触者） |
| **CRDT 墓碑体积膨胀** | WAL 增量日志 + S3 快照双层存储；空闲期执行**带世代水位线的墓碑压缩（Epoch Compaction）**，超期离线重连自动派生恢复子页面 |
