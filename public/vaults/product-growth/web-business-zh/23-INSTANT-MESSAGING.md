# 即时通讯与实时聊天

## 这是什么？

即时通讯（IM，Instant Messaging）是让用户之间实时交换文本、图片、视频、文件等消息的系统。微信、WhatsApp、Slack、Discord 都属于 IM 产品。作为 Web 开发者，你可能需要在应用中嵌入聊天功能（客服聊天、团队协作、社区互动），也可能需要从零构建一个完整的通讯系统。

IM 的核心技术挑战是"实时性"——消息必须在毫秒级别送达。传统的 HTTP 请求-响应模式做不到这一点，所以 IM 系统普遍采用 WebSocket 长连接或类似技术来维持客户端与服务器之间的持久通道。除了消息传递本身，一个成熟的 IM 系统还要处理在线状态、已读回执、正在输入提示、消息存储、多端同步、推送通知、端到端加密等一系列复杂功能。

## 为什么要懂？

几乎所有现代应用都有实时通讯需求：电商的客服聊天、SaaS 的团队协作、社交平台的私信、在线教育的师生互动。即使你不从零造轮子，接入第三方 IM SDK（如融云、环信、SendBird、Firebase）也需要理解底层概念，否则无法做出正确的架构决策。面试中 IM 系统设计也是高频题目——它涉及长连接管理、消息可靠投递、分布式架构、存储策略、安全加密等核心知识点，能全面考察候选人的系统设计能力。

## 业务流程

### 建立连接

1. 用户登录后，客户端通过 WebSocket 与服务器建立长连接
2. 服务器验证身份（Token 鉴权），将连接注册到连接管理器
3. 服务器推送离线期间的未读消息和状态更新
4. 客户端维持心跳（Heartbeat），定期告诉服务器"我还活着"
5. 连接断开时自动重连，保证消息不丢失

### 单聊消息流转

```html preview title="单聊消息流转"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>单聊消息流转</title>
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
      --motion-total: 1680ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>单聊消息流转</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="23-instant-messaging-0-0-title 23-instant-messaging-0-0-desc">
        <title id="23-instant-messaging-0-0-title">单聊消息流转</title>
        <desc id="23-instant-messaging-0-0-desc">单聊消息流转：Architecture图，展示 发送方, 服务器 （存储 + 路由）, 接收方, 推送通知 （APNs / FCM） 之间的关系与流转。</desc>
        <defs>
          <pattern id="23-instant-messaging-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="23-instant-messaging-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="23-instant-messaging-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="23-instant-messaging-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="23-instant-messaging-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#23-instant-messaging-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 200,148 H 217 Q 220,148 220,151 V 151 Q 220,154 223,154 H 292" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#23-instant-messaging-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 444,139 H 456 Q 464,139 464,131 V 104 Q 464,96 472,96 H 536" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-instant-messaging-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 444,161 H 472 Q 480,161 480,169 V 190 Q 480,198 488,198 H 536" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-instant-messaging-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 200,148 H 217 Q 220,148 220,151 V 151 Q 220,154 223,154 H 292"/>
        <rect class="dd-mask" x="224" y="135" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="256" y="144" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">WEBSOCKET</text>
        <rect class="dd-mask" x="490" y="177" width="36" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="508" y="188" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">离线</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 发送方">
          <rect class="dd-mask" x="48" y="116" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="116" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="124" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">发送方</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 服务器">
          <rect class="dd-mask" x="292" y="112" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="292" y="112" width="152" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="300" y="118" width="36" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="318" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">STORE</text>
          <text class="dd-txt-ink" x="368" y="152" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">服务器</text>
          <text class="dd-txt-muted" x="368" y="170" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">（存储 + 路由）</text>
          <text class="dd-wm-accent" x="436" y="182" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 接收方, 推送通知">
          <rect class="dd-mask" x="536" y="64" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="536" y="64" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="544" y="70" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="558" y="79" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="612" y="107" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">接收方</text>
          <rect class="dd-mask" x="536" y="164" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="536" y="164" width="152" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="544" y="170" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="558" y="179" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="612" y="201" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">推送通知</text>
          <text class="dd-txt-muted" x="612" y="219" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">（APNs / FCM）</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="920" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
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
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>3</span> of 3</span>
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

1. 发送方通过 WebSocket 将消息发送到服务器
2. 服务器生成全局唯一消息 ID，写入消息存储
3. 服务器查询接收方连接状态——在线则通过 WebSocket 直接推送
4. 接收方收到后发送 ACK（确认收到），服务器更新消息状态为"已送达"
5. 若接收方离线，服务器触发推送通知（APNs / FCM）
6. 接收方上线后拉取离线消息（Pull 模式兜底）

### 群聊消息流转

1. 发送方将消息发送到服务器，标注目标群组 ID
2. 服务器查询群成员列表（可能几百甚至几千人）
3. 对于小群（<200 人）：写扩散——为每个成员生成一条消息副本存入各自收件箱
4. 对于大群（>200 人）：读扩散——消息只存一份，成员读取时按群时间线拉取
5. 在线成员通过 WebSocket 实时收到，离线成员下次上线时拉取

### 多媒体消息处理

1. 发送方先将文件上传到对象存储（OSS / S3），获取文件 URL
2. 消息体中只存文件元信息（URL、类型、大小、缩略图 URL）
3. 接收方根据元信息按需加载——先显示缩略图，点击再下载原图/原文件
4. 图片/视频自动生成缩略图和多分辨率版本，节省带宽

### 消息搜索

1. 消息写入存储时同步写入搜索引擎（Elasticsearch）
2. 用户搜索时按关键词、发送人、时间范围、消息类型等维度过滤
3. 搜索结果高亮匹配词，点击可跳转到对话上下文
4. 注意：端到端加密的消息无法在服务端做全文搜索，只能在本地搜索

## 常见术语

| 术语                               | 解释                                                                |
| ---------------------------------- | ------------------------------------------------------------------- |
| **WebSocket**                      | 全双工通信协议，客户端和服务器可以随时互相发消息，IM 的基础通信方式 |
| **长连接（Long Connection）**      | 客户端与服务器之间持续保持的 TCP 连接，避免每次通信都重新握手       |
| **心跳（Heartbeat）**              | 客户端定期发送的小数据包，告诉服务器连接还活着，通常 30-60 秒一次   |
| **ACK（确认应答）**                | 接收方确认收到消息的回执，是消息可靠投递的关键机制                  |
| **消息 ID（Message ID）**          | 全局唯一标识，用于去重、排序和状态追踪。通常用 Snowflake 算法生成   |
| **写扩散（Fan-out on Write）**     | 发消息时为每个接收方各写一份副本，读取快但写入放大                  |
| **读扩散（Fan-out on Read）**      | 消息只存一份，接收方读取时聚合，写入少但读取慢                      |
| **已读回执（Read Receipt）**       | 告诉发送方对方已经查看了消息，单聊和群聊实现复杂度差异很大          |
| **正在输入（Typing Indicator）**   | 告诉对方"我正在打字"，通过 WebSocket 发送短暂状态信号实现           |
| **在线状态（Presence）**           | 用户当前是在线、离线、忙碌还是隐身，需要实时广播给好友列表          |
| **推送通知（Push Notification）**  | 用户离线时通过 APNs（iOS）或 FCM（Android/Web）发送系统通知         |
| **E2EE（端到端加密）**             | 消息在发送端加密、接收端解密，服务器只看到密文，无法读取内容        |
| **消息漫游（Message Roaming）**    | 用户换设备后仍能看到历史消息，需要服务端持久存储                    |
| **多端同步（Multi-device Sync）**  | 同一账号在手机、电脑、平板上保持消息状态一致                        |
| **聊天审核（Content Moderation）** | 对消息内容进行合规检测，过滤违规信息（色情、暴力、垃圾广告）        |

## 常见模式

### 模式一：消息可靠投递三板斧

确保消息"不丢、不重、不乱序"是 IM 系统的核心难题。

1. **不丢**：发送方 → 服务器 ACK（确认服务器收到）；服务器 → 接收方 ACK（确认接收方收到）。任一环节超时未收到 ACK 则重发。
2. **不重**：每条消息带全局唯一 ID，接收方对同一 ID 去重。
3. **不乱序**：使用递增的序列号（Sequence Number），接收方按序列号排序显示。

**适用场景：** 所有 IM 系统的基础要求。

**取舍：** ACK 机制增加了网络开销和实现复杂度，但没有它消息就不可靠。

### 模式二：写扩散 vs 读扩散

| 维度     | 写扩散                   | 读扩散                       |
| -------- | ------------------------ | ---------------------------- |
| 发消息   | 慢（N 个成员写 N 次）    | 快（只写 1 次）              |
| 读消息   | 快（直接读自己的收件箱） | 慢（需要聚合多个群的时间线） |
| 存储成本 | 高（消息被复制 N 份）    | 低（消息只存 1 份）          |
| 适用场景 | 小群、单聊               | 大群、频道、直播聊天室       |

**业界做法：** 小群用写扩散，大群用读扩散，混合使用。微信、钉钉都是这个思路。

### 模式三：在线状态管理

用户量大时，在线状态是个高频更新的数据。常见方案：

- **小规模**：WebSocket 连接本身就是在线标志，断开即离线。状态存 Redis，好友列表订阅状态变更。
- **大规模**：采用"拉取 + 订阅"混合模式。打开聊天窗口时拉取对方当前状态，同时订阅后续变更。不活跃的好友不主动推送，减少广播压力。

**取舍：** 状态的"准确性"和"及时性"需要平衡。状态更新太频繁会造成带宽浪费，更新太慢用户体验差。

### 模式四：端到端加密（E2EE）

消息在发送方设备上用接收方公钥加密，只有接收方的私钥能解密。服务器全程只传递密文。

**典型协议：** Signal Protocol（WhatsApp、Signal 使用）。核心概念包括双棘轮算法（Double Ratchet）、预共享密钥（Pre-Key Bundle）。

**取舍：** E2EE 意味着服务端无法做内容审核、无法做服务端全文搜索、无法帮用户恢复丢失的消息。安全与便利之间必须做取舍。

### 模式五：聊天机器人与自动化

在 IM 系统中嵌入 Bot，处理常见的自动化场景：

- **客服机器人**：自动回答 FAQ，复杂问题转人工
- **通知机器人**：系统事件（部署完成、告警、审批提醒）推送到群聊
- **工作流机器人**：在聊天中触发操作（/approve、/deploy、/create-ticket）

**实现方式：** Bot 以特殊用户身份接入 WebSocket，监听特定消息模式或指令，通过 Webhook 或 API 与外部系统交互。

## 踩坑提醒

1. **WebSocket 不是万能的**：移动端网络不稳定，WebSocket 会频繁断开。必须实现自动重连 + 指数退避（Exponential Backoff），同时用 HTTP 轮询作为降级方案。重连后要拉取离线消息补齐。
2. **消息顺序比你想的复杂**：分布式环境下，不同服务器的时钟不一致，不能用时间戳排序。要用服务端分配的递增序列号。群聊中"谁的消息先到"取决于网络延迟，可能出现 A 看到的顺序和 B 看到的不一样。
3. **群聊已读回执是性能杀手**：单聊已读回执简单——告诉对方"我读了"。但群聊中 500 人的群，每条消息要追踪 500 个人的已读状态，存储和计算成本巨大。常见做法是只显示"已读人数"而非"谁读了"。
4. **推送通知的合并问题**：用户离线时收到 100 条消息，不能推 100 条通知。需要合并通知（"你有 3 个对话的 15 条新消息"），并且已在其他端读过的消息不应再推送。
5. **消息存储策略决定成本**：永久保存所有消息成本高昂。需要分层存储——热数据（近期消息）放数据库/缓存，冷数据（历史消息）转到对象存储或归档库。明确告知用户消息保留期限。
6. **多端同步的幽灵问题**：用户在手机上删了一条消息，但电脑端还显示。多端同步要用操作日志（Operation Log），每个操作带序列号，各端按日志回放保持一致。
7. **正在输入提示的滥发**：每敲一个字都发 Typing 事件会造成大量无意义的网络流量。应该做节流（Throttle）——首次触发立刻发，之后每 3-5 秒最多发一次，停止输入后发送"停止输入"事件。
8. **大文件传输阻塞消息通道**：文件上传走 WebSocket 会阻塞正常消息。文件一定要走单独的 HTTP 上传通道到对象存储，WebSocket 只传文件元信息。
9. **聊天审核的延迟**：内容审核（AI 检测 + 人工复审）需要时间。先发后审可能让违规内容短暂可见，先审后发会让正常用户感到消息延迟。需要根据业务场景选择策略。
10. **加密消息的密钥管理**：E2EE 中如果用户丢失私钥（换手机、卸载 App），历史消息将永久无法解密。需要提供密钥备份方案（如 iCloud 备份、安全密码导出），但这又削弱了 E2EE 的安全性。

## 行业实战经验与非显而易见的最佳实践

### 1. 会话级严格单调递增 `seq_id` 与空洞检测（为什么绝对不能用时间戳排消息）

新手往往用 `created_at` 时间戳给聊天消息排序，并认为只要 WebSocket 在线就不会丢消息。在真实移动网络下，电梯、地铁和 Wi-Fi/蜂窝切换会导致处于半开状态（Half-Open TCP）的 WebSocket 静默丢包，且分布式服务器节点之间存在毫秒级 NTP 时钟漂移。
- **微信 / Slack / Discord 的工业级同步机制**：每个会话（或每个用户的同步信箱 Timeline）维护一个严格单调递增的整数序列号（`seq_id = 1041, 1042, 1043...`）。
- **确定性空洞自愈（Gap Detection）**：客户端本地 SQLite / IndexedDB 记录已同步的最大水位线 `local_max_seq = 1041`。如果下一帧 WebSocket 推过来的消息是 `seq_id = 1044`，客户端立刻识别出中间缺失了 `[1042, 1043]` 的空洞，自动触发一次 HTTP 增量拉取 `GET /sync?after_seq=1041`，补齐空洞后再推进本地水位线——从根本上杜绝“静默丢消息”。

```html preview title="会话级严格单调递增 seqid 与空洞检测（为什么绝对不能用时间戳排消息）"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>会话级严格单调递增 seqid 与空洞检测（为什么绝对不能用时间戳排消息）</title>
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
      --motion-total: 1680ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="3" data-step-current="3" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Product Growth</p>
    <h1>会话级严格单调递增 seqid 与空洞检测（为什么绝对不能用时间戳排消息）</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 372" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="23-instant-messaging-1-1-title 23-instant-messaging-1-1-desc">
        <title id="23-instant-messaging-1-1-title">会话级严格单调递增 seqid 与空洞检测（为什么绝对不能用时间戳排消息）</title>
        <desc id="23-instant-messaging-1-1-desc">1. 会话级严格单调递增 seqid 与空洞检测（为什么绝对不能用时间戳排消息）：Sequence图，展示 客户端 (本地水位 local_max_seq = 1041), WebSocket 网关, 增量同步接口 (HTTP) 之间的关系与流转。</desc>
        <defs>
          <pattern id="23-instant-messaging-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="23-instant-messaging-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="23-instant-messaging-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="23-instant-messaging-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="23-instant-messaging-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#23-instant-messaging-1-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="260" y1="108" x2="260" y2="296" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="478" y1="108" x2="478" y2="296" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="674" y1="108" x2="674" y2="296" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: WebSocket 网关 to 客户端">
          <line class="dd-line-muted" x1="478" y1="152" x2="260" y2="152" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#23-instant-messaging-1-1-arrow)"/>
          <rect class="dd-mask" x="293" y="131" width="152" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="369" y="142" fill="#4f5d75" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">推送新消息 (seq_id =…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: 客户端 to 增量同步接口">
          <line class="dd-line-link" x1="260" y1="200" x2="674" y2="200" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#23-instant-messaging-1-1-arrow-link)"/>
          <rect class="dd-mask" x="307" y="181" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="369" y="190" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GET /SYNC?AFTER_SEQ…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: 增量同步接口 to 客户端">
          <line class="dd-line-accent" x1="674" y1="248" x2="260" y2="248" stroke="#bf4520" stroke-width="1.4" marker-end="url(#23-instant-messaging-1-1-arrow-accent)"/>
          <rect class="dd-mask" x="295" y="227" width="148" height="14" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="369" y="238" fill="#bf4520" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">返回完整消息段 [1042…</text>
        </g>
        <rect class="dd-mask" x="168" y="32" width="184" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="168" y="32" width="184" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="176" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="192" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
        <text class="dd-txt-ink" x="260" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">客户端</text>
        <text class="dd-txt-muted" x="260" y="84" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">本地水位 local_max_seq…</text>
        <rect class="dd-mask" x="408" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="408" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="416" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="432" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
        <text class="dd-txt-ink" x="478" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">WebSocket 网关</text>
        <rect class="dd-mask" x="604" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="604" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="612" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="626" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
        <text class="dd-txt-ink" x="674" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">增量同步接口</text>
        <text class="dd-txt-muted" x="674" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">HTTP</text>
        <line class="dd-rule" x1="40" y1="320" x2="920" y2="320" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="336" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="352" x2="68" y2="352" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#23-instant-messaging-1-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="355" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="352" x2="212" y2="352" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#23-instant-messaging-1-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="355" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="352" x2="352" y2="352" stroke="#bf4520" stroke-width="1.4" marker-end="url(#23-instant-messaging-1-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="355" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>3</span> of 3</span>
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

### 2. 万人大群的“已读回执与在线状态扇出风暴（Fan-Out Storm）”

在单聊中，一条“已读回执”或“正在输入 / 在线状态变更”只需要通知 1 个人。但在一个 10,000 人的企业大群或 Discord 频道里，如果管理员发了一条全员公告，3,000 人在同一秒打开查看，系统若把每个人的已读回执广播给群内全部 10,000 人，单条消息就会瞬间产生 $3,000 \times 10,000 = 30,000,000$ 条 WebSocket 推送，直接把网关集群打崩。
- **经过实战检验的分级降级法则**：
  - **已读水位线（Read Watermark）与按需拉取**：每个用户在每个会话只存一个 `last_read_seq_id` 整数（而不是给每条消息存一张已读用户关联表）。当群人数超过阈值（如 100 人）时，关闭实时已读列表广播，改为发送方点开“查看已读详情”抽屉时再按需分页查询。
  - **视口订阅（Viewport-Scoped Presence）**：进入万人社区时，客户端绝不全量订阅所有成员的在线状态，而是仅向网关订阅当前屏幕滚动视口（Viewport）内可见的那 30 个头像的实时状态。

### 3. 链接预览（Link Unfurling）引发的万人 DDoS 与服务端 SSRF 漏洞

当用户在 5,000 人的群里发了一个网址 `https://example.com/news`，标题和缩略图卡片由谁去抓取？
- **陷阱一（客户端直接抓取）**：如果让群里 5,000 个接收者的手机客户端各自去请求这个 URL 生成预览，不仅你的用户会瞬间变成攻击目标网站的 DDoS 肉鸡，而且攻击者只要在群里发一个自己搭建的探针链接，就能瞬间拿到群里所有人的真实家庭 IP 地址！
- **陷阱二（业务后端直接抓取）**：如果由业务后端直接请求用户发来的 URL，攻击者会发送 `http://169.254.169.254/latest/meta-data/`（窃取云主机 IAM 密钥）或通过 DNS 重绑定攻击内网 Redis/数据库（SSRF 服务端请求伪造）。
- **生产标准架构**：必须由后端异步去重抓取一次（同一 URL 结果全局缓存），且抓取器必须部署在**完全物理隔离、无法访问任何内网网段与云元数据接口的沙箱出口代理（Egress Sandbox Proxy）**中，同时将外链图片转存至自有安全图片 CDN。

## 速查表

| 场景            | 推荐方案                       | 说明                   |
| --------------- | ------------------------------ | ---------------------- |
| 基础单聊        | WebSocket + Redis + MySQL      | 最简方案，适合中小规模 |
| 大规模群聊      | 读扩散 + 消息队列 + 分库分表   | 减少写放大，水平扩展   |
| 客服聊天        | 第三方 SDK（Intercom/Zendesk） | 成熟方案，自建性价比低 |
| 团队协作        | 自建 + WebSocket + Bot 生态    | 需要深度定制时才自建   |
| 高安全场景      | E2EE + Signal Protocol         | 合规要求严格时使用     |
| 直播弹幕/聊天室 | 读扩散 + 消息丢弃策略          | 允许丢消息，优先实时性 |

| 消息状态            | 含义                   | 实现方式                      |
| ------------------- | ---------------------- | ----------------------------- |
| 已发送（Sent）      | 消息到达服务器         | 服务器返回 ACK 给发送方       |
| 已送达（Delivered） | 消息到达接收方设备     | 接收方客户端返回 ACK 给服务器 |
| 已读（Read）        | 接收方打开并查看了消息 | 接收方发送 Read Receipt 事件  |

| 技术选型                  | 适用场景         | 说明                         |
| ------------------------- | ---------------- | ---------------------------- |
| WebSocket                 | 双向实时通信     | IM 首选，浏览器原生支持      |
| SSE（Server-Sent Events） | 单向推送         | 只需要服务器推消息的场景     |
| 长轮询（Long Polling）    | 降级方案         | WebSocket 不可用时的备选     |
| Socket.IO                 | 快速开发         | 自动降级、房间管理、开箱即用 |
| MQTT                      | IoT / 低带宽场景 | 轻量协议，适合移动端弱网环境 |

| 问题         | 解决方案                                     |
| ------------ | -------------------------------------------- |
| 消息丢失     | 双 ACK 机制 + 离线消息补拉 + 消息去重        |
| 消息乱序     | 服务端分配递增序列号，客户端按序列号排序     |
| 连接频繁断开 | 自动重连 + 指数退避 + HTTP 降级              |
| 群消息延迟   | 大群改用读扩散 + 消息队列异步分发            |
| 存储成本高   | 冷热分离 + 消息过期策略 + 对象存储归档       |
| 多端不同步   | 操作日志（Op Log）+ 全局序列号 + 增量同步    |
| 搜索性能差   | Elasticsearch 索引 + 异步写入 + 缓存热门查询 |
