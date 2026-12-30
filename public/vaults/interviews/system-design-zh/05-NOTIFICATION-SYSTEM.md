# 设计通知系统

## 1. 需求澄清

### 功能需求

| 需求       | 描述                                           |
| ---------- | ---------------------------------------------- |
| 多渠道投递 | Push 通知 (iOS/Android)、SMS、邮件、应用内通知 |
| 实时通知   | 在触发事件后数秒内投递                         |
| 定时通知   | 支持未来时间点投递                             |
| 用户偏好   | 按渠道开启/关闭、免打扰时段、频率上限          |
| 模板系统   | 可复用模板，支持变量替换和本地化               |
| 通知分组   | 将相关通知批量合并为摘要                       |
| 投递追踪   | 追踪已发送、已投递、已打开、已点击状态         |
| 优先级别   | 不同紧急程度对应不同 SLA                       |

### 非功能需求

| 需求     | 目标                 |
| -------- | -------------------- |
| 延迟     | 软实时，P0/P1 < 5 秒 |
| 投递保证 | 至少一次投递         |
| 可用性   | 99.99% 正常运行时间  |
| 可扩展性 | 每天数十亿条通知     |
| 容错性   | 无单点故障           |
| 幂等性   | 防止重复通知         |
| 可观测性 | 端到端追踪和指标     |

### 规模估算

```
DAU:                    10 million
Notifications per user: ~10/day average
Total notifications:    100 million/day

Channel breakdown:
  - Push:    60M/day  (60%)
  - Email:   25M/day  (25%)
  - SMS:      5M/day   (5%)
  - In-app:  10M/day  (10%)
```

### 粗略计算

```
Throughput:
  100M notifications / 86,400 seconds = ~1,157 notifications/sec (average)
  Peak (10x average)                  = ~11,570 notifications/sec

Storage (per notification record ~500 bytes):
  100M * 500 bytes = 50 GB/day
  50 GB * 365 days = ~18 TB/year (before cleanup)

Delivery log (per attempt ~200 bytes):
  With 1.2 avg attempts: 120M * 200 bytes = 24 GB/day

Bandwidth:
  Push payload (~4 KB avg):  60M * 4 KB  = 240 GB/day
  Email payload (~50 KB avg): 25M * 50 KB = 1.25 TB/day
  SMS payload (~160 bytes):   5M * 160 B  = 800 MB/day
  Total outbound: ~1.5 TB/day

User preferences cache:
  10M users * 1 KB = 10 GB (fits in memory)

Device tokens:
  10M users * avg 2 devices * 256 bytes = ~5 GB
```

---

## 2. 通知类型与渠道

### 渠道概览

#### Push 通知 (APNs / FCM)

Push 通知通过 Apple Push Notification Service (APNs) 投递到 iOS 设备，通过 Firebase Cloud Messaging (FCM) 投递到 Android 设备。

```
Payload structure (FCM example):
{
  "message": {
    "token": "device_token_here",
    "notification": {
      "title": "New Message",
      "body": "Alice sent you a message"
    },
    "data": {
      "type": "direct_message",
      "conversation_id": "conv_123",
      "deep_link": "app://messages/conv_123"
    },
    "android": {
      "priority": "HIGH",
      "notification": {
        "channel_id": "messages"
      }
    },
    "apns": {
      "payload": {
        "aps": {
          "badge": 5,
          "sound": "default",
          "category": "MESSAGE"
        }
      }
    }
  }
}
```

#### SMS (Twilio / AWS SNS)

通过电信运营商发送的短文本消息。用于 OTP、安全警报和关键事务消息。

```
Constraints:
  - 160 characters (GSM-7) or 70 characters (UCS-2/Unicode)
  - Concatenated messages: up to 1600 characters (10 segments)
  - Country-specific regulations (TCPA, GDPR)
  - Sender ID or short code registration required
```

#### 邮件 (SendGrid / SES)

支持 HTML、附件和追踪像素的富内容通知。

```
Components:
  - Subject line
  - HTML body (with plain-text fallback)
  - Headers (List-Unsubscribe, Reply-To)
  - Tracking pixel for open tracking
  - Click-tracking URL rewriting
```

#### 应用内通知

通过 WebSocket 或 SSE 连接在应用 UI 内实时显示的通知。

```
Delivery methods:
  - WebSocket (persistent bidirectional connection)
  - Server-Sent Events (unidirectional, simpler)
  - Long polling (fallback)

Stored in notification feed for later retrieval.
```

### 渠道对比表

```
+----------+----------+---------+---------------+-----------+-----------+----------+
| Channel  | Latency  | Cost    | Deliverability| Open Rate | Rich      | Offline  |
|          |          | per msg |               |           | Content   | Support  |
+----------+----------+---------+---------------+-----------+-----------+----------+
| Push     | < 1s     | Free*   | 85-95%        | 5-15%     | Limited   | Yes      |
| SMS      | 1-5s     | $0.01+  | 95-99%        | 90-98%    | No        | Yes      |
| Email    | 1-30s    | $0.001  | 85-95%        | 15-25%    | Full HTML | Yes      |
| In-App   | < 0.5s   | Free    | 100%**        | 40-60%    | Full      | No       |
+----------+----------+---------+---------------+-----------+-----------+----------+

*  Push 在提供商侧免费；基础设施成本另计。
** 仅当用户在应用内活跃时。
```

### 渠道选择策略

```
Priority-based channel selection:

P0 (Security/OTP):     SMS + Push + Email (all channels)
P1 (Direct messages):  Push + In-App (email fallback after 5 min)
P2 (Social activity):  Push + In-App (batched)
P3 (Marketing):        Email only (respect frequency caps)

Fallback chain:
  Push -> In-App -> Email -> SMS (only for critical)
```

---

## 3. 高层设计

### 系统架构图

```html preview title="系统架构图"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>系统架构图</title>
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
      max-width: 1316px;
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
    svg { display: block; width: 100%; min-width: 1316px; }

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
    <h1>系统架构图</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1316 1768" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-notification-system-0-0-title 05-notification-system-0-0-desc">
        <title id="05-notification-system-0-0-title">系统架构图</title>
        <desc id="05-notification-system-0-0-desc">系统架构图：Architecture图，展示 Payment Service, Social Service, Messaging Service, Scheduled Jobs 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="05-notification-system-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="05-notification-system-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="05-notification-system-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="05-notification-system-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="05-notification-system-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#05-notification-system-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="236" y="944" width="828" height="108" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="248" y="948" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="314" y="957" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">MSG QUEUE LAYER (KAFK…</text>
        <rect class="dd-zone" x="252" y="1160" width="796" height="324" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="264" y="1164" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="304" y="1173" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">WORKER LAYER</text>
        <path class="dd-line-muted" d="M 724,140 V 172 Q 724,180 732,180 H 1220 Q 1228,180 1228,188 V 340 Q 1228,348 1220,348 H 656 Q 648,348 648,356 V 416" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 652,480 V 513 Q 652,516 655,516 H 655 Q 658,516 658,519 V 584" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 642,648 V 684 H 638 V 752" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 604,820 V 848 Q 604,856 596,856 H 348 Q 340,856 340,864 V 972" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 633,820 V 864 Q 633,872 625,872 H 564 Q 556,872 556,880 V 972" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 663,820 V 880 Q 663,888 671,888 H 756 Q 764,888 764,896 V 972" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 692,820 V 896 Q 692,904 700,904 H 758 a 6,6 0 0,1 12,0 H 964 Q 972,904 972,912 V 972" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 344,1036 V 1064 Q 344,1072 352,1072 H 584 Q 592,1072 592,1080 V 1188" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#05-notification-system-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 560,1036 V 1080 Q 560,1088 568,1088 H 586 a 6,6 0 0,1 12,0 H 615 Q 623,1088 623,1096 V 1188" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 768,1036 V 1096 Q 768,1104 760,1104 H 663 Q 655,1104 655,1112 V 1188" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 976,1036 V 1112 Q 976,1120 968,1120 H 694 Q 686,1120 686,1128 V 1188" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 601,1252 V 1280 Q 601,1288 593,1288 H 356 Q 348,1288 348,1296 V 1404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 632,1252 V 1296 Q 632,1304 624,1304 H 556 Q 548,1304 548,1312 V 1404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 664,1252 V 1312 Q 664,1320 672,1320 H 744 Q 752,1320 752,1328 V 1404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 695,1252 V 1328 Q 695,1336 703,1336 H 746 a 6,6 0 0,1 12,0 H 948 Q 956,1336 956,1344 V 1404" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 352,1468 V 1496 Q 352,1504 344,1504 H 344 Q 336,1504 336,1512 V 1620" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 552,1468 V 1516 Q 552,1520 548,1520 H 548 Q 544,1520 544,1524 V 1620" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 756,1468 V 1532 Q 756,1536 752,1536 H 752 Q 748,1536 748,1540 V 1620" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 960,1468 V 1548 Q 960,1552 956,1552 H 956 Q 952,1552 952,1556 V 1620" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-0-0-arrow)"/>
        <path data-motion-item data-step="6" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 344,1036 V 1064 Q 344,1072 352,1072 H 584 Q 592,1072 592,1080 V 1188"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Payment Service, Social Service, Messaging Service">
          <rect class="dd-mask" x="852" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="852" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="860" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="874" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="928" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Payment Service</text>
          <rect class="dd-mask" x="1056" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1056" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1064" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1078" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1132" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Social Service</text>
          <rect class="dd-mask" x="468" y="248" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="468" y="248" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="476" y="254" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="490" y="263" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="548" y="291" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Messaging Service</text>
          <rect class="dd-mask" x="680" y="248" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="680" y="248" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="688" y="254" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="704" y="263" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="756" y="291" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Scheduled Jobs</text>
          <rect class="dd-mask" x="648" y="76" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="648" y="76" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="656" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="670" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="724" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Validate &amp; Dedup</text>
          <rect class="dd-mask" x="88" y="76" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="88" y="76" width="224" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="96" y="82" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="114" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="200" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">PostgreSQL (metadata) |</text>
          <text class="dd-txt-ink" x="200" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis (cache, prefs) | S3…</text>
          <rect class="dd-mask" x="364" y="76" width="232" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="364" y="76" width="232" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="372" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="388" y="91" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="480" y="114" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Delivery Tracker |</text>
          <text class="dd-txt-ink" x="480" y="129" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Open/Click Tracker | Error…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Template Engine">
          <rect class="dd-mask" x="572" y="416" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="572" y="416" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="580" y="422" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="594" y="431" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="648" y="459" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Template Engine</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: User Preference Check">
          <rect class="dd-mask" x="556" y="584" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="556" y="584" width="188" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="564" y="590" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="580" y="599" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="650" y="627" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">User Preference Check</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Priority Router / Classifier">
          <rect class="dd-mask" x="568" y="752" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="568" y="752" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="576" y="758" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="592" y="767" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="648" y="790" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Priority Router /</text>
          <text class="dd-txt-ink" x="648" y="805" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Classifier</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: P0 Queue (Critical), P1 Queue (High), P2 Queue (Medium)">
          <rect class="dd-mask" x="252" y="972" width="176" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="252" y="972" width="176" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="260" y="978" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="278" y="987" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="340" y="1015" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">P0 Queue (Critical)</text>
          <rect class="dd-mask" x="480" y="972" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="480" y="972" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="488" y="978" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="506" y="987" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="556" y="1015" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">P1 Queue (High)</text>
          <rect class="dd-mask" x="684" y="972" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="684" y="972" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="692" y="978" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="710" y="987" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="764" y="1015" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">P2 Queue (Medium)</text>
          <rect class="dd-mask" x="896" y="972" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="896" y="972" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="904" y="978" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="922" y="987" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="972" y="1015" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">P3 Queue (Low)</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Channel Dispatcher">
          <rect class="dd-mask" x="564" y="1188" width="168" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="564" y="1188" width="168" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="572" y="1194" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="588" y="1203" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="648" y="1231" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Channel Dispatcher</text>
          <text class="dd-wm-accent" x="724" y="1246" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Push Worker, SMS Worker, Email Worker">
          <rect class="dd-mask" x="268" y="1404" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="268" y="1404" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="276" y="1410" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="292" y="1419" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="344" y="1447" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Push Worker</text>
          <rect class="dd-mask" x="472" y="1404" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="472" y="1404" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="480" y="1410" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="496" y="1419" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="548" y="1447" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SMS Worker</text>
          <rect class="dd-mask" x="676" y="1404" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="676" y="1404" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="684" y="1410" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="700" y="1419" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="752" y="1447" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Email Worker</text>
          <rect class="dd-mask" x="880" y="1404" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="880" y="1404" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="888" y="1410" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="904" y="1419" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="956" y="1447" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">In-App Worker</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: APNs / FCM, Twilio / AWS SNS, SendGrid / SES">
          <rect class="dd-mask" x="268" y="1620" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="268" y="1620" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="276" y="1626" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="290" y="1635" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="344" y="1663" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">APNs / FCM</text>
          <rect class="dd-mask" x="472" y="1620" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="472" y="1620" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="480" y="1626" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="494" y="1635" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="548" y="1663" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Twilio / AWS SNS</text>
          <rect class="dd-mask" x="676" y="1620" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="676" y="1620" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="684" y="1626" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="698" y="1635" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="752" y="1663" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SendGrid / SES</text>
          <rect class="dd-mask" x="880" y="1620" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="880" y="1620" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="888" y="1626" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="902" y="1635" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="956" y="1663" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">WebSocket Server</text>
        </g>
        <line class="dd-rule" x1="40" y1="1716" x2="1276" y2="1716" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1732" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="1744" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1752" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="1744" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="1752" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-input" x="265" y="1744" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="1752" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="375" y="1744" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="1752" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### 组件职责

| 组件                     | 职责                                                   |
| ------------------------ | ------------------------------------------------------ |
| Notification Service API | 接收通知请求、校验、去重、渲染模板、路由到队列         |
| Priority Queue (Kafka)   | 解耦生产者与消费者、支持背压、按分区有序投递           |
| Channel Workers          | 从队列消费、按渠道格式化载荷、调用第三方 API           |
| Template Engine          | 使用变量渲染模板、处理本地化                           |
| User Preference Store    | 存储开启/关闭、免打扰时段、频率上限（缓存在 Redis 中） |
| Delivery Tracker         | 记录每条通知的投递尝试、成功、失败                     |
| WebSocket Server         | 维持持久连接，用于应用内实时投递                       |

---

## 4. 数据模型

### 实体关系

```html preview title="实体关系"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>实体关系</title>
  <link href="https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Geist:wght@400;500;600&family=Geist+Mono:wght@400;500;600&family=Noto+Serif:ital@0;1&family=Noto+Sans+KR:wght@400;500;600&family=Noto+Serif+KR:wght@400&family=Noto+Sans+TC:wght@400;500;600&family=Noto+Serif+TC:wght@400&display=swap" rel="stylesheet">
  <style>
    *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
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
      font-family: var(--font-sans);
      background: var(--color-paper);
      color: var(--color-ink);
      padding: 20px 24px 18px;
    }
    .frame {
      max-width: 1000px;
      width: 100%;
      min-width: 0;
      margin: 0 auto;
    }
    .diagram-container { width: 100%; overflow-x: auto; }
    .eyebrow {
      color: var(--color-muted);
      margin-bottom: 6px;
      font: 500 11px/1.4 var(--font-mono); letter-spacing: 0.18em; text-transform: uppercase;
    }
    h1 {
      font-family: var(--font-serif);
      font-size: clamp(1.35rem, 2vw + 0.6rem, 1.75rem);
      font-weight: 400;
      letter-spacing: -0.02em;
      line-height: 1.18;
      color: var(--color-ink);
      margin-bottom: 16px;
    }
    svg { width: 100%; min-width: 960px; display: block; }
    @media print {
      :root {
        color-scheme: light;
        --color-paper: #f5f5f5;
        --color-ink: #2d3142;
        --color-muted: #4f5d75;
      }
      .diagram-container { overflow-x: visible; }
      svg { min-width: 0; }
    }
  </style>
</head>
<body>
  <div class="frame">
    <p class="eyebrow">Data Model · Interviews</p>
    <h1>实体关系</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 920" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-notification-system-1-1-title 05-notification-system-1-1-desc">
        <title id="05-notification-system-1-1-title">实体关系</title>
        <desc id="05-notification-system-1-1-desc">实体关系：Data Model图，展示 USERS, USER_PREFERENCES, DEVICE_TOKENS, NOTIFICATIONS 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="05-notification-system-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="05-notification-system-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="05-notification-system-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="05-notification-system-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="05-notification-system-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#05-notification-system-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 315,232 V 264 Q 315,272 307,272 H 256 Q 248,272 248,280 V 364" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#05-notification-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 360,232 V 280 Q 360,288 368,288 H 472 Q 480,288 480,296 V 372" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#05-notification-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 405,232 V 296 Q 405,304 413,304 H 474 a 6,6 0 0,1 12,0 H 674 Q 682,304 682,312 V 364" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#05-notification-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 594,252 V 312 Q 594,320 602,320 H 676 a 6,6 0 0,1 12,0 H 734 Q 742,320 742,328 V 364" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#05-notification-system-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 712,568 V 580 Q 712,588 704,588 H 492 Q 484,588 484,596 V 632" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#05-notification-system-1-1-arrow)"/>
        <rect class="dd-mask" x="256" y="312" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="296" y="321" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· CONFIGURES</text>
        <rect class="dd-mask" x="384" y="269" width="72" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="420" y="278" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· REGISTERS</text>
        <rect class="dd-mask" x="510" y="285" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="544" y="294" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RECEIVES</text>
        <rect class="dd-mask" x="636" y="301" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="668" y="310" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· RENDERS</text>
        <rect class="dd-mask" x="574" y="595" width="48" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="598" y="604" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· LOGS</text>
        <rect class="dd-mask" x="264" y="64" width="192" height="168" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="264" y="64" width="192" height="168" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="264" y1="108" x2="456" y2="108" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="276" y="79" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="276" y="98" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">USERS</text>
        <text class="dd-txt-ink" x="276" y="124" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">uuid id PK</text>
        <text class="dd-txt-ink" x="276" y="142" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string email</text>
        <text class="dd-txt-ink" x="276" y="160" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string phone</text>
        <text class="dd-txt-ink" x="276" y="178" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string locale</text>
        <text class="dd-txt-ink" x="276" y="196" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string timezone</text>
        <text class="dd-txt-ink" x="276" y="214" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">timestamp created_at</text>
        <rect class="dd-mask" x="152" y="364" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="152" y="364" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="152" y1="408" x2="344" y2="408" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="164" y="379" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="164" y="398" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">USER_PREFERENCES</text>
        <text class="dd-txt-ink" x="164" y="424" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">uuid id PK</text>
        <text class="dd-txt-ink" x="164" y="442" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">uuid user_id FK</text>
        <text class="dd-txt-ink" x="164" y="460" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string channel</text>
        <text class="dd-txt-ink" x="164" y="478" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">boolean enabled</text>
        <text class="dd-txt-ink" x="164" y="496" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">time quiet_start</text>
        <text class="dd-txt-ink" x="164" y="514" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">time quiet_end</text>
        <text class="dd-txt-ink" x="164" y="532" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">int frequency_cap</text>
        <text class="dd-txt-ink" x="164" y="550" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="384" y="372" width="192" height="184" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="384" y="372" width="192" height="184" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="384" y1="416" x2="576" y2="416" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="396" y="387" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="396" y="406" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">DEVICE_TOKENS</text>
        <text class="dd-txt-ink" x="396" y="432" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">uuid id PK</text>
        <text class="dd-txt-ink" x="396" y="450" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">uuid user_id FK</text>
        <text class="dd-txt-ink" x="396" y="468" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string platform</text>
        <text class="dd-txt-ink" x="396" y="486" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string token</text>
        <text class="dd-txt-ink" x="396" y="504" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">boolean is_active</text>
        <text class="dd-txt-ink" x="396" y="522" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">timestamp last_used_at</text>
        <text class="dd-txt-ink" x="396" y="540" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">timestamp created_at</text>
        <rect class="dd-mask" x="616" y="364" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="616" y="364" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="616" y1="408" x2="808" y2="408" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="628" y="379" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="628" y="398" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">NOTIFICATIONS</text>
        <text class="dd-txt-ink" x="628" y="424" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">uuid id PK</text>
        <text class="dd-txt-ink" x="628" y="442" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">uuid user_id FK</text>
        <text class="dd-txt-ink" x="628" y="460" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">uuid template_id FK</text>
        <text class="dd-txt-ink" x="628" y="478" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string channel</text>
        <text class="dd-txt-ink" x="628" y="496" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string priority</text>
        <text class="dd-txt-ink" x="628" y="514" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string status</text>
        <text class="dd-txt-ink" x="628" y="532" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string idempotency_key</text>
        <text class="dd-txt-ink" x="628" y="550" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="496" y="48" width="196" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="496" y="48" width="196" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="496" y1="92" x2="692" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="508" y="63" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="508" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">NOTIFICATION_TEMPLATES</text>
        <text class="dd-txt-ink" x="508" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">uuid id PK</text>
        <text class="dd-txt-ink" x="508" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string name</text>
        <text class="dd-txt-ink" x="508" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string channel</text>
        <text class="dd-txt-ink" x="508" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string locale</text>
        <text class="dd-txt-ink" x="508" y="180" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">int version</text>
        <text class="dd-txt-ink" x="508" y="198" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string subject_template</text>
        <text class="dd-txt-ink" x="508" y="216" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string body_template</text>
        <text class="dd-txt-ink" x="508" y="234" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <rect class="dd-mask" x="384" y="632" width="192" height="204" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="384" y="632" width="192" height="204" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="384" y1="676" x2="576" y2="676" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="396" y="647" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="396" y="666" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">DELIVERY_LOG</text>
        <text class="dd-txt-ink" x="396" y="692" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">uuid id PK</text>
        <text class="dd-txt-ink" x="396" y="710" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">uuid notification_id FK</text>
        <text class="dd-txt-ink" x="396" y="728" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string channel</text>
        <text class="dd-txt-ink" x="396" y="746" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string status</text>
        <text class="dd-txt-ink" x="396" y="764" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string provider</text>
        <text class="dd-txt-ink" x="396" y="782" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">string provider_msg_id</text>
        <text class="dd-txt-ink" x="396" y="800" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">int attempt_number</text>
        <text class="dd-txt-ink" x="396" y="818" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">…</text>
        <line class="dd-rule" x1="40" y1="868" x2="920" y2="868" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="884" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="894" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="902" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="894" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="902" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

### SQL Schema 定义

```sql
-- Users 表（与通知相关的核心用户数据）
CREATE TABLE users (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email           VARCHAR(255),
    phone           VARCHAR(20),
    locale          VARCHAR(5) DEFAULT 'en',
    timezone        VARCHAR(50) DEFAULT 'UTC',
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX idx_users_email ON users(email);
CREATE INDEX idx_users_phone ON users(phone);

-- 用于 Push 通知的设备令牌
CREATE TABLE device_tokens (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    platform        VARCHAR(10) NOT NULL CHECK (platform IN ('ios', 'android', 'web')),
    token           VARCHAR(512) NOT NULL,
    app_version     VARCHAR(20),
    is_active       BOOLEAN DEFAULT TRUE,
    last_used_at    TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, token)
);

CREATE INDEX idx_device_tokens_user_id ON device_tokens(user_id) WHERE is_active = TRUE;
CREATE INDEX idx_device_tokens_token ON device_tokens(token);

-- 用户通知偏好
CREATE TABLE user_preferences (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    channel         VARCHAR(20) NOT NULL CHECK (channel IN ('push', 'sms', 'email', 'in_app')),
    category        VARCHAR(50) NOT NULL DEFAULT 'all',
    enabled         BOOLEAN DEFAULT TRUE,
    quiet_start     TIME,                    -- e.g., 22:00
    quiet_end       TIME,                    -- e.g., 08:00
    frequency_cap   INTEGER,                 -- max notifications per day for this category
    updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(user_id, channel, category)
);

CREATE INDEX idx_user_preferences_user_id ON user_preferences(user_id);

-- 通知模板
CREATE TABLE notification_templates (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name            VARCHAR(100) NOT NULL,
    channel         VARCHAR(20) NOT NULL,
    locale          VARCHAR(5) DEFAULT 'en',
    version         INTEGER DEFAULT 1,
    subject_template TEXT,                   -- for email subject, push title
    body_template   TEXT NOT NULL,           -- main content with {{variables}}
    variables_schema JSONB,                  -- JSON schema for required variables
    metadata        JSONB DEFAULT '{}',      -- extra channel-specific config
    is_active       BOOLEAN DEFAULT TRUE,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    UNIQUE(name, channel, locale, version)
);

CREATE INDEX idx_templates_name_channel ON notification_templates(name, channel, locale)
    WHERE is_active = TRUE;

-- 通知表（主记录）
CREATE TABLE notifications (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id         UUID NOT NULL REFERENCES users(id),
    template_id     UUID REFERENCES notification_templates(id),
    channel         VARCHAR(20) NOT NULL,
    priority        SMALLINT NOT NULL DEFAULT 2 CHECK (priority BETWEEN 0 AND 3),
    category        VARCHAR(50) NOT NULL DEFAULT 'general',
    status          VARCHAR(20) NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'queued', 'sending', 'sent',
                                          'delivered', 'opened', 'clicked',
                                          'failed', 'cancelled')),
    idempotency_key VARCHAR(255) UNIQUE,
    subject         TEXT,
    body            TEXT NOT NULL,
    payload         JSONB DEFAULT '{}',      -- extra data (deep links, images, etc.)
    scheduled_at    TIMESTAMP WITH TIME ZONE,
    sent_at         TIMESTAMP WITH TIME ZONE,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
) PARTITION BY RANGE (created_at);

-- 按月分区以便管理
CREATE TABLE notifications_2026_01 PARTITION OF notifications
    FOR VALUES FROM ('2026-01-01') TO ('2026-02-01');
CREATE TABLE notifications_2026_02 PARTITION OF notifications
    FOR VALUES FROM ('2026-02-01') TO ('2026-03-01');
CREATE TABLE notifications_2026_03 PARTITION OF notifications
    FOR VALUES FROM ('2026-03-01') TO ('2026-04-01');

CREATE INDEX idx_notifications_user_status ON notifications(user_id, status);
CREATE INDEX idx_notifications_scheduled ON notifications(scheduled_at)
    WHERE status = 'pending' AND scheduled_at IS NOT NULL;
CREATE INDEX idx_notifications_idempotency ON notifications(idempotency_key);

-- 投递日志（追踪每次投递尝试）
CREATE TABLE delivery_log (
    id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    notification_id UUID NOT NULL REFERENCES notifications(id),
    channel         VARCHAR(20) NOT NULL,
    status          VARCHAR(20) NOT NULL
                        CHECK (status IN ('attempting', 'sent', 'delivered',
                                          'failed', 'bounced')),
    provider        VARCHAR(50) NOT NULL,    -- 'apns', 'fcm', 'twilio', 'sendgrid'
    provider_msg_id VARCHAR(255),            -- provider's message ID for tracking
    attempt_number  SMALLINT DEFAULT 1,
    error_code      VARCHAR(50),
    error_message   TEXT,
    response_time_ms INTEGER,
    sent_at         TIMESTAMP WITH TIME ZONE,
    delivered_at    TIMESTAMP WITH TIME ZONE,
    opened_at       TIMESTAMP WITH TIME ZONE,
    clicked_at      TIMESTAMP WITH TIME ZONE,
    created_at      TIMESTAMP WITH TIME ZONE DEFAULT NOW()
) PARTITION BY RANGE (created_at);

CREATE INDEX idx_delivery_log_notification ON delivery_log(notification_id);
CREATE INDEX idx_delivery_log_provider_msg ON delivery_log(provider_msg_id);
CREATE INDEX idx_delivery_log_status ON delivery_log(status, created_at);
```

---

## 5. 详细设计

### 5.1 通知流程

#### 逐步流程

```
1. 事件触发
   某个服务（如消息服务）产生一个通知事件。

2. API 请求
   POST /api/v1/notifications
   {
     "user_id": "user_123",
     "template": "new_message",
     "channels": ["push", "in_app"],
     "priority": 1,
     "variables": {
       "sender_name": "Alice",
       "message_preview": "Hey, are you free..."
     },
     "idempotency_key": "msg_456_notif"
   }

3. 校验与去重
   - 校验请求 schema
   - 检查 idempotency_key 是否与近期通知重复
   - 如果重复，返回已有通知 ID

4. 用户偏好检查
   - 从 Redis 缓存加载用户偏好（回退到数据库）
   - 过滤掉已关闭的渠道
   - 根据用户时区检查免打扰时段
   - 验证频率上限是否已超出

5. 模板渲染
   - 为用户的区域设置和每个渠道加载模板
   - 将变量替换到模板中
   - 验证渲染输出（长度限制等）

6. 优先级分配与路由
   - 根据通知优先级分配到优先级队列
   - 将消息发布到相应的 Kafka topic

7. 队列消费
   - Worker 按优先级顺序从队列消费
   - P0 以最高并发量消费

8. 渠道特定投递
   - 为目标提供商格式化载荷
   - 调用第三方 API（APNs、FCM、Twilio、SendGrid）
   - 在 delivery_log 中记录投递尝试

9. 投递追踪
   - 更新通知状态（sent -> delivered -> opened -> clicked）
   - 处理来自提供商的投递回执 webhook

10. 分析
    - 将指标发送到时序数据库
    - 更新聚合计数器
```

#### 时序图

```html preview title="时序图"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>时序图</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="8" data-step-current="8" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Interviews</p>
    <h1>时序图</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 956" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-notification-system-2-2-title 05-notification-system-2-2-desc">
        <title id="05-notification-system-2-2-title">时序图</title>
        <desc id="05-notification-system-2-2-desc">时序图：Sequence图，展示 Trigger Service, Notification Service, Preference Store, Template Engine 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="05-notification-system-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="05-notification-system-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="05-notification-system-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="05-notification-system-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="05-notification-system-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#05-notification-system-2-2-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="108" y1="92" x2="108" y2="880" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="290" y1="92" x2="290" y2="880" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="476" y1="92" x2="476" y2="880" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="644" y1="92" x2="644" y2="880" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="802" y1="92" x2="802" y2="880" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="958" y1="92" x2="958" y2="880" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="1138" y1="92" x2="1138" y2="880" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Trigger Service to Notification Service">
          <line class="dd-line-link" x1="108" y1="136" x2="290" y2="136" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow-link)"/>
          <rect class="dd-mask" x="159" y="117" width="80" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="199" y="126" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POST /NOTIFY</text>
          <path class="dd-line-muted" d="M 290 184 H 326 V 208 H 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
          <rect class="dd-mask" x="334" y="190" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="396" y="199" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CHECK IDEMPOTENCY K…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Notification Service to Preference Store">
          <line class="dd-line-muted" x1="290" y1="240" x2="476" y2="240" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
          <rect class="dd-mask" x="321" y="221" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="383" y="230" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GET USER PREFERENCES</text>
          <line class="dd-line-muted" x1="476" y1="288" x2="290" y2="288" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#05-notification-system-2-2-arrow)"/>
          <rect class="dd-mask" x="343" y="269" width="80" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="383" y="278" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RETURN PREFS</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Notification Service to Notification Service">
          <path class="dd-line-muted" d="M 290 336 H 326 V 360 H 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
          <rect class="dd-mask" x="334" y="342" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="396" y="351" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CHECK QUIET HOURS &amp;…</text>
          <line class="dd-line-muted" x1="290" y1="392" x2="644" y2="392" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
          <rect class="dd-mask" x="335" y="373" width="96" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="383" y="382" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RENDER TEMPLATE</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Template Engine to Notification Service">
          <line class="dd-line-muted" x1="644" y1="440" x2="290" y2="440" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#05-notification-system-2-2-arrow)"/>
          <rect class="dd-mask" x="333" y="421" width="100" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="383" y="430" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RENDERED CONTENT</text>
          <line class="dd-line-muted" x1="290" y1="488" x2="802" y2="488" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
          <rect class="dd-mask" x="321" y="469" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="383" y="478" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PRODUCE TO PRIORITY…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Notification Service to Trigger Service">
          <line class="dd-line-accent" x1="290" y1="536" x2="108" y2="536" stroke="#bf4520" stroke-width="1.4" marker-end="url(#05-notification-system-2-2-arrow-accent)"/>
          <rect class="dd-mask" x="137" y="517" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="199" y="526" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">202 ACCEPTED {ID: N…</text>
          <line class="dd-line-muted" x1="802" y1="584" x2="958" y2="584" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
          <rect class="dd-mask" x="818" y="565" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="880" y="574" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">CONSUME NOTIFICATION</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Channel Worker to Third-Party Provider">
          <line class="dd-line-muted" x1="958" y1="632" x2="1138" y2="632" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
          <rect class="dd-mask" x="1008" y="613" width="80" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="1048" y="622" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SEND PAYLOAD</text>
          <line class="dd-line-muted" x1="1138" y1="680" x2="958" y2="680" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#05-notification-system-2-2-arrow)"/>
          <rect class="dd-mask" x="1024" y="661" width="48" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="1048" y="670" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">200 OK</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Channel Worker to Kafka Queue">
          <line class="dd-line-muted" x1="958" y1="728" x2="802" y2="728" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#05-notification-system-2-2-arrow)"/>
          <rect class="dd-mask" x="822" y="709" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="880" y="718" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">LOG DELIVERY RESULT</text>
          <line class="dd-line-muted" x1="1138" y1="776" x2="290" y2="776" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#05-notification-system-2-2-arrow)"/>
          <rect class="dd-mask" x="333" y="757" width="100" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="383" y="766" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">DELIVERY WEBHOOK</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Step 8: Notification Service to Notification Service">
          <path class="dd-line-muted" d="M 290 824 H 326 V 848 H 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow)"/>
          <rect class="dd-mask" x="334" y="830" width="84" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="376" y="839" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">UPDATE STATUS</text>
        </g>
        <rect class="dd-mask" x="40" y="32" width="136" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="40" y="32" width="136" height="60" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="48" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="66" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="108" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Trigger Service</text>
        <rect class="dd-mask" x="204" y="32" width="172" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="204" y="32" width="172" height="60" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="212" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="228" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="290" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Notification Service</text>
        <rect class="dd-mask" x="404" y="32" width="144" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-store" x="404" y="32" width="144" height="60" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <rect class="dd-tag-muted" x="412" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="430" y="47" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
        <text class="dd-txt-ink" x="476" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Preference Store</text>
        <rect class="dd-mask" x="576" y="32" width="136" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="576" y="32" width="136" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="584" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="598" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="644" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Template Engine</text>
        <rect class="dd-mask" x="740" y="32" width="124" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="740" y="32" width="124" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="748" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="766" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
        <text class="dd-txt-ink" x="802" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka Queue</text>
        <rect class="dd-mask" x="892" y="32" width="132" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="892" y="32" width="132" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="900" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="916" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
        <text class="dd-txt-ink" x="958" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Channel Worker</text>
        <rect class="dd-mask" x="1052" y="32" width="172" height="60" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-external" x="1052" y="32" width="172" height="60" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <rect class="dd-tag-soft" x="1060" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="1074" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
        <text class="dd-txt-ink" x="1138" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Third-Party Provider</text>
        <line class="dd-rule" x1="40" y1="904" x2="1240" y2="904" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="920" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="936" x2="68" y2="936" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#05-notification-system-2-2-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="939" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="936" x2="212" y2="936" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#05-notification-system-2-2-arrow)"/>
        <text class="dd-txt-muted" x="220" y="939" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="936" x2="352" y2="936" stroke="#bf4520" stroke-width="1.4" marker-end="url(#05-notification-system-2-2-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="939" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

#### API 契约

```
POST /api/v1/notifications

Request:
{
  "user_id": "uuid",
  "user_ids": ["uuid"],              // 用于批量发送（与 user_id 互斥）
  "template": "template_name",
  "channels": ["push", "email"],     // 可选，默认为所有已启用渠道
  "priority": 1,                     // 0-3
  "category": "social",
  "variables": {                     // 模板变量
    "key": "value"
  },
  "payload": {                       // 额外数据
    "deep_link": "app://path",
    "image_url": "https://..."
  },
  "idempotency_key": "unique_key",
  "scheduled_at": "2026-03-01T10:00:00Z"  // 可选，用于定时投递
}

Response (202 Accepted):
{
  "notification_id": "notif_uuid",
  "status": "queued",
  "channels": ["push", "email"],
  "estimated_delivery": "2026-03-01T10:00:05Z"
}

Error Response (400/422):
{
  "error": {
    "code": "INVALID_TEMPLATE",
    "message": "Template 'xyz' not found for channel 'push'",
    "details": {}
  }
}
```

### 5.2 优先级系统

#### 优先级别

```
┌──────────┬───────────────────────────┬──────────┬──────────────────┬───────────────┐
│ 优先级   │ 示例                      │ SLA      │ 队列             │ 重试策略      │
├──────────┼───────────────────────────┼──────────┼──────────────────┼───────────────┤
│ P0       │ OTP、安全警报、           │ < 1s     │ notifications.p0 │ 3次，立即     │
│ 关键     │ 欺诈警告                  │          │ (dedicated)      │ 重试          │
├──────────┼───────────────────────────┼──────────┼──────────────────┼───────────────┤
│ P1       │ 私信、@提及、             │ < 5s     │ notifications.p1 │ 5次，指数     │
│ 高       │ 订单确认                  │          │                  │ 退避          │
├──────────┼───────────────────────────┼──────────┼──────────────────┼───────────────┤
│ P2       │ 点赞、评论、关注、        │ < 30s    │ notifications.p2 │ 3次，指数     │
│ 中       │ 好友请求                  │          │                  │ 退避          │
├──────────┼───────────────────────────┼──────────┼──────────────────┼───────────────┤
│ P3       │ 营销、摘要、              │ < 5min   │ notifications.p3 │ 2次，延迟     │
│ 低       │ 推荐                      │          │ (batch-friendly) │               │
└──────────┴───────────────────────────┴──────────┴──────────────────┴───────────────┘
```

#### 每个优先级的队列架构

```
Kafka Topics:

  notifications.p0 ──► 16 partitions, 3 replicas
       │                Consumer group: p0-workers (32 instances)
       │                Max poll interval: 5s
       │                No batching
       ▼
  [P0 Workers] ──► Dedicated thread pool, highest concurrency

  notifications.p1 ──► 12 partitions, 3 replicas
       │                Consumer group: p1-workers (24 instances)
       │                Max poll interval: 15s
       ▼
  [P1 Workers] ──► High concurrency

  notifications.p2 ──► 8 partitions, 3 replicas
       │                Consumer group: p2-workers (16 instances)
       │                Batch size: 50, linger: 100ms
       ▼
  [P2 Workers] ──► Medium concurrency, supports micro-batching

  notifications.p3 ──► 4 partitions, 3 replicas
       │                Consumer group: p3-workers (8 instances)
       │                Batch size: 200, linger: 1000ms
       ▼
  [P3 Workers] ──► Low concurrency, batch processing
```

#### Worker 分配策略

```python
# Dynamic worker allocation based on queue depth
def calculate_worker_count(priority, queue_depth):
    base_workers = {0: 32, 1: 24, 2: 16, 3: 8}
    max_workers =  {0: 128, 1: 96, 2: 64, 3: 32}

    threshold_per_worker = {0: 100, 1: 500, 2: 2000, 3: 10000}

    needed = max(
        base_workers[priority],
        queue_depth // threshold_per_worker[priority]
    )
    return min(needed, max_workers[priority])
```

### 5.3 模板系统

#### 模板存储与版本管理

```
Template structure:

  template_name: "order_confirmation"
  ├── channel: "push"
  │   ├── locale: "en", version: 3 (active)
  │   ├── locale: "en", version: 2 (inactive)
  │   ├── locale: "zh", version: 2 (active)
  │   └── locale: "es", version: 1 (active)
  ├── channel: "email"
  │   ├── locale: "en", version: 5 (active)
  │   └── locale: "zh", version: 3 (active)
  └── channel: "sms"
      ├── locale: "en", version: 2 (active)
      └── locale: "zh", version: 1 (active)
```

#### 变量替换

```typescript
// Template rendering engine
interface TemplateVariables {
  [key: string]: string | number | boolean;
}

interface RenderedNotification {
  readonly subject: string | null;
  readonly body: string;
  readonly metadata: Record<string, unknown>;
}

function renderTemplate(
  template: NotificationTemplate,
  variables: TemplateVariables
): RenderedNotification {
  const variablePattern = /\{\{(\w+)\}\}/g;

  const renderString = (str: string): string =>
    str.replace(variablePattern, (match, key) => {
      if (!(key in variables)) {
        throw new Error(`Missing template variable: ${key}`);
      }
      return String(variables[key]);
    });

  return {
    subject: template.subject_template
      ? renderString(template.subject_template)
      : null,
    body: renderString(template.body_template),
    metadata: template.metadata ?? {},
  };
}

// Example usage:
// Template: "Hi {{user_name}}, your order #{{order_id}} has shipped!"
// Variables: { user_name: "Alice", order_id: "12345" }
// Result:   "Hi Alice, your order #12345 has shipped!"
```

#### 各渠道模板示例

```
PUSH TEMPLATE:
  Title:  "{{sender_name}} sent you a message"
  Body:   "{{message_preview}}"
  Data:   { "deep_link": "app://messages/{{conversation_id}}" }

EMAIL TEMPLATE:
  Subject: "Your order #{{order_id}} has been confirmed"
  Body:    (HTML)
  <html>
    <body>
      <h1>Order Confirmation</h1>
      <p>Hi {{user_name}},</p>
      <p>Your order <strong>#{{order_id}}</strong> has been confirmed.</p>
      <p>Estimated delivery: {{delivery_date}}</p>
      <a href="{{tracking_url}}">Track your order</a>
    </body>
  </html>

SMS TEMPLATE:
  Body: "[AppName] Your verification code is {{otp_code}}. Expires in 5 min."
```

#### 本地化支持

```typescript
// Template resolution with locale fallback
async function resolveTemplate(
  name: string,
  channel: string,
  userLocale: string
): Promise<NotificationTemplate> {
  // Try exact locale match first
  const exactMatch = await templateRepo.find({
    name,
    channel,
    locale: userLocale,
    isActive: true,
  });

  if (exactMatch) {
    return exactMatch;
  }

  // Fall back to language without region (e.g., "zh-TW" -> "zh")
  const languageOnly = userLocale.split('-')[0];
  const languageMatch = await templateRepo.find({
    name,
    channel,
    locale: languageOnly,
    isActive: true,
  });

  if (languageMatch) {
    return languageMatch;
  }

  // Fall back to English
  const fallback = await templateRepo.find({
    name,
    channel,
    locale: 'en',
    isActive: true,
  });

  if (!fallback) {
    throw new Error(`No template found: name=${name}, channel=${channel}`);
  }

  return fallback;
}
```

### 5.4 用户偏好

#### 按渠道开启/关闭

```typescript
interface UserPreference {
  readonly userId: string;
  readonly channel: 'push' | 'sms' | 'email' | 'in_app';
  readonly category: string;
  readonly enabled: boolean;
  readonly quietStart: string | null; // "22:00"
  readonly quietEnd: string | null; // "08:00"
  readonly frequencyCap: number | null;
}

// Check if notification should be sent
async function shouldSendNotification(
  userId: string,
  channel: string,
  category: string
): Promise<{ allowed: boolean; reason?: string }> {
  const prefs = await getPreferences(userId);

  // 1. Check global channel opt-out
  const globalPref = prefs.find(
    (p) => p.channel === channel && p.category === 'all'
  );
  if (globalPref && !globalPref.enabled) {
    return { allowed: false, reason: 'channel_disabled' };
  }

  // 2. Check category-specific opt-out
  const categoryPref = prefs.find(
    (p) => p.channel === channel && p.category === category
  );
  if (categoryPref && !categoryPref.enabled) {
    return { allowed: false, reason: 'category_disabled' };
  }

  // 3. Check quiet hours
  const quietPref = categoryPref ?? globalPref;
  if (quietPref?.quietStart && quietPref?.quietEnd) {
    const userTz = await getUserTimezone(userId);
    const now = getCurrentTimeInTz(userTz);
    if (isInQuietHours(now, quietPref.quietStart, quietPref.quietEnd)) {
      return { allowed: false, reason: 'quiet_hours' };
    }
  }

  // 4. Check frequency cap
  const effectiveCap = categoryPref?.frequencyCap ?? globalPref?.frequencyCap;
  if (effectiveCap) {
    const sentToday = await getNotificationCountToday(
      userId,
      channel,
      category
    );
    if (sentToday >= effectiveCap) {
      return { allowed: false, reason: 'frequency_cap_exceeded' };
    }
  }

  return { allowed: true };
}
```

#### 免打扰时段

```
免打扰时段逻辑：

  用户时区：America/New_York (UTC-5)
  免打扰时段：22:00 - 08:00

  时间线：
  ─────────────────────────────────────────────────────
  00:00    08:00         22:00    24:00
    │ QUIET  │   ACTIVE    │ QUIET  │
  ─────────────────────────────────────────────────────

  通知在 23:30 UTC 到达：
    → 转换为用户时间：18:30 EST → ACTIVE → 立即发送

  通知在 04:00 UTC 到达：
    → 转换为用户时间：23:00 EST → QUIET → 延迟到 08:00 EST

  例外：P0（关键）通知绕过免打扰时段。
```

#### 频率上限

```
频率上限示例：

  全局：     每天最多 20 条跨所有渠道
  Push：     每天最多 10 条 Push 通知
  邮件：     每天最多 3 封邮件
  营销：     每周最多 1 条营销通知

  基于 Redis 的实现：

  Key:   freq:{user_id}:{channel}:{category}:{date}
  Value: count (integer)
  TTL:   24 hours (auto-cleanup)

  发送前：
    INCR freq:user_123:push:social:2026-03-01
    If result > cap → reject
    Else → proceed with delivery
```

---

## 6. 可靠性与投递保证

### 至少一次投递

```
系统通过以下方式保证至少一次投递：

1. 持久化消息队列（Kafka，replication factor 3）
2. Consumer offset 管理（仅在成功投递后提交）
3. 对暂时性失败的重试机制
4. 对永久性失败的死信队列

流程：
  Producer ──► Kafka (acks=all) ──► Consumer ──► Provider
                                        │
                                   成功时：
                                   commit offset
                                        │
                                   失败时：
                                   不提交 commit
                                   消息重新投递
```

### 去重（幂等键）

```typescript
// Deduplication using Redis with TTL
async function checkAndSetIdempotency(
  idempotencyKey: string,
  notificationId: string
): Promise<{ isDuplicate: boolean; existingId?: string }> {
  const redisKey = `idemp:${idempotencyKey}`;

  // SET NX with 24-hour TTL
  const result = await redis.set(redisKey, notificationId, 'NX', 'EX', 86400);

  if (result === 'OK') {
    return { isDuplicate: false };
  }

  const existingId = await redis.get(redisKey);
  return { isDuplicate: true, existingId: existingId ?? undefined };
}

// Additional deduplication at consumer level
async function deduplicateAtConsumer(notificationId: string): Promise<boolean> {
  const lockKey = `processing:${notificationId}`;
  // Distributed lock with 5-minute TTL
  const acquired = await redis.set(lockKey, '1', 'NX', 'EX', 300);
  return acquired === 'OK';
}
```

### 指数退避重试

```typescript
interface RetryConfig {
  readonly maxAttempts: number;
  readonly baseDelayMs: number;
  readonly maxDelayMs: number;
  readonly jitterMs: number;
}

const RETRY_CONFIGS: Record<number, RetryConfig> = {
  0: { maxAttempts: 3, baseDelayMs: 100, maxDelayMs: 1000, jitterMs: 50 },
  1: { maxAttempts: 5, baseDelayMs: 1000, maxDelayMs: 30000, jitterMs: 500 },
  2: { maxAttempts: 3, baseDelayMs: 5000, maxDelayMs: 60000, jitterMs: 1000 },
  3: { maxAttempts: 2, baseDelayMs: 10000, maxDelayMs: 120000, jitterMs: 2000 },
};

function calculateRetryDelay(
  config: RetryConfig,
  attemptNumber: number
): number {
  const exponentialDelay = config.baseDelayMs * Math.pow(2, attemptNumber - 1);
  const clampedDelay = Math.min(exponentialDelay, config.maxDelayMs);
  const jitter = Math.random() * config.jitterMs;
  return clampedDelay + jitter;
}

// Retry timeline example for P1:
// Attempt 1: immediate
// Attempt 2: ~1s delay
// Attempt 3: ~2s delay
// Attempt 4: ~4s delay
// Attempt 5: ~8s delay
// Total max time: ~15s
```

### 死信队列

```html preview title="死信队列"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>死信队列</title>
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
    <h1>死信队列</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 748" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-notification-system-3-3-title 05-notification-system-3-3-desc">
        <title id="05-notification-system-3-3-title">死信队列</title>
        <desc id="05-notification-system-3-3-desc">死信队列：Architecture图，展示 Main Queue, Worker, Provider, All retries exhausted? 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="05-notification-system-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="05-notification-system-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="05-notification-system-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="05-notification-system-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="05-notification-system-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#05-notification-system-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 488,104 V 116 Q 488,124 496,124 H 501 Q 509,124 509,132 V 184" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#05-notification-system-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 471,240 V 252 Q 471,260 463,260 H 400 Q 392,260 392,268 V 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 513,240 V 268 Q 513,276 521,276 H 591 Q 599,276 599,284 V 336" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 553,336 V 300 Q 553,292 545,292 H 398 a 6,6 0 0,0 -12,0 H 312 Q 304,292 304,284 V 148 Q 304,140 312,140 H 459 Q 467,140 467,148 V 184" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 576,404 V 416 Q 576,424 568,424 H 500 Q 492,424 492,432 V 468" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 484,540 V 554 Q 484,560 490,560 H 490 Q 496,560 496,566 V 604" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-3-3-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 488,104 V 116 Q 488,124 496,124 H 501 Q 509,124 509,132 V 184"/>
        <rect class="dd-mask" x="416" y="273" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="428" y="282" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="518" y="431" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="534" y="440" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Main Queue">
          <rect class="dd-mask" x="420" y="48" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="420" y="48" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Main Queue</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Worker">
          <rect class="dd-mask" x="420" y="184" width="136" height="56" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="420" y="184" width="136" height="56" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <text class="dd-txt-ink" x="488" y="216" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Worker</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Provider, All retries">
          <rect class="dd-mask" x="324" y="344" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="324" y="344" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="392" y="376" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Provider</text>
          <rect class="dd-mask" x="500" y="336" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="500" y="336" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="508" y="342" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="528" y="351" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="576" y="373" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">All retries</text>
          <text class="dd-txt-muted" x="576" y="391" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">exhausted?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Dead Letter Queue">
          <rect class="dd-mask" x="372" y="468" width="232" height="72" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="372" y="468" width="232" height="72" rx="6" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <text class="dd-txt-ink" x="488" y="494" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Dead Letter Queue</text>
          <text class="dd-txt-muted" x="488" y="512" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(notifications.dlq) · - Original</text>
          <text class="dd-txt-muted" x="488" y="525" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">payload &amp; error messages · - Attempt…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: DLQ Processor">
          <rect class="dd-mask" x="396" y="604" width="184" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-optional" x="396" y="604" width="184" height="60" rx="20" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
          <text class="dd-txt-ink" x="488" y="630" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DLQ Processor</text>
          <text class="dd-txt-muted" x="488" y="648" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(manual review + alerting)</text>
        </g>
        <line class="dd-rule" x1="40" y1="696" x2="920" y2="696" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="712" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="724" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="732" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="724" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="732" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-optional" x="275" y="724" width="14" height="10" rx="2" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.24)" stroke-width="1" stroke-dasharray="4,3"/>
        <text class="dd-txt-muted" x="295" y="732" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Async / optional</text>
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

### 投递追踪与回执

```
通知生命周期状态：

  pending ──► queued ──► sending ──► sent ──► delivered ──► opened ──► clicked
                                       │                       │
                                       └──► failed ◄──────────┘
                                       │                    (bounce)
                                       └──► cancelled

用于投递回执的 Webhook 处理：

  POST /webhooks/sendgrid
  {
    "event": "delivered",
    "sg_message_id": "abc123",
    "timestamp": 1709308800
  }

  POST /webhooks/twilio
  {
    "MessageSid": "SM123",
    "MessageStatus": "delivered"
  }

  POST /webhooks/fcm (HTTP v1 delivery data via BigQuery export)
  {
    "message_id": "projects/xxx/messages/123",
    "event": "message_delivered"
  }

  APNs：使用 APNs feedback service 检测无效令牌。
```

---

## 7. 速率限制与节流

### 每用户速率限制

```typescript
// Sliding window rate limiter using Redis
async function checkUserRateLimit(
  userId: string,
  channel: string
): Promise<{ allowed: boolean; retryAfterMs?: number }> {
  const limits: Record<string, { count: number; windowSec: number }> = {
    push: { count: 30, windowSec: 3600 }, // 30 push/hour
    sms: { count: 5, windowSec: 3600 }, // 5 SMS/hour
    email: { count: 10, windowSec: 3600 }, // 10 emails/hour
    in_app: { count: 100, windowSec: 3600 }, // 100 in-app/hour
  };

  const limit = limits[channel];
  if (!limit) {
    return { allowed: true };
  }

  const key = `ratelimit:${userId}:${channel}`;
  const now = Date.now();
  const windowStart = now - limit.windowSec * 1000;

  // Redis sorted set: score = timestamp, value = notification ID
  const pipeline = redis.pipeline();
  pipeline.zremrangebyscore(key, 0, windowStart); // Remove old entries
  pipeline.zcard(key); // Count current window
  pipeline.zadd(key, now, `${now}:${Math.random()}`); // Add current request
  pipeline.expire(key, limit.windowSec); // Set TTL

  const results = await pipeline.exec();
  const currentCount = results[1][1] as number;

  if (currentCount >= limit.count) {
    const oldestInWindow = await redis.zrange(key, 0, 0, 'WITHSCORES');
    const retryAfterMs =
      oldestInWindow.length > 1
        ? Number(oldestInWindow[1]) + limit.windowSec * 1000 - now
        : limit.windowSec * 1000;

    return { allowed: false, retryAfterMs };
  }

  return { allowed: true };
}
```

### 每渠道速率限制（提供商限制）

```
提供商速率限制（必须遵守）：

┌────────────┬────────────────────────────────────────────┐
│ 提供商     │ 速率限制                                   │
├────────────┼────────────────────────────────────────────┤
│ APNs       │ 无严格限制，但高流量时会节流。             │
│            │ 建议：每个 topic < 100K/sec                │
├────────────┼────────────────────────────────────────────┤
│ FCM        │ 每项目 1,000 msg/sec（可申请增加）。       │
│            │ Batch API：500 messages/call               │
├────────────┼────────────────────────────────────────────┤
│ Twilio     │ 每个电话号码 1 msg/sec (SMS)               │
│            │ 每个 messaging service 100 msg/sec         │
├────────────┼────────────────────────────────────────────┤
│ SendGrid   │ 取决于套餐。典型值：10K-100K/sec           │
├────────────┼────────────────────────────────────────────┤
│ AWS SES    │ 默认：14 emails/sec（可申请增加到           │
│            │ 1000+/sec）                                │
├────────────┼────────────────────────────────────────────┤
│ AWS SNS    │ SMS：因国家而异 (1-20 msg/sec)             │
│            │ 软限制：20 SMS/sec (US)                    │
└────────────┴────────────────────────────────────────────┘
```

```typescript
// Token bucket rate limiter for provider calls
class TokenBucketRateLimiter {
  private readonly capacity: number;
  private readonly refillRatePerSec: number;
  private tokens: number;
  private lastRefillTime: number;

  constructor(capacity: number, refillRatePerSec: number) {
    this.capacity = capacity;
    this.refillRatePerSec = refillRatePerSec;
    this.tokens = capacity;
    this.lastRefillTime = Date.now();
  }

  tryAcquire(tokensNeeded: number = 1): boolean {
    this.refill();

    if (this.tokens >= tokensNeeded) {
      this.tokens -= tokensNeeded;
      return true;
    }

    return false;
  }

  private refill(): void {
    const now = Date.now();
    const elapsed = (now - this.lastRefillTime) / 1000;
    const newTokens = elapsed * this.refillRatePerSec;

    this.tokens = Math.min(this.capacity, this.tokens + newTokens);
    this.lastRefillTime = now;
  }
}

// Usage per provider:
const providerLimiters = {
  fcm: new TokenBucketRateLimiter(1000, 1000),
  apns: new TokenBucketRateLimiter(50000, 50000),
  twilio: new TokenBucketRateLimiter(100, 100),
  sendgrid: new TokenBucketRateLimiter(10000, 10000),
};
```

### 频率上限

```
每用户每日/每周上限：

  全局每日上限：       50 notifications/day
  Push 每日上限：      20/day
  邮件每日上限：       5/day
  营销每周上限：       3/week
  社交每日上限：       30/day

  实现：

  Redis keys:
    freq:daily:{user_id}:{channel}    TTL: end of day (user TZ)
    freq:weekly:{user_id}:marketing   TTL: end of week
    freq:daily:{user_id}:global       TTL: end of day

  发送前：
    1. INCR freq:daily:{user_id}:global
    2. If > 50 → drop (log reason)
    3. INCR freq:daily:{user_id}:{channel}
    4. If > channel_cap → drop
    5. INCR freq:{period}:{user_id}:{category}
    6. If > category_cap → drop
    7. Proceed with delivery

  超出上限时的选项：
    a) 静默丢弃（记录日志用于分析）
    b) 排队等待摘要投递
    c) 降级到较不打扰的渠道
```

---

## 8. 扩展性

### Kafka 分区策略

```
按 user_id 分区以确保每个用户的顺序性：

  Topic: notifications.p1
  Partitions: 12
  Partition key: user_id

  分区分配：
    hash(user_id) % num_partitions → partition number

  这保证了：
    ✓ 同一用户的所有通知进入同一分区
    ✓ 每用户有序投递
    ✓ 均匀分布（假设用户 ID 分布均匀）

  扩展分区：
    100M notifications/day = ~1,157/sec average, ~11,570/sec peak

    按每分区 1,000 messages/sec 吞吐量：
      P0: 16 partitions → 16,000 msg/sec capacity
      P1: 12 partitions → 12,000 msg/sec capacity
      P2:  8 partitions →  8,000 msg/sec capacity
      P3:  4 partitions →  4,000 msg/sec capacity
      Total: 40 partitions → 40,000 msg/sec capacity

  热分区缓解：
    - 如果单个用户产生大量消息（如名人被提及），
      使用复合键：user_id + notification_type
    - 或将高流量用户路由到专用溢出 topic
```

### Worker 自动扩缩

```
基于队列深度和消费者延迟的自动扩缩：

  监控的指标：
    - Consumer group lag（消息积压量）
    - 每条消息的平均处理时间
    - 每个 Worker 的错误率

  扩缩规则：

  ┌─────────────┬──────────────────────┬──────────────────────────────┐
  │ 指标        │ 阈值                 │ 动作                         │
  ├─────────────┼──────────────────────┼──────────────────────────────┤
  │ Lag         │ > 10,000 (P0)        │ 扩容 50%                     │
  │             │ > 50,000 (P1)        │ 扩容 50%                     │
  │             │ > 200,000 (P2/P3)    │ 扩容 25%                     │
  ├─────────────┼──────────────────────┼──────────────────────────────┤
  │ Lag         │ < 100 持续 10 分钟   │ 缩容 25%                     │
  ├─────────────┼──────────────────────┼──────────────────────────────┤
  │ 错误率      │ 每 Worker > 10%      │ 对该 Worker 触发熔断         │
  │             │ 全集群 > 30%         │ 告警 + 暂停消费              │
  ├─────────────┼──────────────────────┼──────────────────────────────┤
  │ 延迟        │ p99 > 2x SLA         │ 扩容 25%                     │
  └─────────────┴──────────────────────┴──────────────────────────────┘

  Kubernetes HPA 配置（概念性）：
    minReplicas: 4
    maxReplicas: 64
    metrics:
      - kafka consumer lag
      - CPU utilization (secondary)
    scaleUpPeriod: 30s
    scaleDownPeriod: 300s
    scaleDownStabilization: 600s
```

### 数据库分片

```
通知表的分片策略：

  主分片键：user_id
  分片数量：16 shards（可扩展）

  分片分配：
    shard_id = consistent_hash(user_id) % num_shards

  优点：
    ✓ 用户的通知共置（查询高效）
    ✓ 均匀分布
    ✓ 每个分片独立扩展

  每个分片的 Schema：
    notifications_shard_00
    notifications_shard_01
    ...
    notifications_shard_15

  每个分片进一步按 created_at（按月）分区：
    notifications_shard_00_2026_01
    notifications_shard_00_2026_02
    ...

  查询路由：
    SELECT * FROM notifications WHERE user_id = ?
    → 路由到分片：consistent_hash(user_id) % 16
    → 在分片内：查询正确的月度分区

  跨分片查询（管理/分析）：
    → 并行扇出到所有分片
    → 聚合结果
    → 或者使用包含全量数据的只读副本进行分析
```

```
投递日志分片：

  分片键：notification_id（与通知共置）
  保留期：主存储 30 天，归档到冷存储

  冷存储 (S3/GCS)：
    分区依据：date/channel/status
    格式：Parquet（列式存储，分析高效）
    保留期：1 年
```

### 用户偏好缓存

```
缓存层级：

  L1：进程内缓存（Worker 本地）
      大小：10K 最近活跃用户
      TTL：60 秒
      淘汰策略：LRU

  L2：Redis 集群
      大小：全部 10M 用户（~10 GB）
      TTL：1 小时
      失效方式：偏好更新时写透

  L3：PostgreSQL（数据源）
      在 L2 缓存未命中时查询

  缓存键格式：
    user_prefs:{user_id}

  缓存值 (JSON)：
    {
      "channels": {
        "push":   { "enabled": true,  "quiet": ["22:00", "08:00"], "cap": 20 },
        "email":  { "enabled": true,  "quiet": null,               "cap": 5  },
        "sms":    { "enabled": false, "quiet": null,               "cap": null},
        "in_app": { "enabled": true,  "quiet": null,               "cap": null}
      },
      "categories": {
        "marketing": { "push": false, "email": true },
        "social":    { "push": true,  "email": false }
      },
      "timezone": "America/New_York",
      "locale": "en"
    }

  失效流程：
    用户更新偏好
    → 写入 PostgreSQL
    → 删除 Redis key（惰性重新加载）
    → 发布失效事件到 Kafka
    → 所有 Worker 清除该用户的 L1 缓存
```

---

## 9. 监控与分析

### 关键指标

```
投递指标：
┌──────────────────────┬──────────────────────────────────────────────┐
│ 指标                 │ 描述                                         │
├──────────────────────┼──────────────────────────────────────────────┤
│ delivery_rate        │ 成功投递的通知百分比                         │
│ open_rate            │ 已投递通知中被打开的百分比                   │
│ click_rate           │ 已打开通知中有点击行为的百分比               │
│ bounce_rate          │ 退信/退回的通知百分比（邮件/SMS）            │
│ opt_out_rate         │ 收到通知后选择退出的用户百分比               │
│ unsubscribe_rate     │ 每个通知活动的退订量                         │
└──────────────────────┴──────────────────────────────────────────────┘

延迟指标：
┌──────────────────────┬──────────────────────────────────────────────┐
│ 指标                 │ 目标                                         │
├──────────────────────┼──────────────────────────────────────────────┤
│ e2e_latency_p50      │ < 500ms (P0), < 2s (P1)                    │
│ e2e_latency_p95      │ < 1s (P0), < 5s (P1)                       │
│ e2e_latency_p99      │ < 3s (P0), < 10s (P1)                      │
│ queue_wait_time_p95  │ < 100ms (P0), < 1s (P1)                    │
│ provider_latency_p95 │ < 500ms (push), < 2s (email), < 3s (SMS)   │
└──────────────────────┴──────────────────────────────────────────────┘

系统健康指标：
┌──────────────────────┬──────────────────────────────────────────────┐
│ 指标                 │ 告警阈值                                     │
├──────────────────────┼──────────────────────────────────────────────┤
│ queue_depth          │ > 100K (P0), > 500K (P1)                   │
│ consumer_lag         │ 持续增长超过 5 分钟                          │
│ error_rate           │ 每渠道 > 5%                                  │
│ dlq_growth           │ > 100 messages/hour                         │
│ provider_errors      │ 每提供商 > 1%                                │
│ worker_cpu           │ 持续 > 80%                                   │
│ redis_memory         │ > 80% 容量                                   │
└──────────────────────┴──────────────────────────────────────────────┘
```

### 每渠道错误追踪

```
错误分类：

  Push：
    - InvalidToken（移除设备令牌，停止重试）
    - ExpiredToken（刷新令牌，重试）
    - PayloadTooLarge（记录日志，不重试）
    - ServiceUnavailable（退避重试）
    - TopicDisabled（记录日志，告警）

  SMS：
    - InvalidNumber（标记用户电话无效）
    - CarrierBlocked（尝试备用运营商）
    - RateLimited（退避，重试）
    - InsufficientFunds（告警运维团队）
    - Unreachable（退避重试）

  邮件：
    - HardBounce（标记邮箱无效，停止发送）
    - SoftBounce（最多重试 3 次）
    - SpamComplaint（自动取消用户订阅）
    - Throttled（退避，重试）
    - InvalidAddress（标记无效）

错误处理代码：

  function classifyError(channel, errorCode):
    if isRetryable(channel, errorCode):
      return { action: 'RETRY', delay: calculateBackoff() }
    if isTokenInvalid(channel, errorCode):
      return { action: 'INVALIDATE_TOKEN' }
    if isPermanentFailure(channel, errorCode):
      return { action: 'DLQ', alert: errorCode.severity === 'HIGH' }
    return { action: 'LOG_AND_SKIP' }
```

### 通知内容 A/B 测试

```
A/B 测试框架：

  实验定义：
  {
    "experiment_id": "exp_001",
    "name": "Order confirmation subject line",
    "template": "order_confirmation",
    "channel": "email",
    "variants": [
      {
        "id": "control",
        "weight": 50,
        "subject": "Your order #{{order_id}} is confirmed"
      },
      {
        "id": "variant_a",
        "weight": 50,
        "subject": "Great news! Order #{{order_id}} confirmed"
      }
    ],
    "success_metric": "open_rate",
    "min_sample_size": 10000,
    "start_date": "2026-03-01",
    "end_date": "2026-03-15"
  }

  分配：
    variant = variants[hash(user_id + experiment_id) % total_weight]

  追踪：
    对每条通知记录：
      - experiment_id
      - variant_id
      - delivered (boolean)
      - opened (boolean)
      - clicked (boolean)
      - timestamp

  分析（每日任务）：
    - 计算每个变体的 open_rate
    - 运行统计显著性检验（卡方检验）
    - 当显著性 > 95% 时自动推广优胜方案
```

### 仪表板

```
实时仪表板面板：

  ┌──────────────────────────────────────────────────────────────┐
  │                NOTIFICATION SYSTEM DASHBOARD                │
  ├──────────────┬──────────────┬──────────────┬────────────────┤
  │  Total Sent  │  Delivered   │   Opened     │   Clicked      │
  │  1.2M/hr     │  1.14M/hr   │   285K/hr    │   42K/hr       │
  │  ▲ 5%        │  95.2%       │   25.0%      │   3.7%         │
  ├──────────────┴──────────────┴──────────────┴────────────────┤
  │                                                              │
  │  Latency (p95)              Error Rate by Channel            │
  │  ┌─────────────────┐       ┌─────────────────┐              │
  │  │ P0: ██ 0.8s     │       │ Push:  ██ 0.5%  │              │
  │  │ P1: ████ 3.2s   │       │ Email: ███ 1.2% │              │
  │  │ P2: █████ 12s   │       │ SMS:   █ 0.3%   │              │
  │  │ P3: ██████ 45s  │       │ InApp: ▏ 0.01%  │              │
  │  └─────────────────┘       └─────────────────┘              │
  │                                                              │
  │  Queue Depth                Worker Utilization               │
  │  ┌─────────────────┐       ┌─────────────────┐              │
  │  │ P0: 124         │       │ Push:  ██████ 60%│              │
  │  │ P1: 3,451       │       │ Email: ████ 45%  │              │
  │  │ P2: 45,200      │       │ SMS:   ██ 20%    │              │
  │  │ P3: 120,000     │       │ InApp: █████ 55% │              │
  │  └─────────────────┘       └─────────────────┘              │
  │                                                              │
  │  DLQ Messages: 23 (last hour)    Active Experiments: 4      │
  └──────────────────────────────────────────────────────────────┘
```

---

## 10. 部署架构

### 多区域部署

```html preview title="多区域部署"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>多区域部署</title>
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
    svg { display: block; width: 100%; min-width: 1000px; }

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
    <h1>多区域部署</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1000 904" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-notification-system-4-4-title 05-notification-system-4-4-desc">
        <title id="05-notification-system-4-4-title">多区域部署</title>
        <desc id="05-notification-system-4-4-desc">多区域部署：Architecture图，展示 GLOBAL LOAD BALANCER (Route53 / CloudFlare), US-EAST Region, EU-WEST Region, AP-SOUTH Region 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="05-notification-system-4-4-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="05-notification-system-4-4-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="05-notification-system-4-4-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="05-notification-system-4-4-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="05-notification-system-4-4-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#05-notification-system-4-4-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 320,152 V 188 Q 320,196 312,196 H 172 Q 164,196 164,204 V 320" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#05-notification-system-4-4-arrow-accent)"/>
        <path class="dd-line-muted" d="M 362,152 V 209 Q 362,212 365,212 H 365 Q 368,212 368,215 V 320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 404,152 V 220 Q 404,228 412,228 H 564 Q 572,228 572,236 V 320" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 616,160 V 236 Q 616,244 624,244 H 798 Q 806,244 806,252 V 312" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 810,396 V 424 Q 810,432 802,432 H 650 Q 642,432 642,440 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 646,632 V 660 Q 646,668 638,668 H 508 Q 500,668 500,676 V 736" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 168,384 V 440 Q 168,448 176,448 H 309 Q 317,448 317,456 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 376,384 V 464 H 372 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-4-4-arrow)"/>
        <path class="dd-line-muted" d="M 576,384 V 472 Q 576,480 568,480 H 435 Q 427,480 427,488 V 548" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-4-4-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 320,152 V 188 Q 320,196 312,196 H 172 Q 164,196 164,204 V 320"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: GLOBAL LOAD BALANCER, Notification Service (API)">
          <rect class="dd-mask" x="272" y="84" width="180" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="272" y="84" width="180" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="280" y="90" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="296" y="99" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="362" y="121" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">GLOBAL LOAD BALANCER</text>
          <text class="dd-txt-muted" x="362" y="139" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Route53 / CloudFlare)</text>
          <text class="dd-wm-accent" x="444" y="146" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="504" y="76" width="224" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="504" y="76" width="224" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="512" y="82" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="528" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="616" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Notification Service (API)</text>
          <text class="dd-txt-muted" x="616" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">3+ instances behind ALB,</text>
          <text class="dd-txt-muted" x="616" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Auto-scaling</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: US-EAST Region, EU-WEST Region, AP-SOUTH Region">
          <rect class="dd-mask" x="88" y="320" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="320" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="326" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="335" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="164" y="363" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">US-EAST Region</text>
          <rect class="dd-mask" x="292" y="320" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="320" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="326" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="335" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="368" y="363" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">EU-WEST Region</text>
          <rect class="dd-mask" x="496" y="320" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="496" y="320" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="504" y="326" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="518" y="335" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="572" y="363" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">AP-SOUTH Region</text>
          <rect class="dd-mask" x="700" y="312" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="700" y="312" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="708" y="318" width="36" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="726" y="327" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="806" y="351" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Kafka Cluster</text>
          <text class="dd-txt-muted" x="806" y="369" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">6 brokers, MirrorMaker 2, 3-day</text>
          <text class="dd-txt-muted" x="806" y="382" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">retention</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Worker Fleet, Cross-Region Sync">
          <rect class="dd-mask" x="540" y="548" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="540" y="548" width="204" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="548" y="554" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="564" y="563" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">WORK</text>
          <text class="dd-txt-ink" x="642" y="587" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Worker Fleet</text>
          <text class="dd-txt-muted" x="642" y="605" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Push (8-64), Email (4-32), SMS</text>
          <text class="dd-txt-muted" x="642" y="618" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(4-16), In-app (4-32)</text>
          <rect class="dd-mask" x="256" y="548" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="256" y="548" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="264" y="554" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="282" y="563" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">QUEUE</text>
          <text class="dd-txt-ink" x="372" y="587" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Cross-Region Sync</text>
          <text class="dd-txt-muted" x="372" y="605" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Kafka MirrorMaker 2 (async) · -</text>
          <text class="dd-txt-muted" x="372" y="618" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PostgreSQL logical replication (user…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Data Stores">
          <rect class="dd-mask" x="384" y="736" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="384" y="736" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="392" y="742" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="410" y="751" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="500" y="775" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Data Stores</text>
          <text class="dd-txt-muted" x="500" y="793" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">PostgreSQL (primary/replica), Redis</text>
          <text class="dd-txt-muted" x="500" y="806" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(6 nodes), S3/GCS</text>
        </g>
        <line class="dd-rule" x1="40" y1="852" x2="960" y2="852" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="868" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="880" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="888" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="880" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="888" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="275" y="880" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="888" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### 故障切换策略

```
故障切换场景及处理方式：

1. 单个 Worker 故障
   ─────────────────────
   检测：健康检查失败（Kubernetes liveness probe）
   动作：Pod 自动重启
   影响：Kafka 将分区重新分配给剩余 Worker
   RTO：< 30 秒

2. 提供商故障（如 FCM 宕机）
   ──────────────────────────────────
   检测：某提供商 60 秒内错误率 > 50%
   动作：熔断器打开
              → 消息排队到重试 topic
              → 发送告警给值班人员
              → 如果有备用提供商则切换
   影响：受影响渠道投递延迟
   RTO：提供商恢复后自动恢复

3. Kafka Broker 故障
   ─────────────────────
   检测：ISR（In-Sync Replicas）数量下降
   动作：自动选举 leader（replication factor 3）
   影响：短暂的消费中断（< 10 秒）
   RTO：< 10 秒

4. 整个区域故障
   ────────────────────
   检测：Global LB 的健康检查失败
   动作：Route53 故障切换到备用区域
              → 备用区域 Kafka 已有复制数据
              → 备用区域 Worker 接管
   影响：部分通知可能重复（至少一次投递）
   RTO：< 60 秒（DNS 传播）

5. 数据库故障
   ─────────────────
   检测：连接主库超时
   动作：将只读副本提升为主库
              → 更新连接字符串
              → 切换期间 Worker 使用缓存的偏好
   影响：偏好短暂处于只读状态
   RTO：< 120 秒

熔断器配置：

  ┌─────────────────────────────────────────────────────────┐
  │                   CIRCUIT BREAKER                       │
  │                                                         │
  │  状态：CLOSED ──► OPEN ──► HALF-OPEN ──► CLOSED        │
  │                                                         │
  │  CLOSED → OPEN：                                        │
  │    触发条件：60 秒窗口内失败率 > 50%                     │
  │    或：> 100 次连续失败                                  │
  │                                                         │
  │  OPEN → HALF-OPEN：                                     │
  │    等待：30 秒冷却期                                     │
  │    动作：允许 5 个探测请求通过                            │
  │                                                         │
  │  HALF-OPEN → CLOSED：                                   │
  │    触发条件：5 个探测请求中 4 个成功                      │
  │                                                         │
  │  HALF-OPEN → OPEN：                                     │
  │    触发条件：5 个探测请求中 2 个失败                      │
  └─────────────────────────────────────────────────────────┘
```

---

## 11. 常见面试追问

### 如何处理通知风暴（病毒式事件）？

```
问题：一个病毒式帖子在几秒内产生数百万条通知。
         例如：名人发帖 → 1000万粉丝每人收到一条通知。

解决方案：

1. 检测
   - 监控队列深度增长率
   - 当单个事件产生 > 100K 通知时告警
   - 尽早识别"扇出"事件

2. 背压
   - Kafka 天然提供背压机制
   - Worker 以可持续的速率消费
   - 优先级队列确保 P0/P1 不被 P2/P3 饿死

3. 渐进式扇出
   不一次性产生 1000万条消息：

   事件：名人发帖
     → 向 "fan-out" topic 产生 1 条消息
     → Fan-out Worker 分批读取粉丝列表（每次 1000 个）
     → 限流分批产生通知
     → 总扇出耗时 5-10 分钟，而非瞬间涌入

   ┌────────┐    ┌──────────┐    ┌──────────────┐    ┌─────────┐
   │ Event  │───>│ Fan-out  │───>│  Batch 1     │───>│ Workers │
   │        │    │ Queue    │    │  (1K users)   │    │         │
   │        │    │          │───>│  Batch 2     │───>│         │
   │        │    │          │    │  (1K users)   │    │         │
   │        │    │          │───>│  ...         │───>│         │
   │        │    │          │    │  Batch 10K   │    │         │
   └────────┘    └──────────┘    └──────────────┘    └─────────┘

4. 智能降级
   - 如果队列深度 > 阈值，自动将 P3 降级为摘要
   - 将同一事件的多条通知合并为一条
   - "Alice 和其他 4,999 人赞了你的帖子"

5. 自动扩缩
   - Kubernetes HPA 根据队列深度扩展 Worker
   - 为预期的病毒式事件预配容量
   - 使用 Spot/可抢占实例应对突发流量
```

### 如何实现摘要/批量处理？

```html preview title="如何实现摘要/批量处理？"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>如何实现摘要/批量处理？</title>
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
    <h1>如何实现摘要/批量处理？</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 776" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-notification-system-5-5-title 05-notification-system-5-5-desc">
        <title id="05-notification-system-5-5-title">如何实现摘要/批量处理？</title>
        <desc id="05-notification-system-5-5-desc">如何实现摘要/批量处理？：Architecture图，展示 Notification arrives, Is user eligible for digest? (preference + category check), Send immediately, Add to digest buffer (Redis ZSET) Key: digest:{user_id}:{category} 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="05-notification-system-5-5-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="05-notification-system-5-5-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="05-notification-system-5-5-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="05-notification-system-5-5-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="05-notification-system-5-5-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#05-notification-system-5-5-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 482,104 V 121 Q 482,124 479,124 H 479 Q 476,124 476,127 V 168" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#05-notification-system-5-5-arrow-accent)"/>
        <path class="dd-line-muted" d="M 449,252 V 264 Q 449,272 441,272 H 352 Q 344,272 344,280 V 340" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 511,252 V 280 Q 511,288 519,288 H 568 Q 576,288 576,296 V 332" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 580,408 V 420 Q 580,428 572,428 H 494 Q 486,428 486,436 V 472" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 445,540 V 552 Q 445,560 437,560 H 358 Q 350,560 350,568 V 628" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-5-5-arrow)"/>
        <path class="dd-line-muted" d="M 503,540 V 568 Q 503,576 511,576 H 600 Q 608,576 608,584 V 620" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#05-notification-system-5-5-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 482,104 V 121 Q 482,124 479,124 H 479 Q 476,124 476,127 V 168"/>
        <rect class="dd-mask" x="384" y="279" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="396" y="288" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="528" y="269" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="544" y="278" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="386" y="567" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="398" y="576" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="540" y="557" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="556" y="566" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Notification arrives">
          <rect class="dd-mask" x="392" y="48" width="180" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="392" y="48" width="180" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="482" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Notification arrives</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Is user eligible for digest?">
          <rect class="dd-mask" x="380" y="168" width="200" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="380" y="168" width="200" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="388" y="174" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="408" y="183" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="480" y="206" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Is user eligible for</text>
          <text class="dd-txt-ink" x="480" y="221" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">digest?</text>
          <text class="dd-txt-muted" x="480" y="239" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(preference + category check)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Send immediately, Add to digest buffer (Redis ZSET)">
          <rect class="dd-mask" x="268" y="340" width="152" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="268" y="340" width="152" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="344" y="372" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Send immediately</text>
          <rect class="dd-mask" x="460" y="332" width="232" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="460" y="332" width="232" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="576" y="359" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Add to digest buffer (Redis</text>
          <text class="dd-txt-ink" x="576" y="374" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ZSET)</text>
          <text class="dd-txt-muted" x="576" y="392" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Key: digest:{user_id}:{category}</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Count &gt;= threshold OR">
          <rect class="dd-mask" x="384" y="472" width="188" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="384" y="472" width="188" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="392" y="478" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="412" y="487" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="478" y="509" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Count &gt;= threshold OR</text>
          <text class="dd-txt-muted" x="478" y="527" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Time &gt;= interval?</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Wait (Cron scans every 5 min), Flush Digest:">
          <rect class="dd-mask" x="240" y="628" width="212" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="240" y="628" width="212" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="346" y="653" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Wait (Cron scans every 5</text>
          <text class="dd-txt-ink" x="346" y="668" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">min)</text>
          <rect class="dd-mask" x="492" y="620" width="232" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="492" y="620" width="232" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="608" y="646" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Flush Digest:</text>
          <text class="dd-txt-muted" x="608" y="664" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">1. Read all items from buffer · 2.</text>
          <text class="dd-txt-muted" x="608" y="677" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Render digest template · 3. Send as…</text>
        </g>
        <line class="dd-rule" x1="40" y1="724" x2="920" y2="724" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="740" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="752" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="760" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="752" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="760" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="752" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="760" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### 如何追踪通知效果？

```
追踪管道：

  1. 投递追踪（服务端）
     - 记录：queued → sent → delivered → failed
     - 来源：提供商 API 响应 + webhooks

  2. 打开追踪
     邮件：1x1 追踪像素
       <img src="https://track.example.com/open?id=notif_123" />
     Push：用户点击通知打开应用
       → 应用上报：POST /api/v1/notifications/notif_123/opened
     应用内：组件可见性观察器

  3. 点击追踪
     邮件：URL 重写
       原始：https://example.com/product/456
       追踪：https://track.example.com/click?id=notif_123&url=...
     Push：Deep link handler 上报点击
     应用内：onClick handler

  4. 转化追踪
     将通知关联到下游行为：
       notification_id → 用户打开应用 → 完成购买
       归因窗口：通知投递后 24 小时

  5. 聚合
     每日批处理任务按以下维度聚合：
       - 模板
       - 渠道
       - 类别
       - 用户分群
       - 时间段

  关键指标：
    CTR（点击率）= clicks / delivered
    转化率 = conversions / delivered
    退出率 = 24 小时内退出数 / delivered
    每通知收入 = 归因收入 / delivered
```

### 如何处理退订？

```
退订流程：

  1. 一键退订（邮件，法律要求）
     Email header: List-Unsubscribe: <https://example.com/unsub?token=xxx>
     Email header: List-Unsubscribe-Post: List-Unsubscribe=One-Click

     点击后：
       → 验证 token
       → 更新 user_preferences：channel=email, category=X, enabled=false
       → 使 Redis 缓存失效
       → 返回确认页面
       → 记录退订事件用于分析

  2. 细粒度偏好页面
     https://example.com/notification-preferences?token=xxx

     显示：
       ┌──────────────────────────────────────────┐
       │  通知偏好                                │
       │                                          │
       │  Push 通知                               │
       │  ├── 消息              [ON]  [OFF]       │
       │  ├── 社交动态          [ON]  [OFF]       │
       │  ├── 营销              [ON]  [OFF]       │
       │  └── 产品更新          [ON]  [OFF]       │
       │                                          │
       │  邮件                                    │
       │  ├── 消息              [ON]  [OFF]       │
       │  ├── 社交动态          [ON]  [OFF]       │
       │  ├── 每周摘要          [ON]  [OFF]       │
       │  └── 营销              [ON]  [OFF]       │
       │                                          │
       │  SMS                                     │
       │  ├── 安全警报          [ON]  [always on] │
       │  └── 营销              [ON]  [OFF]       │
       │                                          │
       │  [退订全部]                               │
       └──────────────────────────────────────────┘

  3. 合规性
     - CAN-SPAM：必须在 10 个工作日内执行退订
     - GDPR：必须提供便捷的退出机制
     - TCPA：SMS 营销需要明确同意
     - 实现：同步处理退订（立即生效）

  4. 重新参与
     退订后，定期提供重新订阅的机会：
       - 30 天后应用内提示
       - "你正在错过..." （但绝不通过已退订的渠道发送）
```

### 如何实现带图片的富通知？

```
各渠道的富通知支持：

1. iOS 富 Push（Notification Service Extension）
   载荷：
   {
     "aps": {
       "alert": { "title": "New photo", "body": "Alice shared a photo" },
       "mutable-content": 1
     },
     "media_url": "https://cdn.example.com/images/thumb_123.jpg",
     "media_type": "image"
   }

   iOS Notification Service Extension 会在展示前
   下载图片并附加到通知上。

   要求：
     - 图片必须 < 10 MB
     - 支持格式：JPEG、PNG、GIF
     - 必须使用 HTTPS
     - 推荐缩略图：最大 1038 x 1038 像素

2. Android 富 Push（FCM BigPictureStyle）
   载荷：
   {
     "message": {
       "notification": {
         "title": "New photo",
         "body": "Alice shared a photo",
         "image": "https://cdn.example.com/images/thumb_123.jpg"
       }
     }
   }

   要求：
     - 图片由系统自动下载
     - 推荐：2:1 宽高比
     - 最大尺寸：1 MB（推荐 200 KB）

3. 邮件富内容
   - 通过 CID 或托管 URL 内联图片
   - 响应式 HTML 模板
   - 预览文本（preheader text）
   - 兼容暗色模式的样式

4. 图片处理管道
   当通知需要图片时：
     1. 在通知载荷中提供源图片 URL
     2. 图片处理服务创建缩略图：
        - Push iOS：1038x1038
        - Push Android：800x400
        - 邮件：600px 宽
     3. 上传到 CDN 并设置缓存头
     4. 在通知载荷中包含 CDN URL
     5. 在 CDN 上设置 TTL（与通知相关性窗口匹配）

   ┌──────────┐    ┌──────────┐    ┌─────┐    ┌──────────┐
   │ Source   │───>│ Image    │───>│ CDN │───>│ Device   │
   │ Image    │    │ Resizer  │    │     │    │ renders  │
   └──────────┘    └──────────┘    └─────┘    └──────────┘
```

---

## 面试总结清单

```
设计通知系统时，需要涵盖以下方面：

  [x] 需求与规模估算
  [x] 多渠道支持（Push、SMS、邮件、应用内）
  [x] 基于消息队列的异步架构
  [x] 基于优先级的处理
  [x] 带本地化的模板系统
  [x] 用户偏好和免打扰时段
  [x] 至少一次投递与去重
  [x] 指数退避重试 + 死信队列
  [x] 速率限制（每用户 + 每提供商）
  [x] 频率上限
  [x] 带分区/分片的数据库设计
  [x] 偏好缓存策略
  [x] 监控与分析
  [x] 多区域部署
  [x] 故障切换与熔断器

需要讨论的关键权衡取舍：
  - 至少一次 vs 精确一次投递
  - 延迟 vs 成本（SMS 昂贵但可靠）
  - Push vs Pull 应用内通知
  - 即时 vs 批量/摘要投递
  - 单队列 vs 优先级队列
  - 单体通知服务 vs 按渠道的微服务
```
