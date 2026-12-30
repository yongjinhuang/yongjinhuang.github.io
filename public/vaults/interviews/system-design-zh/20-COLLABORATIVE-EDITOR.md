# 设计协同编辑器（Google Docs）

## 目录

1. [需求澄清](#1-需求澄清)
2. [API 设计](#2-api-设计)
3. [数据模型](#3-数据模型)
4. [高层架构](#4-高层架构)
5. [Operational Transform (OT)](#5-operational-transform-ot)
6. [CRDT：无冲突复制数据类型](#6-crdt无冲突复制数据类型)
7. [OT 与 CRDT 决策矩阵](#7-ot-与-crdt-决策矩阵)
8. [实时同步协议](#8-实时同步协议)
9. [冲突解决的具体示例](#9-冲突解决的具体示例)
10. [光标和选区状态](#10-光标和选区状态)
11. [文档版本管理与修订历史](#11-文档版本管理与修订历史)
12. [协同环境中的撤销/重做](#12-协同环境中的撤销重做)
13. [权限模型](#13-权限模型)
14. [离线编辑与重连同步](#14-离线编辑与重连同步)
15. [富文本：格式化操作](#15-富文本格式化操作)
16. [扩展策略](#16-扩展策略)
17. [常见面试追问](#17-常见面试追问)

---

## 1. 需求澄清

### 功能需求

| 功能         | 描述                                               |
| ------------ | -------------------------------------------------- |
| 实时协同编辑 | 多个用户同时编辑同一文档，变更在 < 500ms 内可见    |
| 富文本格式化 | 加粗、斜体、下划线、标题、列表、表格、内联图片     |
| 光标显示     | 实时查看其他用户的光标和文本选区                   |
| 评论和建议   | 内联评论、线程回复、带接受/拒绝功能的建议编辑      |
| 修订历史     | 完整的版本历史；恢复任意历史版本；查看版本间的差异 |
| 撤销 / 重做  | 每个用户独立的撤销栈，不会撤销协作者的更改         |
| 共享和权限   | 文档级和链接级的所有者、编辑者、评论者、查看者角色 |
| 离线编辑     | 离线状态下继续编辑；重新连接时同步                 |
| 导出         | 导出为 DOCX、PDF、纯文本、HTML                     |
| 搜索         | 对用户有权访问的所有文档进行全文搜索               |

### 非功能需求

| 属性         | 目标                                              |
| ------------ | ------------------------------------------------- |
| 本地延迟     | < 100ms：用户自己的按键立即显示（乐观本地应用）   |
| 远程同步延迟 | 正常网络条件下，协作者在 < 500ms 内看到变更       |
| 一致性       | 最终收敛：所有客户端必须达到相同状态              |
| 可用性       | 99.99% 在线时间（每年 < 53 分钟停机）             |
| 离线支持     | 无限制的离线编辑；重连时合并且不丢失数据          |
| 持久性       | 零数据丢失；每个操作在确认前持久化                |
| 可扩展性     | 1 亿文档，1000 万 DAU，3000 万并发 WebSocket 连接 |

### 规模估算

```
用户和文档：
  总文档数：              100M
  日活用户（DAU）：       10M
  峰值并发会话：          3M
  每文档平均编辑者：      3 个并发

操作量：
  活跃用户：              3M（峰值）
  每用户每分钟操作数：    50 次按键/分钟 ≈ 1 次操作/秒
  峰值操作数/秒：         3M 次操作/秒（全系统）
  每台 WebSocket 服务器：  ~10K 连接/服务器
  所需 WebSocket 服务器数：3M / 10K = 300 台

存储：
  平均文档大小：          100 KB（文本 + 格式化）
  平均操作大小：          200 字节
  每文档每日操作数：      ~5,000
  每日新操作存储：        100M 文档 x 5K 操作 x 200B = 100 TB/天（过大）
  活跃文档（1%）：        1M 活跃文档每日产生操作
  每日操作存储：          1M x 5K x 200B = 1 TB/天

快照：
  每 500 次操作快照一次：  降低重放开销
  快照大小：              100 KB
  每日新快照数：          1M 活跃文档 x 10 次快照 = 10 次快照
  每日快照存储：          10M x 100 KB = 1 TB/天

带宽：
  3M 并发用户每秒发送 1 次操作，每次 200B = 600 MB/s 入站
  每个操作扇出给平均 3 个协作者 = 1.8 GB/s 出站
```

---

## 2. API 设计

### REST 端点

```
# 文档生命周期
POST   /v1/documents                          创建新文档
GET    /v1/documents/{docId}                  获取文档元数据
PATCH  /v1/documents/{docId}                  更新元数据（标题等）
DELETE /v1/documents/{docId}                  软删除文档

# 文档内容（用于初始加载）
GET    /v1/documents/{docId}/content          获取最新快照 + 待处理操作
GET    /v1/documents/{docId}/content?rev={n}  获取修订版本 n 的快照

# 修订历史
GET    /v1/documents/{docId}/revisions            列出命名版本
POST   /v1/documents/{docId}/revisions            创建命名版本（书签）
GET    /v1/documents/{docId}/revisions/{revId}    获取特定修订版本内容
POST   /v1/documents/{docId}/revisions/{revId}/restore  恢复到修订版本

# 权限 / 共享
GET    /v1/documents/{docId}/permissions          列出访问控制条目
POST   /v1/documents/{docId}/permissions          授予用户或链接访问权限
PATCH  /v1/documents/{docId}/permissions/{permId} 更改角色
DELETE /v1/documents/{docId}/permissions/{permId} 撤销访问权限

# 评论
GET    /v1/documents/{docId}/comments              列出所有评论
POST   /v1/documents/{docId}/comments              创建评论
POST   /v1/documents/{docId}/comments/{id}/replies 回复评论
PATCH  /v1/documents/{docId}/comments/{id}         解决 / 重新打开评论
DELETE /v1/documents/{docId}/comments/{id}         删除评论

# 导出
POST   /v1/documents/{docId}/export          请求体：{ format: "docx"|"pdf"|"txt" }
GET    /v1/exports/{exportId}                轮询状态；就绪时获取下载 URL
```

### WebSocket 协议

WebSocket 连接是协同编辑的主要通道。所有实时事件都通过它传输。

```
# 连接
WS  wss://collab.example.com/v1/documents/{docId}/session
    查询参数：?token={jwt}&clientId={uuid}&rev={lastKnownRev}

# 客户端 -> 服务器消息（JSON）
{
  "type": "op",
  "clientId": "abc-123",
  "rev": 42,               # 客户端基于的修订版本
  "ops": [                 # 操作数组
    {
      "type": "insert",
      "pos": 15,
      "chars": "Hello",
      "attrs": { "bold": true }
    }
  ]
}

{
  "type": "cursor",
  "clientId": "abc-123",
  "selection": { "anchor": 20, "head": 25 }
}

{
  "type": "ack",
  "seq": 7               # 确认收到服务器广播
}

{
  "type": "ping"
}

# 服务器 -> 客户端消息
{
  "type": "op",
  "authorId": "user-789",
  "authorName": "Alice",
  "rev": 43,             # 应用此操作后的新服务器修订版本
  "ops": [ ... ]         # 转换后的操作
}

{
  "type": "cursor",
  "clientId": "user-789",
  "selection": { "anchor": 10, "head": 10 },
  "color": "#FF5733"
}

{
  "type": "ack",
  "rev": 43              # 服务器确认客户端操作，告知客户端新修订版本
}

{
  "type": "snapshot",    # 重连时如果客户端落后太多则发送
  "rev": 500,
  "content": { ... }
}

{
  "type": "presence",    # 文档中的其他用户
  "users": [
    { "userId": "user-789", "name": "Alice", "color": "#FF5733" }
  ]
}

{
  "type": "pong"
}
```

---

## 3. 数据模型

### 文档表

```sql
documents (
  doc_id        UUID         PRIMARY KEY,
  owner_id      UUID         NOT NULL REFERENCES users(user_id),
  title         VARCHAR(500) NOT NULL DEFAULT 'Untitled Document',
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  deleted_at    TIMESTAMPTZ,                   -- 软删除
  latest_rev    INT          NOT NULL DEFAULT 0,
  snapshot_rev  INT          NOT NULL DEFAULT 0,-- 最新快照的修订版本
  word_count    INT,
  is_template   BOOLEAN      NOT NULL DEFAULT false
)
```

### 操作日志（仅追加）

```sql
document_ops (
  doc_id        UUID         NOT NULL REFERENCES documents(doc_id),
  rev           INT          NOT NULL,          -- 服务器分配的修订版本号
  client_id     VARCHAR(64)  NOT NULL,          -- 发送者
  user_id       UUID         NOT NULL,
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  ops_json      JSONB        NOT NULL,           -- 操作数组
  client_rev    INT          NOT NULL,           -- 客户端提交操作时的修订版本
  PRIMARY KEY (doc_id, rev)
)
-- 按 doc_id 哈希分区以实现水平扩展
-- 在 (doc_id, rev) 上建索引以支持顺序重放
```

### 快照

```sql
document_snapshots (
  doc_id        UUID         NOT NULL,
  rev           INT          NOT NULL,
  content_json  JSONB        NOT NULL,   -- 此修订版本的完整文档状态
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  byte_size     INT          NOT NULL,
  PRIMARY KEY (doc_id, rev)
)
-- 大文档存储在对象存储（S3）中；表中保存元数据 + 小文档
```

### 权限

```sql
permissions (
  perm_id       UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  doc_id        UUID         NOT NULL REFERENCES documents(doc_id),
  principal_type VARCHAR(16) NOT NULL,  -- 'user' | 'group' | 'link' | 'domain'
  principal_id  VARCHAR(256),           -- user_id、group_id 或链接 token
  role          VARCHAR(16)  NOT NULL,  -- 'owner' | 'editor' | 'commenter' | 'viewer'
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  created_by    UUID         NOT NULL,
  expires_at    TIMESTAMPTZ,
  UNIQUE (doc_id, principal_type, principal_id)
)
```

### 命名修订版本（版本历史）

```sql
named_revisions (
  revision_id   UUID         PRIMARY KEY DEFAULT gen_random_uuid(),
  doc_id        UUID         NOT NULL,
  rev           INT          NOT NULL,     -- 指向的服务器修订版本
  name          VARCHAR(255),             -- 用户提供的名称（可选）
  created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
  created_by    UUID         NOT NULL,
  is_auto       BOOLEAN      NOT NULL DEFAULT true, -- 自动 vs 手动
  UNIQUE (doc_id, rev)
)
```

### 操作 Schema（JSONB 详情）

```json
{
  "ops": [
    {
      "type": "retain",
      "count": 10
    },
    {
      "type": "insert",
      "chars": "Hello, ",
      "attrs": {
        "bold": true,
        "fontSize": 14
      }
    },
    {
      "type": "delete",
      "count": 3
    },
    {
      "type": "format",
      "count": 5,
      "attrs": {
        "italic": true
      }
    }
  ]
}
```

这是 Delta 格式（由 Quill.js / ProseMirror 使用），它将操作编码为一系列 retain/insert/delete，并带有可选的属性对象。它是可组合的和可逆的。

---

## 4. 高层架构

### 系统组件

```html preview title="系统组件"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>系统组件</title>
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
    <h1>系统组件</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1016" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="20-collaborative-editor-0-0-title 20-collaborative-editor-0-0-desc">
        <title id="20-collaborative-editor-0-0-title">系统组件</title>
        <desc id="20-collaborative-editor-0-0-desc">系统组件：Architecture图，展示 Browser / Client A Local Doc State | OT/CRDT Engine | Pending Op Queue, Browser / Client B Local Doc State | OT/CRDT Engine | Pending Op Queue, Browser / Client C Local Doc State | OT/CRDT Engine | </desc>
        <defs>
          <pattern id="20-collaborative-editor-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="20-collaborative-editor-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="20-collaborative-editor-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="20-collaborative-editor-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="20-collaborative-editor-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#20-collaborative-editor-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 210,132 V 144 Q 210,152 218,152 H 431 Q 439,152 439,160 V 228" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#20-collaborative-editor-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 474,132 V 165 Q 474,168 477,168 H 477 Q 480,168 480,171 V 228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 746,132 V 176 Q 746,184 738,184 H 529 Q 521,184 521,192 V 228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 443,296 V 308 Q 443,316 435,316 H 246 Q 238,316 238,324 V 392" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 484,296 V 329 Q 484,332 487,332 H 487 Q 490,332 490,335 V 392" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 525,296 V 340 Q 525,348 533,348 H 718 Q 726,348 726,356 V 392" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 194,476 V 488 Q 194,496 186,496 H 174 Q 166,496 166,504 V 668" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 446,476 V 504 Q 446,512 438,512 H 222 Q 214,512 214,520 V 668" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 682,476 V 520 Q 682,528 674,528 H 270 Q 262,528 262,536 V 668" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 242,476 V 536 Q 242,544 250,544 H 256 a 6,6 0 0,1 12,0 H 399 Q 407,544 407,552 V 668" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 494,476 V 552 Q 494,560 486,560 H 470 Q 462,560 462,568 V 668" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 730,476 V 568 Q 730,576 722,576 H 525 Q 517,576 517,584 V 668" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 290,476 V 584 Q 290,592 298,592 H 401 a 6,6 0 0,1 12,0 H 456 a 6,6 0 0,1 12,0 H 511 a 6,6 0 0,1 12,0 H 677 Q 685,592 685,600 V 684" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 542,476 V 600 Q 542,608 550,608 H 679 a 6,6 0 0,1 12,0 H 728 Q 736,608 736,616 V 684" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 778,476 V 620 Q 778,624 782,624 H 783 Q 787,624 787,628 V 684" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 468,768 V 788 H 471 V 832" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 210,132 V 144 Q 210,152 218,152 H 431 Q 439,152 439,160 V 228"/>
        <rect class="dd-mask" x="292" y="159" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="324" y="168" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WEBSOCKET</text>
        <rect class="dd-mask" x="488" y="192" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="520" y="201" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WEBSOCKET</text>
        <rect class="dd-mask" x="602" y="165" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="634" y="174" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WEBSOCKET</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Browser / Client A, Browser / Client B, Browser / Client C">
          <rect class="dd-mask" x="96" y="48" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="96" y="48" width="228" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="104" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="122" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="210" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Browser / Client A</text>
          <text class="dd-txt-muted" x="210" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Local Doc State | OT/CRDT Engine |</text>
          <text class="dd-txt-muted" x="210" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pending Op Queue</text>
          <rect class="dd-mask" x="364" y="48" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="364" y="48" width="228" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="372" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="390" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="478" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Browser / Client B</text>
          <text class="dd-txt-muted" x="478" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Local Doc State | OT/CRDT Engine |</text>
          <text class="dd-txt-muted" x="478" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pending Op Queue</text>
          <rect class="dd-mask" x="632" y="48" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="632" y="48" width="228" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="640" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="658" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="746" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Browser / Client C</text>
          <text class="dd-txt-muted" x="746" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Local Doc State | OT/CRDT Engine |</text>
          <text class="dd-txt-muted" x="746" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Pending Op Queue</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Load Balancer (L7)">
          <rect class="dd-mask" x="392" y="228" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="392" y="228" width="176" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="400" y="234" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="416" y="243" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="480" y="265" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load Balancer (L7)</text>
          <text class="dd-txt-muted" x="480" y="283" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Sticky sessions by doc_id</text>
          <text class="dd-wm-accent" x="560" y="290" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Collab Server 1, Collab Server 2, Collab Server N">
          <rect class="dd-mask" x="136" y="392" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="136" y="392" width="204" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="144" y="398" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="158" y="407" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="238" y="431" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Collab Server 1</text>
          <text class="dd-txt-muted" x="238" y="449" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">WS Manager | OT Transform | Op</text>
          <text class="dd-txt-muted" x="238" y="462" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Sequencer | Presence Mgr</text>
          <rect class="dd-mask" x="380" y="392" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="380" y="392" width="204" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="388" y="398" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="402" y="407" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="482" y="431" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Collab Server 2</text>
          <text class="dd-txt-muted" x="482" y="449" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">WS Manager | OT Transform | Op</text>
          <text class="dd-txt-muted" x="482" y="462" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Sequencer | Presence Mgr</text>
          <rect class="dd-mask" x="624" y="392" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="624" y="392" width="204" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="632" y="398" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="646" y="407" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="726" y="431" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Collab Server N</text>
          <text class="dd-txt-muted" x="726" y="449" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">WS Manager | OT Transform | Op</text>
          <text class="dd-txt-muted" x="726" y="462" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Sequencer | Presence Mgr</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Message Broker (Kafka / Redis Pub/Sub), Op Storage DB (PostgreSQL / Spa">
          <rect class="dd-mask" x="112" y="668" width="204" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="112" y="668" width="204" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="120" y="674" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="138" y="683" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="214" y="707" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Message Broker (Kafka /</text>
          <text class="dd-txt-ink" x="214" y="722" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis Pub/Sub)</text>
          <text class="dd-txt-muted" x="214" y="740" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Topics: doc.{docId}.ops,</text>
          <text class="dd-txt-muted" x="214" y="753" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">doc.{docId}.cursor</text>
          <rect class="dd-mask" x="356" y="668" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="356" y="668" width="232" height="100" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="364" y="674" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="378" y="683" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="472" y="707" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Op Storage DB (PostgreSQL /</text>
          <text class="dd-txt-ink" x="472" y="722" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Spanner)</text>
          <text class="dd-txt-muted" x="472" y="740" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">document_ops, document_snapshots,</text>
          <text class="dd-txt-muted" x="472" y="753" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">named_revisions</text>
          <rect class="dd-mask" x="628" y="684" width="216" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="628" y="684" width="216" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="636" y="690" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="654" y="699" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="736" y="721" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Snapshot Store (S3 / GCS)</text>
          <text class="dd-txt-muted" x="736" y="739" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">doc_snapshots/{docId}/{rev}.json</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Search / Analytics (Elasticsearch)">
          <rect class="dd-mask" x="376" y="832" width="204" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="376" y="832" width="204" height="100" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="384" y="838" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="398" y="847" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="478" y="871" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Search / Analytics</text>
          <text class="dd-txt-ink" x="478" y="886" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(Elasticsearch)</text>
          <text class="dd-txt-muted" x="478" y="904" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Full-text doc search, activity</text>
          <text class="dd-txt-muted" x="478" y="917" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">analytics</text>
        </g>
        <line class="dd-rule" x1="40" y1="964" x2="920" y2="964" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="980" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="992" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1000" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="150" y="992" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="1000" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="992" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="1000" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

### 编辑操作的请求流程

```html preview title="编辑操作的请求流程"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>编辑操作的请求流程</title>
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
      max-width: 1280px;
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
    svg { display: block; width: 100%; min-width: 1280px; }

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
    <p class="eyebrow">Steps · Interviews</p>
    <h1>编辑操作的请求流程</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="20-collaborative-editor-1-1-title 20-collaborative-editor-1-1-desc">
        <title id="20-collaborative-editor-1-1-title">编辑操作的请求流程</title>
        <desc id="20-collaborative-editor-1-1-desc">编辑操作的请求流程：Steps图，展示 Client A types 'H', Local doc = 'Hello H', Collab Server: 3. Lock doc revision 4. Transform incoming op against ops since rev=42 5. Assign new rev = 43 6. Persist to document_ops (sync) 7. Ack {type:'</desc>
        <defs>
          <pattern id="20-collaborative-editor-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="20-collaborative-editor-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="20-collaborative-editor-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="20-collaborative-editor-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="20-collaborative-editor-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#20-collaborative-editor-1-1-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="192" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-store" data-role="rail" data-step="2" data-index="2" x="416" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="3" data-index="3" data-focal="true" x="640" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="640" y1="188" x2="864" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="640" y1="236" x2="864" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="4" data-index="4" x="864" y="188" width="224" height="48" fill="rgba(45,49,66,0.09)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Client A types &#x27;H&#x27;">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="304" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="304" y1="128" x2="304" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="304" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="304" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="292" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="304" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client A types &#x27;H&#x27;</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Local doc = &#x27;Hello H&#x27;">
          <text class="dd-txt-muted" data-role="number" data-step="2" x="528" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-muted" x1="528" y1="128" x2="528" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="528" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="2" cx="528" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="516" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-ink" x="528" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Local doc = &#x27;Hello H&#x27;</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Collab Server:">
          <text class="dd-txt-accent" data-role="number" data-step="3" x="752" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-accent" x1="752" y1="128" x2="752" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="752" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="3" data-focal="true" cx="752" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="740" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-accent" x="752" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Collab Server:</text>
          <text class="dd-txt-muted" x="752" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">3. Lock doc revision · 4. Transform</text>
          <text class="dd-txt-muted" x="752" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">incoming op against ops since rev=…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Clients B and C receive tr…">
          <text class="dd-txt-muted" data-role="number" data-step="4" x="976" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">04</text>
          <line class="dd-line-muted" x1="976" y1="128" x2="976" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="976" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="4" cx="976" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="964" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l8 4.5l0 9l-8 4.5l-8 -4.5l0 -9l8 -4.5" /><path d="M12 12l8 -4.5" /><path d="M12 12l0 9" /><path d="M12 12l-8 -4.5" /><path d="M16 5.25l-8 4.5" /></svg>
          <text class="dd-txt-ink" x="976" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Clients B and C receive tr…</text>
        </g>
        <line class="dd-rule" x1="80" y1="476" x2="1200" y2="476" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="80" y="496" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <circle class="dd-box-backend" cx="88" cy="518" r="6" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="102" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Stage</text>
        <circle class="dd-box-focal" cx="188" cy="518" r="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="202" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Focal transformation</text>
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

### 文档加载流程

```
客户端打开文档
       |
       v
GET /v1/documents/{docId}/content
       |
       v
  API 服务器检查权限
       |
       v
  加载最新快照（rev=500）
  + 从 rev=500 到 rev=当前（例如 rev=543）的所有操作
       |
       v
  返回 { snapshot, ops[], latestRev: 543 }
       |
       v
  客户端在快照基础上重放 43 个操作
       |
       v
  客户端打开 WebSocket：?rev=543
       |
       v
  客户端现在处于实时同步状态
```

---

## 5. Operational Transform (OT)

### 核心概念

OT 允许并发操作相互转换，使所有客户端收敛到相同的文档状态。每个操作都相对于特定的文档状态（修订版本）定义。当两个操作并发提交时，必须对其中一个进行转换以考虑另一个的影响。

### 操作类型

```
Insert(pos, chars)   — 在位置 pos 插入字符 chars
Delete(pos, count)   — 从位置 pos 开始删除 count 个字符
Retain(count)        — 保持 count 个字符不变（用于 Delta 格式）
Format(pos, count, attrs) — 对范围应用格式化
```

### 转换函数

OT 的核心是 `transform(op1, op2) -> (op1', op2')`，使得：

```
apply(apply(doc, op1), op2') == apply(apply(doc, op2), op1')
```

这就是收敛性属性。如果它成立，所有客户端将达到相同的状态，无论它们应用操作的顺序如何。

#### 示例：两个并发插入

```
初始文档：  "AC"
            01   （位置）

客户端 A：Insert("B", pos=1)   -- 想在 A 和 C 之间插入 B
客户端 B：Insert("X", pos=1)   -- 想在 A 和 C 之间插入 X

不经过转换，两个客户端发送原始操作会产生：
  客户端 A 先应用 A 再应用 B：  "AC" -> "ABC" -> "AXBC"   （在 "ABC" 上在 pos=1 应用 B 的操作）
  客户端 B 先应用 B 再应用 A：  "AC" -> "AXC" -> "ABXC"   （在 "AXC" 上在 pos=1 应用 A 的操作）

结果不一致！"AXBC" != "ABXC"
```

转换函数必须产生一致的结果：

```
transform(Insert("B", pos=1), Insert("X", pos=1)):
  -> 如果我们决定 "A 优先于 B"（例如通过 userId_A < userId_B 字典序决胜）：
     op1' = Insert("B", pos=1)   -- A 优先，B 保持在 pos=1（插在 X 之前）
     op2' = Insert("X", pos=2)   -- X 必须右移 1 位，因为 B 已在 pos=1 插入

收敛性验证（两条路径收敛到相同状态 "ABXC"）：
  客户端 A（先本地应用 op1，再应用转换后的 op2'）：
    "AC" -> apply Insert("B", pos=1) -> "ABC"
         -> apply Insert("X", pos=2) -> "ABXC"

  客户端 B（先本地应用 op2，再应用转换后的 op1'）：
    "AC" -> apply Insert("X", pos=1) -> "AXC"
         -> apply Insert("B", pos=1) -> "ABXC"
```

对应的通用转换实现如下：

```python
def transform_insert_insert(op1, op2):
    """
    op1 = Insert(pos=p1, chars=c1)
    op2 = Insert(pos=p2, chars=c2)
    返回 (op1', op2')，使它们可以按任意顺序应用。
    """
    p1, c1 = op1.pos, op1.chars
    p2, c2 = op2.pos, op2.chars

    if p1 < p2:
        # op1 在 op2 位置之前插入；op2 必须右移 len(c1)
        op1_prime = Insert(p1, c1)               # 不变
        op2_prime = Insert(p2 + len(c1), c2)     # 右移
    elif p1 > p2:
        # op2 在 op1 位置之前插入；op1 必须右移 len(c2)
        op1_prime = Insert(p1 + len(c2), c1)     # 右移
        op2_prime = Insert(p2, c2)               # 不变
    else:
        # 相同位置：使用决胜规则（例如字典序 userId）
        # 约定：如果 userId_A < userId_B 则 op1 获胜
        if user_a < user_b:
            op1_prime = Insert(p1, c1)           # 不变
            op2_prime = Insert(p2 + len(c1), c2) # B 右移
        else:
            op1_prime = Insert(p1 + len(c2), c1) # A 右移
            op2_prime = Insert(p2, c2)           # 不变

    return op1_prime, op2_prime
```

#### 示例：插入 vs 删除

```
初始文档：  "Hello World"
            01234567890

客户端 A：Insert("!", pos=11)   -- 追加 "!"
客户端 B：Delete(pos=6, count=5) -- 删除 "World"

客户端 A 的操作之后，客户端 B 的删除仍然应该删除 "World"：
  transform(Delete(6,5), Insert(11,"!")):
    Insert 在 pos=11 处，>= 6+5=11（边界）
    -> Delete 位置不变：Delete(6, 5)

客户端 B 的操作之后，客户端 A 的插入需要调整：
  transform(Insert(11,"!"), Delete(6,5)):
    Insert pos=11 在 Delete start=6 之后
    11 >= 6：左移 min(count, pos-start) = min(5, 11-6) = 5
    -> Insert(11-5, "!") = Insert(6, "!")

两个客户端的结果：
  "Hello World" -> 删除 "World" -> "Hello " -> 在位置 6 插入 "!" -> "Hello !"
  "Hello World" -> 在位置 11 插入 "!" -> "Hello World!" -> 删除 "World" -> "Hello !"
```

### 服务器规范排序（Jupiter 协议）

Google Docs 使用基于 Jupiter 协议的客户端-服务器 OT 架构：

```
+----------+                                    +----------+
|  客户端  |                                    |  服务器  |
|          |                                    |          |
| 状态：   |                                    | 状态：   |
|  doc_c   |                                    |  doc_s   |
|  rev=n   |                                    |  rev=n   |
|          |                                    |          |
|   用户   |                                    |          |
|  输入    |                                    |          |
|          |                                    |          |
| op_c     |-------- Send(op_c, clientRev=n) -->|          |
| (insert  |                                    | 接收     |
|  "A"     |                                    | op_c     |
|  at 5)   |                                    |          |
|          |                                    | 同时     |
|          |<------- Broadcast(op_s, rev=n+1) --| 服务器   |
|          |         （另一个用户的操作）        | 收到 op_s|
|          |                                    | 来自 B   |
|          |                                    |          |
| 客户端   |                                    | 服务器   |
| 收到     |                                    | 收到     |
| op_s     |                                    | op_c     |
|          |                                    |          |
| 必须     |                                    | 必须     |
| 转换     |                                    | 转换     |
| op_s     |                                    | op_c     |
| 针对     |                                    | 针对     |
| 待确认的 |                                    | op_s     |
| op_c     |                                    |（op_c 基于|
|          |                                    | 旧的修订 |
|          |                                    | 版本）   |
```

服务器是操作排序的唯一权威来源。每个操作都获得一个全局序列号。客户端必须将收到的服务器操作针对其自身待确认的操作进行转换。

```
客户端算法：

pending_ops = []          # 已发送但未确认的操作
server_rev  = 42          # 从服务器收到的最新修订版本

function sendOp(op):
    op.clientRev = server_rev
    pending_ops.append(op)
    ws.send(op)

function onServerOp(serverOp, newRev):
    # 将 serverOp 针对所有待确认操作进行转换
    transformed = serverOp
    for i, pending in enumerate(pending_ops):
        pending_ops[i], transformed = transform(pending, transformed)
    # 将转换后的 serverOp 应用到本地文档
    applyToDoc(transformed)
    server_rev = newRev

function onAck(newRev):
    pending_ops.pop(0)   # 最早的待确认操作已被确认
    server_rev = newRev
```

---

## 6. CRDT：无冲突复制数据类型

### 核心概念

CRDT 是可以在多个节点间复制并无冲突合并的数据结构。收敛不需要中央服务器。每次合并都是交换的、结合的和幂等的。

```
属性             | 含义
-----------------|------------------------------------------------------------
交换性           | merge(A, B) == merge(B, A)  — 顺序无关
结合性           | merge(merge(A,B), C) == merge(A, merge(B,C))
幂等性           | merge(A, A) == A  — 重复应用同一操作是安全的
```

### 用于文本编辑的 CRDT 类型

#### RGA（可复制可增长数组）

每个字符被分配一个唯一的、不可变的标识符。字符通过 ID 引用其左邻居，而不是使用位置（位置会移动）。

```
在 START 之后插入 "H"   -> { id: (t=1, uid=A), char: "H", after: START }
在 (1,A) 之后插入 "i"   -> { id: (t=2, uid=A), char: "i", after: (1,A) }
在 (2,A) 之后插入 "!"   -> { id: (t=3, uid=A), char: "!", after: (2,A) }

文档：H(1,A) -> i(2,A) -> !(3,A)  =>  "Hi!"

在与 "!" 相同位置的并发插入 "."：
用户 B：在 (2,A) 之后插入 "." -> { id: (t=3, uid=B), char: ".", after: (2,A) }

(3,A) 和 (3,B) 都有 after=(2,A)，相同位置。
按 uid 决胜：A > B 字典序，所以 A 的 "!" 排在前面。
结果：H -> i -> ! -> .  =>  "Hi!."   （所有客户端相同）
```

#### Yjs（YATA 算法）

Yjs 是使用最广泛的 CRDT 库。它使用 YATA（Yet Another Transformation Approach），一种针对文本优化的 RGA 变体。主要特性：

```
- O(1) 均摊插入（使用双向链表 + 跳表）
- 结构共享以实现高效快照
- 内置感知协议（光标位置作为 CRDT）
- 兼容 ProseMirror、CodeMirror、Monaco、Quill
```

#### Logoot / LSEQ

与 RGA 的相对位置不同，Logoot 为每个字符分配一个全局唯一的分数位置。位置是 0 到 1 之间的分数：

```
"AC"   ->   A(0.25)  C(0.75)

在 A 和 C 之间插入 B：
  用户 A：B 获得位置 0.5   -> A(0.25) B(0.5) C(0.75)
  用户 B 并发插入 X：
    X 也获得 0.25 和 0.75 之间的位置，例如 X(0.375)

两个客户端可以按位置排序获得一致的顺序：
  A(0.25) X(0.375) B(0.5) C(0.75)  ->  "AXBC"
```

问题：随着大量插入，位置会无限增长。LSEQ 使用变深度树来管理这个问题。

### CRDT 优缺点

```
优点：
  + 收敛不需要中央服务器
  + 天然支持离线：重连时合并
  + 可实现点对点架构
  + 不需要转换函数（无 OT cp2 要求）

缺点：
  - 每个字符的元数据开销较大（唯一 ID）
  - 删除的墓碑标记消耗内存
  - 垃圾回收复杂
  - 某些 CRDT 类型产生非直觉的合并结果
    （例如并发插入的交错）
  - 撤销/重做更难正确实现
```

---

## 7. OT 与 CRDT 决策矩阵

| 维度           | Operational Transform (OT)  | CRDT（例如 Yjs）               |
| -------------- | --------------------------- | ------------------------------ |
| 服务器需求     | 必须有中央服务器            | 可以 P2P 或服务器辅助          |
| 核心逻辑复杂度 | 高（转换函数很难）          | 中等（数据结构复杂度）         |
| 合并正确性     | 如果 cp2 属性成立则正确     | 可证明的构造正确性             |
| 元数据开销     | 低（操作紧凑）              | 较高（每个字符有唯一 ID）      |
| 撤销/重做      | 直接（反转操作）            | 复杂（需要额外簿记）           |
| 离线支持       | 较难（需要服务器转换）      | 天然支持（重连时合并）         |
| 采用情况       | Google Docs、Quip、CKEditor | Notion、Linear、Figma、VS Code |
| 性能（大文档） | 良好（操作是小增量）        | 不做 GC 可能下降               |
| 富文本支持     | 研究充分（Delta 格式）      | 优秀（Yjs Y.XmlFragment）      |
| 网络分区       | 必须缓冲和重试              | 天然处理断连                   |

### 何时选择 OT

```
在以下情况选择 OT：
  - 你有中央服务器且要求始终在线
  - 你需要非常低的元数据开销
  - 你的团队有深厚的 OT 专业知识（或使用 OT 库）
  - 你想要更简单的撤销/重做语义
  - 构建类似 Google Docs 的东西（客户端-服务器模型）
```

### 何时选择 CRDT

```
在以下情况选择 CRDT：
  - 离线优先是首要需求
  - 你想要 P2P 协作（无服务器往返）
  - 你正在构建本地优先的软件（CRDT + 按需同步）
  - 你想要可证明的收敛性而无需实现转换函数
  - 构建类似 Figma、Linear 或多人游戏的东西
```

### Google Docs 的实际方案

Google Docs 使用基于 Jupiter 协议的中央服务器 OT。关键方面：

```
1. 中央服务器分配全局修订版本号
2. 服务器转换和排序所有操作
3. 客户端一次只有一个待确认操作（简化的 OT）
4. 客户端可以"流水线"（在确认前发送下一个操作）但需谨慎
5. 服务器使用文档级锁（一个分片 = 一个文档）
6. 实践中：1 个服务器进程拥有一个文档的所有会话
```

---

## 8. 实时同步协议

### WebSocket 连接管理

```html preview title="WebSocket 连接管理"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>WebSocket 连接管理</title>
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
    <p class="eyebrow">Sequence · Interviews</p>
    <h1>WebSocket 连接管理</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 564" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="20-collaborative-editor-2-2-title 20-collaborative-editor-2-2-desc">
        <title id="20-collaborative-editor-2-2-title">WebSocket 连接管理</title>
        <desc id="20-collaborative-editor-2-2-desc">WebSocket 连接管理：Sequence图，展示 Client, Load Balancer (sticky), Collab Server 之间的关系与流转。</desc>
        <defs>
          <pattern id="20-collaborative-editor-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="20-collaborative-editor-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="20-collaborative-editor-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="20-collaborative-editor-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="20-collaborative-editor-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#20-collaborative-editor-2-2-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="262" y1="108" x2="262" y2="488" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="458" y1="108" x2="458" y2="488" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="654" y1="108" x2="654" y2="488" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Client to Load Balancer">
          <line class="dd-line-link" x1="262" y1="152" x2="458" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#20-collaborative-editor-2-2-arrow-link)"/>
          <rect class="dd-mask" x="298" y="133" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="360" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTP UPGRADE TO WEB…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Load Balancer to Collab Server">
          <line class="dd-line-muted" x1="458" y1="200" x2="654" y2="200" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-2-2-arrow)"/>
          <rect class="dd-mask" x="494" y="181" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="556" y="190" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">ROUTE TO SERVER WIT…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Collab Server to Client">
          <line class="dd-line-muted" x1="654" y1="248" x2="262" y2="248" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#20-collaborative-editor-2-2-arrow)"/>
          <rect class="dd-mask" x="320" y="229" width="80" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="360" y="238" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WS CONNECTED</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Client to Collab Server">
          <line class="dd-line-link" x1="262" y1="296" x2="654" y2="296" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#20-collaborative-editor-2-2-arrow-link)"/>
          <rect class="dd-mask" x="298" y="277" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="360" y="286" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SEND {TYPE: &quot;JOIN&quot;,…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Collab Server to Client">
          <line class="dd-line-muted" x1="654" y1="344" x2="262" y2="344" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#20-collaborative-editor-2-2-arrow)"/>
          <rect class="dd-mask" x="298" y="325" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="360" y="334" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">{TYPE: &quot;WELCOME&quot;, U…</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Client to Collab Server">
          <line class="dd-line-link" x1="262" y1="392" x2="654" y2="392" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#20-collaborative-editor-2-2-arrow-link)"/>
          <rect class="dd-mask" x="298" y="373" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="360" y="382" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HEARTBEAT PING (EVE…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Collab Server to Client">
          <line class="dd-line-accent" x1="654" y1="440" x2="262" y2="440" stroke="#bf4520" stroke-width="1.4" marker-end="url(#20-collaborative-editor-2-2-arrow-accent)"/>
          <rect class="dd-mask" x="342" y="421" width="36" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="360" y="430" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PONG</text>
        </g>
        <rect class="dd-mask" x="192" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="192" y="32" width="140" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="200" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="216" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
        <text class="dd-txt-ink" x="262" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client</text>
        <rect class="dd-mask" x="388" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="388" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="396" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="410" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="458" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Load Balancer</text>
        <text class="dd-txt-muted" x="458" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">sticky</text>
        <rect class="dd-mask" x="584" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="584" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="592" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="606" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
        <text class="dd-txt-ink" x="654" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Collab Server</text>
        <line class="dd-rule" x1="40" y1="512" x2="920" y2="512" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="528" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="544" x2="68" y2="544" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#20-collaborative-editor-2-2-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="547" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="544" x2="212" y2="544" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#20-collaborative-editor-2-2-arrow)"/>
        <text class="dd-txt-muted" x="220" y="547" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="544" x2="352" y2="544" stroke="#bf4520" stroke-width="1.4" marker-end="url(#20-collaborative-editor-2-2-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="547" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

### 连接亲和性和扇出

单个文档的 WebSocket 连接必须全部路由到同一服务器（或通过 pub/sub 共享状态的服务器）：

```
方案 A：每文档单服务器（简单）
+-----------------------------------+
|         负载均衡器                |
|    Hash(docId) -> 服务器索引      |
+-----+------------+----------------+
      |            |
+-----v--+    +----v---+
| 服务器 |    | 服务器 |
|  S1    |    |  S2    |
| 文档： |    | 文档： |
| A,B,C  |    | D,E,F  |
+--------+    +--------+

问题：如果 S1 有热点文档（数千名编辑者），S1 会过载。

方案 B：Pub/Sub 扇出（可扩展）
+----------+    +----------+    +----------+
| 服务器 1 |    | 服务器 2 |    | 服务器 3 |
| (ws A,B) |    | (ws C,D) |    | (ws E,F) |
+----+-----+    +----+-----+    +----+-----+
     |               |               |
     |    订阅 doc.{docId}           |
     +---------------+---------------+
                     |
              +------v------+
              | Redis PubSub|
              |  或 Kafka   |
              |             |
              | 当 S1       |
              | 应用操作    |
              | -> 发布     |
              |   到主题    |
              | S2、S3 扇出 |
              |   到它们的  |
              |   WS 连接   |
              +-------------+
```

### 重连和间隔填补

```
客户端在 rev=200 断开，在 rev=215 重连。

情况 1：间隔小（< 100 个操作）
  服务器查询：SELECT * FROM document_ops WHERE doc_id=X AND rev > 200
  通过 WebSocket 发送操作 201..215
  客户端在其状态上重放操作

情况 2：间隔大（> 100 个操作）或客户端离线数天
  服务器发送最新快照（例如 rev=500）
  客户端丢弃本地状态，从快照重建
  任何本地待确认操作必须重新转换或丢弃
  （实践中：提示用户"由于长时间离线，文档已重置"）

情况 3：客户端有断开前的待确认操作
  客户端在 localStorage 中保留待确认操作
  重连时，客户端重新发送待确认操作（使用原始 clientRev）
  服务器将它们针对 clientRev 以来发生的所有操作进行转换
  服务器用新的服务器修订版本确认
```

---

## 9. 冲突解决的具体示例

### 场景 1：在相同位置并发插入

```
初始文档："cat"
          012

用户 A（在 pos 1）：Insert("r")    -> 想要 "cart"
用户 B（在 pos 1）：Insert("o")    -> 想要 "coat"

两个用户同时提交。服务器先收到 A 的操作。

服务器处理 A 的操作（clientRev=0）：
  没有待转换的操作。
  应用："cat" -> "cart"  (rev=1)
  确认 A，rev=1
  广播给 B：Insert("r", pos=1) at rev=1

服务器收到 B 的操作（clientRev=0）：
  B 的操作基于 rev=0，但服务器现在在 rev=1。
  必须将 B 的操作针对 A 的操作进行转换。
  transform(Insert("o",1), Insert("r",1)):
    相同位置。决胜：A 的 userId < B 的 userId -> A 获胜。
    B 的操作右移：Insert("o", pos=2)
  应用转换后的操作："cart" -> "coart" ... 等等，这不对。

让我重新来：
  "cart" + Insert("o", pos=2) = "caort"   （在索引 2 处插入 o）

嗯，让我仔细追踪：
  "c a r t"
   0 1 2 3
  在 pos=2 插入 "o"："c a o r t" -> "caort"

用户 B 的本地状态（在收到服务器事件之前）：
  "cat" -> Insert("o", pos=1) -> "coat"
  然后收到服务器广播：Insert("r", pos=1)
  转换：Insert("r",1) 针对待确认的 Insert("o",1)
  因为 A 赢得决胜，B 的待确认操作右移到 pos=2。
  所以服务器广播 Insert("r",pos=1) 先被应用：
    "coat" ... 等等，B 已经在本地应用了。

正确的客户端视角：
  B 在本地应用了 Insert("o",1)：状态 = "coat"
  B 的待确认操作：[Insert("o",1) with clientRev=0]

  A 的操作的服务器确认到达：Insert("r",1), rev=1
  客户端 B 将其针对待确认操作转换：
    transform(server: Insert("r",1), pending: Insert("o",1)):
      它们在相同位置。A 获胜。服务器操作保持在 pos=1，待确认操作移到 pos=2。

  转换后的服务器操作：Insert("r", pos=1)
  B 应用到本地状态 "coat"：Insert("r", pos=1) -> "coart"...

  嗯，将 Insert("r",1) 应用到 "coat"：
    "c o a t"
     0 1 2 3
    在 pos=1 插入 "r"："c r o a t" -> "croat"

  B 的待确认操作变为 Insert("o", pos=2)。

  当服务器确认 B 的转换后操作（Insert("o",2) at rev=2）：
  A 和 B 都必须有 "croat"。
  服务器将 Insert("o",2) 应用到 "cart"：
    "c a r t"
     0 1 2 3
    在 pos=2 插入 "o"："c a o r t" -> "caort"  <- 错误，服务器在 A 操作后有 "cart"

  服务器上的最终状态（rev=2）："caort"
  客户端 B 上的最终状态：将 Insert("r",1) 应用到 "coat" = "croat"

  发散了。转换函数必须正确处理这个。

正确的决胜确保两个客户端看到相同的排序。
实践中，OT 库（ShareDB 等）能正确处理这个。
关键洞察：决胜必须是确定性的，且在客户端和服务器上保持一致。
```

### 场景 2：插入然后删除重叠

```
初始文档："Hello World"
          01234567890

用户 A：Delete(6, 5)   -- 删除 "World"  -> "Hello "
用户 B：Insert("!", 11) -- 追加 "!"     -> "Hello World!"

服务器先收到 A 的删除（rev=1）：
  应用："Hello World" -> "Hello "
  广播给 B。

服务器收到 B 的插入（clientRev=0）：
  将 Insert(11,"!") 针对 Delete(6,5) 进行转换：
    Insert pos=11。Delete 覆盖 [6..10]。
    pos 11 > 6+5=11（恰好在边界）
    在插入位置之前删除的字符数：min(5, 11-6) = 5
    转换后的插入位置：11 - 5 = 6
  将 Insert("!",6) 应用到 "Hello "："Hello !"

客户端 B 已在本地应用 Insert("!",11) -> "Hello World!"
收到服务器广播的 Delete(6,5)：
  必须将 Delete(6,5) 针对待确认的 Insert("!",11) 进行转换：
    Insert 在 11 > Delete 结束位置 11，所以 delete 不受影响。
    转换后：Delete(6,5) 不变。
  将 Delete(6,5) 应用到 "Hello World!"："Hello !"

两个客户端收敛到："Hello !"
```

### 场景 3：格式化冲突

```
初始状态："hello" 无格式化

用户 A：加粗位置 [0,5)    -- 加粗 "hello"
用户 B：将位置 [2,5) 设为红色 -- 将 "llo" 设为红色

两者都是非破坏性的属性操作。
它们可以通过属性并集合并：

结果："he" 是加粗的，"llo" 是加粗且红色的。

大多数编辑器使用每个属性键的"最后写入者获胜"来处理。
因为 "bold" 和 "color" 是不同的键，所以没有冲突。
如果两个用户尝试设置不同的颜色，按服务器排序最后写入者获胜。
```

---

## 10. 光标和选区状态

### 状态协议

光标是临时的（不是持久化文档的一部分），但必须保持同步。它们使用单独的轻量级通道。

```
客户端在每次光标移动时发送光标更新：
{
  "type": "cursor",
  "clientId": "abc-123",
  "selection": {
    "anchor": 42,   // 选区起点（如果没有选区则为光标位置）
    "head": 55      // 选区终点（如果没有选区则 == anchor）
  },
  "timestamp": 1709500000000
}

服务器：
  1. 接收光标更新
  2. 存储到 Redis（TTL = 30 秒，每次更新时刷新）
  3. 广播给同一文档会话中的所有其他客户端
  4. 不持久化到数据库（临时数据）

其他客户端收到：
{
  "type": "cursor",
  "userId": "user-789",
  "displayName": "Alice",
  "color": "#FF5733",      // 加入时分配，会话内稳定
  "selection": { "anchor": 42, "head": 55 }
}
```

### 远程操作后的光标位置调整

当远程操作被应用时，所有本地跟踪的光标位置（包括其他用户的光标）必须更新：

```python
def adjust_cursor_for_op(cursor_pos, op):
    """
    在应用操作后调整光标位置。
    """
    if op.type == "insert":
        if cursor_pos > op.pos:
            return cursor_pos + len(op.chars)
        elif cursor_pos == op.pos:
            # 光标恰好在插入位置。
            # 约定：光标保持不动（插入出现在光标之前）。
            return cursor_pos
        else:
            return cursor_pos
    elif op.type == "delete":
        if cursor_pos <= op.pos:
            return cursor_pos
        elif cursor_pos <= op.pos + op.count:
            # 光标在被删除的范围内；移到删除起始位置。
            return op.pos
        else:
            return cursor_pos - op.count
    return cursor_pos
```

### 状态架构

```
+----------+         +---------------+        +----------+
| 客户端 A |         | 协同服务器    |        | 客户端 B |
|          |         |               |        |          |
| 用户移动 |        |               |        |          |
| 光标     |-------->| 接收来自 A 的 |        |          |
|          | WS 消息 | 光标更新      |        |          |
|          |         |               |        |          |
|          |         | 发布到        |        |          |
|          |         | Redis：       |        |          |
|          |         | presence:docX |        |          |
|          |         |   -> A@pos42  |        |          |
|          |         |               |        |          |
|          |         | 扇出到        |------->| 接收     |
|          |         | 所有会话      | WS 消息| 来自 A   |
|          |         | docX          |        | 的光标   |
|          |         |               |        | 在 pos42 |
|          |         |               |        |          |
|          |         +---------------+        | 显示     |
|          |                                  | A 的     |
|          |                                  | 光标     |

Redis 在线状态存储：
  Key: presence:{docId}
  类型：Hash
  字段：{clientId} -> { userId, pos, timestamp, color }
  TTL：60 秒（通过心跳刷新）
```

### 心跳和超时

```
客户端每 15 秒发送心跳：
  { "type": "ping" }

服务器响应：
  { "type": "pong" }

服务器也每 30 秒向所有客户端广播在线用户列表。

如果一个客户端 60 秒内未被看到：
  从 presence:docId 哈希中移除
  向剩余客户端广播 { "type": "user_left", "userId": "..." }
```

---

## 11. 文档版本管理与修订历史

### 自动 vs 命名修订版本

```
自动保存修订版本（系统创建）：
  - 每 N 次操作（例如 N=100）
  - 每 M 分钟活动（例如 M=5）
  - 文档关闭 / 所有编辑者断开连接时

命名修订版本（用户创建）：
  - 用户显式点击"保存版本"
  - 在进行高风险批量编辑之前
  - 这些永久保留；自动修订版本在 30 天后清理
```

### 存储策略：仅追加日志 + 快照

```
                   操作日志（仅追加）
Rev:  1   2   3 ... 100  101 ... 200  201 ... 300  301 ... current
      |               |               |               |
      |               |               |               |
    快照            快照            快照            快照
   (rev=0)        (rev=100)      (rev=200)       (rev=300)

获取 rev=250 的文档：
  1. 加载 rev=200 的快照（最近的 250 之前的快照）
  2. 在快照基础上重放操作 201..250
  3. 返回结果

显示 rev=100 和 rev=300 之间的差异：
  1. 构建 rev=100 的文档（从快照）
  2. 构建 rev=300 的文档（从快照）
  3. 计算文本差异（Myers 算法）
  4. 返回统一差异格式

快照触发：
  - 每 100 次操作：创建快照
  - 后台任务：创建快照，存储到 S3
  - 更新 document_snapshots 表
```

### 修订历史 UI 数据

```
GET /v1/documents/{docId}/revisions

响应：
{
  "revisions": [
    {
      "revisionId": "rev-uuid-1",
      "rev": 543,
      "name": "最终版本",       // 用户命名
      "isAuto": false,
      "createdAt": "2024-01-15T10:30:00Z",
      "createdBy": { "userId": "...", "displayName": "Alice" },
      "wordCount": 1250,
      "charCount": 7500
    },
    {
      "revisionId": "rev-uuid-2",
      "rev": 501,
      "name": null,                  // 自动修订版本
      "isAuto": true,
      "createdAt": "2024-01-15T09:00:00Z",
      "createdBy": null,
      ...
    }
  ]
}
```

---

## 12. 协同环境中的撤销/重做

### 问题

在单用户编辑器中，撤销会恢复上一个操作。在协同编辑器中，这变得复杂：

```
状态：  "Hello"

用户 A 输入 " World"   -> "Hello World"
用户 B 输入 "!"        -> "Hello World!"

用户 A 按下 Ctrl+Z（撤销）。

应该发生什么？
  选项 1：撤销 A 的最后操作 " World" -> "Hello!"   （B 的 "!" 保留）
  选项 2：撤销全局顺序中的最后操作 -> 撤销 "!"（错误！撤销了 B 的工作）

正确行为：每个用户有自己的撤销栈。
  用户 A 的撤销应该只撤销用户 A 的操作。
  用户 B 的 "!" 应该保留。
```

### 每用户撤销栈

```
每个用户维护：
  undoStack: [op1, op2, op3]   // 他们执行的操作，最近的在最后
  redoStack: [op4, op5]        // 他们撤销的操作

当用户按下 Ctrl+Z：
  1. 从 undoStack 弹出 op3
  2. 计算 op3 的逆操作（例如 Insert 变为 Delete，反之亦然）
  3. 逆操作必须针对 op3 应用以来发生的所有操作进行转换
     （包括其他用户的操作）
  4. 将转换后的逆操作作为新操作提交
  5. 将 op3 推入 redoStack

为什么要转换逆操作？
  如果用户 A 在 pos=6 插入了 "World"（rev=10），
  之后用户 B 在 pos=11 插入了 "!"（rev=11），
  A 操作的逆操作是 Delete("World", pos=6, count=5)。
  但这必须针对 B 的 Insert("!",11) 进行转换：
    Insert 在 Delete 结束位置之后 -> Delete 不受影响。
  提交 Delete("World",6,5) -> "Hello!"
```

### 撤销栈修剪

随着时间推移，撤销栈会积累很多操作。如果用户 B 在用户 A 最早可撤销操作之后做了 1000 次更改，转换变得昂贵。解决方案：

```
1. 限制撤销历史深度（例如每用户 200 次操作）
2. 如果操作被转换过太多次，标记为"不可撤销"
3. 使用基于 OT 的选择性撤销库（例如 "any-undo" 论文）
4. CRDT 方法：逆操作是一等公民，不需要转换
   （Yjs 通过跟踪来源的 undoManager 实现此功能）
```

---

## 13. 权限模型

### 角色

```
+----------+----------+-------------------+------------------------+
| 角色     | 查看文档 | 评论文档          | 编辑文档内容           |
+----------+----------+-------------------+------------------------+
| 所有者   |    是    |        是         |          是            |
| 编辑者   |    是    |        是         |          是            |
| 评论者   |    是    |        是         |          否            |
| 查看者   |    是    |        否         |          否            |
+----------+----------+-------------------+------------------------+

额外的仅所有者操作：
  - 更改他人权限
  - 删除文档
  - 转移所有权
  - 禁用链接共享
```

### 权限继承和链接共享

```
文档拥有：
  - 直接访问：特定用户或组被授予角色
  - 链接共享：拥有链接的任何人获得角色（查看/评论/编辑）
  - 域名共享：example.com 中的所有用户获得角色
  - 公开：互联网上的任何人都可以查看

解析顺序（最具体的优先）：
  1. 用户是所有者 -> 所有者
  2. 用户有直接权限 -> 使用该角色
  3. 用户的组有权限 -> 使用该角色
  4. 用户的域名匹配域名共享 -> 使用该角色
  5. 链接共享已开启 -> 使用链接角色
  6. 文档是公开的 -> 查看者
  7. 否则 -> 拒绝访问
```

### WebSocket 处理程序中的权限检查

```
WebSocket 连接时：
  1. 验证 JWT token
  2. 从 token 中提取 userId
  3. 查询 permissions 表获取 (docId, userId)
  4. 确定有效角色
  5. 如果角色为 NONE -> 以 403 关闭 WebSocket

收到 "op" 消息时：
  1. 检查角色是 EDITOR 或 OWNER
  2. 如果角色是 COMMENTER 或 VIEWER -> 拒绝操作，发送错误

收到 "comment" 消息时：
  1. 检查角色是 EDITOR、COMMENTER 或 OWNER
  2. 如果角色是 VIEWER -> 拒绝

在 Redis 中缓存权限：
  Key: perm:{docId}:{userId}
  Value: 角色字符串
  TTL: 5 分钟（权限变更时失效）
```

---

## 14. 离线编辑与重连同步

### 离线架构

客户端将所有待确认操作存储在持久本地存储中（浏览器使用 IndexedDB）：

```
+------------------+
|  浏览器          |
|                  |
|  IndexedDB：     |
|  - 文档状态      |
|    （快照）      |
|  - 待确认操作    |
|    [op1, op2...] |
|  - 最后修订：200 |
|                  |
|  内存中：        |
|  - 已应用操作    |
|  - 撤销栈        |
+------------------+

离线时：
  - 用户正常输入
  - 操作立即应用到本地状态
  - 操作追加到 IndexedDB 待确认队列
  - 无 WebSocket 通信

重连时：
  1. 打开 WebSocket：?rev=200（最后已知的服务器修订版本）
  2. 服务器响应操作 201..当前（如果太大则发送快照）
  3. 客户端必须：
     a. 将待确认操作针对收到的服务器操作进行转换
     b. 将收到的服务器操作应用到本地状态
     c. 重新发送转换后的待确认操作到服务器
  4. 服务器用新的服务器修订版本确认每个待确认操作
  5. 客户端从待确认队列中移除已确认的操作
```

### 重连时的冲突解决

```
客户端从 rev=200 离线到当前服务器 rev=250。
客户端有 10 个待确认操作（全部基于 rev=200）。

步骤 1：接收服务器操作 201..250（50 个操作）
步骤 2：将每个待确认操作针对 50 个服务器操作进行转换
         pending[0] = transform(pending[0], serverOps[0..49])
         pending[1] = transform(pending[1], serverOps[0..49], pending[0])
         ... 以此类推。
步骤 3：将服务器操作 201..250 应用到本地状态
步骤 4：逐个将转换后的待确认操作发送到服务器
         服务器用新修订版本确认每个

如果存在根本性冲突（例如用户尝试编辑已删除的文本）：
  转换函数应优雅地处理此情况。
  通常：对已删除内容的操作变为空操作。

合并通知：
  向用户显示："您的更改已与离线期间的 5 次其他编辑合并。"
```

### 离线检测的 Service Worker

```javascript
// service-worker.js
self.addEventListener('fetch', (event) => {
  if (isDocumentApiRequest(event.request)) {
    event.respondWith(
      fetch(event.request).catch(() => {
        // 网络失败：返回缓存版本
        return caches.match(event.request);
      })
    );
  }
});

// 在客户端应用中
window.addEventListener('online', () => {
  collabEngine.reconnect();
});

window.addEventListener('offline', () => {
  collabEngine.enterOfflineMode();
});
```

---

## 15. 富文本：格式化操作

### Delta 格式

富文本需要同时编码内容（字符）和属性（格式化）。Delta 格式（Quill.js 使用，被许多编辑器采用）将文档表示为一系列操作：

```
文档："Hello World"，其中 "Hello" 是加粗的，"World" 是斜体的

Delta 表示：
[
  { insert: "Hello", attributes: { bold: true } },
  { insert: " " },
  { insert: "World", attributes: { italic: true } }
]

编辑操作也是包含 retain/insert/delete 的 Delta：
  用户选择 "World" 并加粗：
  [
    { retain: 6 },                              // 跳过 "Hello "
    { retain: 5, attributes: { bold: true } }  // 格式化 "World"
  ]

在末尾插入 "!"：
  [
    { retain: 11 },   // 跳过所有现有内容
    { insert: "!" }
  ]

删除 "Hello"：
  [
    { delete: 5 },
    { retain: 6 }
  ]
```

### 组合 Delta

两个 Delta 可以组合（当 op2 在 op1 之后应用时）：

```
compose(op1, op2) -> op3
使得：apply(apply(doc, op1), op2) == apply(doc, op3)

这用于：
  - 将多个小操作压缩为一个（提高网络效率）
  - 为撤销创建复合操作的逆操作
  - 压缩存储中的操作
```

### 转换属性操作

```
用户 A：加粗位置 [0,10)    -> { retain:0, retain:10 attrs:{bold:true} }
用户 B：删除位置 [5,10)    -> { retain:5, delete:5 }

将 A 的格式化针对 B 的删除转换：
  A 的 retain:10 现在只覆盖存活文本的 [0,5)（5 个字符在 pos 5 之后被删除）
  结果：retain:5 attrs:{bold:true}

将 B 的删除针对 A 的格式化转换：
  格式化不改变位置，所以删除不变。
  结果：retain:5, delete:5

两个客户端：加粗 "Hello"（前 5 个字符），"World" 被删除了。
```

### 块级格式化

文档除了内联格式化外还有块级结构（段落、标题、列表）：

```
块结构编码为"带属性的换行符"：
[
  { insert: "My Heading", attributes: { bold: true, fontSize: 24 } },
  { insert: "\n", attributes: { header: 1 } },    // 段落标记
  { insert: "Some paragraph text" },
  { insert: "\n" },                                // 普通段落
  { insert: "• List item 1" },
  { insert: "\n", attributes: { list: "bullet" } }, // 列表项
  { insert: "• List item 2" },
  { insert: "\n", attributes: { list: "bullet" } }
]

转换块操作需要特别注意：
  - 删除换行符会合并两个段落
  - 必须正确合并块属性
  - 表格单元格特别复杂（嵌套结构）
```

---

## 16. 扩展策略

### 文档级分片

```
每个文档由一个主协同服务器（或小集群）提供服务。
分片分配：
  server_index = hash(doc_id) % num_servers

负载均衡器将同一 docId 的所有 WebSocket 连接路由到同一服务器。

+---------------------+
| 负载均衡器          |
| Hash(docId) % N     |
+----+----+----+------+
     |    |    |
  S1   S2   S3   ...
  文档：文档：文档：
  A,D,G B,E,H C,F,I

热点文档问题：
  文档 X 有 10,000 个并发编辑者。
  X 的所有流量都到一台服务器 -> 瓶颈。

解决方案：为多查看者的文档使用读副本。
  - 主服务器：接收写入，应用 OT，广播到副本
  - 副本服务器：将操作转发给主服务器，接收广播，扇出到查看者 WS
  - 写入者仍连接到主服务器；查看者可连接到任何副本
```

### 数据库分片

```
按 doc_id 对 document_ops 和 document_snapshots 进行分片：
  shard = hash(doc_id) % num_db_shards

在一个分片内，一个 doc_id 的操作是顺序的（按 doc_id、rev 分区）。

热点处理：
  - VIP 文档（例如有 10K 编辑者的全公司公告）：专用分片
  - 使用虚拟节点的一致性哈希允许重新平衡

PostgreSQL 分区：
  CREATE TABLE document_ops (
    doc_id UUID NOT NULL,
    rev    INT  NOT NULL,
    ...
    PRIMARY KEY (doc_id, rev)
  ) PARTITION BY HASH (doc_id);

  CREATE TABLE document_ops_0 PARTITION OF document_ops
    FOR VALUES WITH (modulus 8, remainder 0);
  -- ... 共 8 个分区
```

### 缓存层

```
Redis 集群缓存：
  1. 热点文档的近期操作（最后 1000 个操作）
     Key: ops:{docId}:recent  （Redis 列表，上限 1000）
     用途：不访问数据库即可提供重连间隔填补服务

  2. 最新快照元数据
     Key: snap:{docId}:latest
     Value: { rev, s3_key, byte_size }
     TTL: 5 分钟

  3. 权限缓存
     Key: perm:{docId}:{userId}
     Value: 角色字符串
     TTL: 5 分钟，权限变更时失效

  4. 在线状态
     Key: presence:{docId}
     类型：Hash {clientId -> 序列化的光标状态}
     TTL: 每个字段，每次光标更新时刷新

  5. 文档会话锁
     Key: lock:{docId}
     类型：SET NX with TTL=30s
     用途：确保同一时间只有一台服务器是文档的主服务器
     （如果主服务器失败则使用 pub/sub 回退）
```

### 快照压缩任务

```
后台任务（每小时运行）：

1. 查找符合以下条件的文档：
   自上次快照以来操作数 > 100

2. 对每个此类文档：
   a. 加载 last_snapshot_rev 处的快照
   b. 加载从 last_snapshot_rev+1 到 current_rev 的操作
   c. 将所有操作应用到快照
   d. 将新快照写入 S3
   e. 更新 document_snapshots 表
   f. 标记 < (current_rev - 30天内的操作) 的旧操作待删除

3. 清理旧的自动修订版本：
   删除 named_revisions WHERE is_auto=true AND created_at < now() - 30 天
   永久保留所有用户命名的修订版本
```

### 多区域全球架构

```html preview title="多区域全球架构"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>多区域全球架构</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="2" data-step-current="2" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Interviews</p>
    <h1>多区域全球架构</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 396" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="20-collaborative-editor-3-3-title 20-collaborative-editor-3-3-desc">
        <title id="20-collaborative-editor-3-3-title">多区域全球架构</title>
        <desc id="20-collaborative-editor-3-3-desc">多区域全球架构：Architecture图，展示 Region: US-East Load Balancer | Collab Servers | Redis (presence) Primary DB shard (for US docs), Region: EU-West Load Balancer | Collab Servers | Redis (presence), Region: AP-East Load Balancer </desc>
        <defs>
          <pattern id="20-collaborative-editor-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="20-collaborative-editor-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="20-collaborative-editor-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="20-collaborative-editor-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="20-collaborative-editor-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#20-collaborative-editor-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 224,132 V 144 Q 224,152 232,152 H 420 Q 428,152 428,160 V 228" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#20-collaborative-editor-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 488,132 V 165 Q 488,168 485,168 H 485 Q 482,168 482,171 V 228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 744,132 V 176 Q 744,184 736,184 H 544 Q 536,184 536,192 V 228" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#20-collaborative-editor-3-3-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 224,132 V 144 Q 224,152 232,152 H 420 Q 428,152 428,160 V 228"/>
        <rect class="dd-mask" x="276" y="159" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="326" y="168" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CROSS-REGION SY…</text>
        <rect class="dd-mask" x="490" y="192" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="540" y="201" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CROSS-REGION SY…</text>
        <rect class="dd-mask" x="590" y="165" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="640" y="174" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CROSS-REGION SY…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Region: US-East, Region: EU-West, Region: AP-East">
          <rect class="dd-mask" x="108" y="48" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="108" y="48" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="116" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="134" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="224" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Region: US-East</text>
          <text class="dd-txt-muted" x="224" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Load Balancer | Collab Servers |</text>
          <text class="dd-txt-muted" x="224" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Redis (presence) · Primary DB shard…</text>
          <rect class="dd-mask" x="380" y="48" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="380" y="48" width="216" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="388" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="406" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="488" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Region: EU-West</text>
          <text class="dd-txt-muted" x="488" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Load Balancer | Collab Servers |</text>
          <text class="dd-txt-muted" x="488" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Redis (presence)</text>
          <rect class="dd-mask" x="636" y="48" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="636" y="48" width="216" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="644" y="54" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="662" y="63" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="744" y="87" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Region: AP-East</text>
          <text class="dd-txt-muted" x="744" y="105" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Load Balancer | Collab Servers |</text>
          <text class="dd-txt-muted" x="744" y="118" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Redis (presence)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Global Op Log">
          <rect class="dd-mask" x="368" y="228" width="228" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="368" y="228" width="228" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="376" y="234" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="390" y="243" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="482" y="267" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Global Op Log</text>
          <text class="dd-txt-muted" x="482" y="285" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Spanner / CockroachDB with global</text>
          <text class="dd-txt-muted" x="482" y="298" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">strong consistency)</text>
          <text class="dd-wm-accent" x="588" y="306" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <line class="dd-rule" x1="40" y1="344" x2="920" y2="344" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="360" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-store" x="40" y="372" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="380" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="150" y="372" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="380" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

---

## 17. 常见面试追问

### 问：Google Docs 如何处理 Jupiter 协议的单待确认操作限制？

传统 OT 要求客户端等待确认后才能发送下一个操作。Google Docs 对此进行了改进：

```
技术：带修订版本跟踪的操作流水线。

客户端可以不等待确认就发送多个操作，
但必须跟踪：
  - 哪些操作未被确认（待确认）
  - 每个待确认操作基于的修订版本

服务器按顺序处理它们，逐个确认。
客户端在确认到达时调整待确认操作。

这是安全的因为：
  - 服务器按顺序处理（每个客户端连接 FIFO）
  - 服务器将每个操作针对当前服务器状态转换
  - 客户端可以通过重放确认来重建服务器的视图
```

### 问：如何处理包含 100 万字符的文档（超大文档）？

```
挑战：
  1. 加载：1M 字符 * 2 字节 = 最少 2MB
  2. 大文档上的 OT/CRDT 操作
  3. 网络：加载时发送完整文档

解决方案：
  1. 分块加载：
     - 只加载可见视口（例如滚动位置周围的 50KB）
     - 用户滚动时懒加载各部分

  2. 文档分区：
     - 内部将文档分成"段"（例如每页或每 10K 字符）
     - 每个段有自己的操作日志和锁
     - 跨段操作需要分布式事务

  3. 流式快照：
     - 快照存储在 S3 中作为多部分文件
     - 客户端通过范围请求下载

  4. 压缩：
     - 快照和操作使用 Brotli/gzip 压缩
     - 增量压缩：发送与上次快照的差异
```

### 问：如何实现建议编辑（修订跟踪）？

```
建议编辑是带有"建议"标记注释的常规操作。
它们像任何其他操作一样存储在操作日志中，但呈现方式不同。

数据模型：
{
  "type": "insert",
  "chars": "建议的文本",
  "attrs": {
    "suggestion": {
      "suggestionId": "sugg-uuid",
      "authorId": "user-123",
      "createdAt": "..."
    }
  }
}

当建议被接受时：
  - 移除 suggestion 属性，保留内容
  - 这是一个去除 "suggestion" 属性的新操作

当建议被拒绝时：
  - 删除建议的字符（发送删除操作）
  - 其他用户看到删除

建议操作像常规操作一样参与 OT/CRDT。
渲染层决定如何显示它们（删除线 vs 绿色文本）。
```

### 问：权限模型如何与实时引擎交互？

```
编辑者活跃时权限可能发生变化：
  - 所有者在编辑者正在输入时撤销其访问权限

解决方案：
  1. 协同服务器订阅权限变更事件
     （由 API 服务器发布到 Kafka 主题）
  2. 收到 docId 的权限变更事件时：
     a. 查找此服务器上 docId 的所有活跃 WebSocket 连接
     b. 对每个连接：重新检查用户的有效角色
     c. 如果角色现在是 VIEWER 或 NONE：拒绝后续操作消息
     d. 如果角色现在是 NONE：在短暂宽限期后以 403 关闭 WebSocket
  3. 缓存 TTL 为 5 分钟意味着撤销最多有 5 分钟延迟
     （对大多数用例可接受；更高安全性使用更短 TTL）
```

### 问：如果两个用户同时重命名文档会怎样？

```
文档标题不是操作日志的一部分。
标题是 documents 表中的简单元数据字段。

方法：标题使用最后写入者获胜。
  - 标题更改通过 REST API（PATCH /documents/{docId}）
  - 使用乐观锁（version 列）检测冲突
  - 如果用户的标题被覆盖则通知用户
  - 替代方案：将标题视为单字符 CRDT 文本字段

为什么不用 OT 处理标题？
  - 标题短、简单，很少并发编辑
  - 为 256 字符的字段使用完整 OT 基础设施过度设计
  - 对元数据（非文档正文）来说 LWW 是可接受的
```

### 问：文档变化时如何处理评论？

```
评论锚定到文本范围（anchor + head 位置）。
随着文档变化，这些位置必须更新。

方法：将评论锚点存储为操作日志引用，而非绝对位置。

创建评论时：
  记录：{ commentId, docRev: 543, anchor: 10, head: 20 }

解析当前修订版本（600）的评论位置：
  重放从 rev=543 到 rev=600 的操作，在每步调整 anchor/head。
  缓存解析后的位置。

当锚定文本被删除时：
  将评论标记为"孤立"（文本已删除）。
  在侧边栏显示并注明"此评论引用的文本已被删除。"

替代方案（更简单）：
  将评论锚点作为不可见 CRDT 节点嵌入文档文本中。
  CRDT 在所有操作中保留它们。
  这就是 Notion 和 Linear 的处理方式。
```

### 问：如何测试分布式协同编辑器？

```
测试层次：

1. OT/CRDT 转换函数的单元测试：
   基于属性的测试（QuickCheck 风格）：
     - 生成随机操作对
     - 验证收敛性：apply(apply(doc, op1), transform(op2,op1)) ==
                     apply(apply(doc, op2), transform(op1,op2))
   覆盖所有操作类型组合：insert-insert、insert-delete 等。

2. 服务器的集成测试：
   - 模拟 N 个客户端发送并发操作
   - 验证所有客户端收敛到相同的最终状态
   - 测试重连和间隔填补流程

3. 混沌/故障注入测试：
   - 随机丢弃 WebSocket 消息
   - 在会话中途终止协同服务器
   - 短暂分区数据库
   - 验证无数据丢失，正确收敛

4. 负载测试：
   - 同一文档 100 个并发编辑者
   - 10K 个文档，每个 3 个编辑者
   - 测量收敛延迟（p50、p99）
   - 测量 WebSocket 服务器满载时的 CPU

5. 转换函数的模糊测试：
   生成格式错误或对抗性操作。
   验证无 panic，无数据损坏。
```

### 问：如何实现拼写检查和语法建议？

```
拼写/语法检查在客户端运行（出于隐私和延迟考虑）：
  - 使用浏览器内置的拼写检查（contenteditable 属性）
  - 或者：在本地运行 LanguageTool WebAssembly 模块
  - 下划线是本地 UI 装饰，不存储在文档中

对于 AI 语法建议（如 Google Docs 中的 Gemini）：
  1. 客户端将选中文本发送到 AI API（独立服务）
  2. AI 返回建议的替换文本
  3. 建议的替换作为"建议"操作插入（见上文）
  4. 其他用户可以像查看人类建议一样查看和接受/拒绝 AI 建议
```

### 问：大规模导出 DOCX 如何工作？

```
导出是后台任务（非同步）：

1. 客户端调用 POST /v1/documents/{docId}/export { format: "docx" }
2. API 服务器将导出任务入队到队列
3. 立即返回：{ exportId: "exp-123", status: "queued" }

导出 Worker：
  1. 出队任务
  2. 加载文档快照 + 应用待确认操作 -> 获取最终状态
  3. 使用库将 Delta 格式转换为 DOCX（例如 pandoc、docx.js）
  4. 将 DOCX 上传到 S3
  5. 将导出任务状态更新为 "complete" 并附带 S3 URL

客户端轮询：
  GET /v1/exports/exp-123
  -> { status: "complete", downloadUrl: "https://s3.../doc.docx?sig=..." }
  或使用 webhook/WebSocket 通知。

扩展：
  - 导出 Worker 是无状态的，易于扩展
  - 大文档（> 10MB）可能需要 30+ 秒
  - 在文档保存时预生成常见导出（后台处理，用于热门文档）
```

---

## 总结：关键设计决策

| 决策      | 选择                                | 理由                             |
| --------- | ----------------------------------- | -------------------------------- |
| 并发算法  | OT（服务器规范排序）                | 成熟、适用于中央服务器模型       |
| 操作格式  | Delta (retain/insert/delete/format) | 可组合、可逆、支持富文本         |
| 传输      | WebSocket（持久连接）               | 低延迟、服务器推送、有状态会话   |
| 数据库    | PostgreSQL（按 doc_id 分片）        | ACID、适合顺序操作日志、易于分片 |
| 快照存储  | S3 / 对象存储                       | 廉价、持久、可扩展到任意文档大小 |
| 在线状态  | Redis（临时，基于 TTL）             | 快速，光标不需要持久化           |
| 扇出      | Redis Pub/Sub 或 Kafka              | 解耦 WebSocket 服务器之间的依赖  |
| 离线支持  | IndexedDB + 重连时转换              | 在浏览器中工作，通过重放处理间隔 |
| 撤销/重做 | 每用户撤销栈 + 转换                 | 用户只撤销自己的更改             |
| 权限      | 角色层次结构 + 缓存                 | 灵活、检查快速、变更时失效       |
| 版本管理  | 仅追加操作日志 + 快照               | 高效存储，支持任意时间点还原     |
