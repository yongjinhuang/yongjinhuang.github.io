# 预订与预约系统

## 这是什么？

预订系统就是让用户在未来某个时间锁定某个资源的应用。资源可以是酒店房间、餐厅座位、医生门诊、会议室、机票座位、健身课程——任何有容量限制且按时间分配的东西。你作为开发者要解决的核心问题是：在同一个时间段内，多个人想要同一个资源，怎么公平、准确、可靠地分配。

## 为什么要懂？

预订系统几乎无处不在。SaaS 日历排期、医疗挂号、酒旅平台、共享办公、美容美发——你迟早会碰到。这类系统的难点不在 CRUD，而在并发控制、时间计算、状态管理和业务规则的复杂交织。不理解业务流程，你很容易写出"技术上能跑但现实中全是 bug"的东西——比如不处理时区的跨国预订、忘了缓冲时间导致背靠背排期、或者没有超卖策略让航空公司亏钱。

## 业务流程

### 预订生命周期

这是预订系统的核心状态机：

```html preview title="预订生命周期"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>预订生命周期</title>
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
      max-width: 1484px;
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
    svg { display: block; width: 100%; min-width: 1484px; }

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
    <h1>预订生命周期</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1484 428" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="27-booking-reservation-0-0-title 27-booking-reservation-0-0-desc">
        <title id="27-booking-reservation-0-0-title">预订生命周期</title>
        <desc id="27-booking-reservation-0-0-desc">预订生命周期：Architecture图，展示 搜索, 选择, 锁定 (Hold), 确认 (Confirm) 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="27-booking-reservation-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="27-booking-reservation-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="27-booking-reservation-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="27-booking-reservation-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="27-booking-reservation-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#27-booking-reservation-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 200,180 H 220 V 184 H 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 444,176 H 457 Q 464,176 464,183 V 183 Q 464,190 471,190 H 536" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#27-booking-reservation-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 688,171 H 700 Q 708,171 708,163 V 138 Q 708,130 716,130 H 780" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 932,119 H 945 Q 952,119 952,126 V 127 Q 952,134 959,134 H 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1176,123 H 1188 Q 1196,123 1196,115 V 88 Q 1196,80 1204,80 H 1276" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 688,193 H 716 Q 724,193 724,201 V 228 Q 724,236 732,236 H 780" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 932,141 H 960 Q 968,141 968,149 V 232 Q 968,240 976,240 H 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1176,232 H 1204 Q 1212,232 1212,240 V 272 Q 1212,280 1220,280 H 1276" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1176,145 H 1220 Q 1228,145 1228,153 V 160 Q 1228,168 1236,168 H 1276" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-booking-reservation-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 444,176 H 457 Q 464,176 464,183 V 183 Q 464,190 471,190 H 536"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: 搜索">
          <rect class="dd-mask" x="48" y="148" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="148" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="154" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="163" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="124" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">搜索</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 选择">
          <rect class="dd-mask" x="292" y="148" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="148" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="154" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="163" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="368" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">选择</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 锁定 (Hold)">
          <rect class="dd-mask" x="536" y="144" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="536" y="144" width="152" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="544" y="150" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="560" y="159" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="612" y="193" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">锁定 (Hold)</text>
          <text class="dd-wm-accent" x="680" y="214" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 确认 (Confirm), 过期释放">
          <rect class="dd-mask" x="780" y="92" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="780" y="92" width="152" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="788" y="98" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="802" y="107" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="856" y="141" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">确认 (Confirm)</text>
          <rect class="dd-mask" x="780" y="204" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="780" y="204" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="788" y="210" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="802" y="219" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="856" y="247" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">过期释放</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 提醒 (Remind), 取消 (Cancel)">
          <rect class="dd-mask" x="1024" y="92" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1024" y="92" width="152" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1032" y="98" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1046" y="107" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1100" y="141" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">提醒 (Remind)</text>
          <rect class="dd-mask" x="1024" y="204" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1024" y="204" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1032" y="210" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1046" y="219" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1100" y="247" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">取消 (Cancel)</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: 完成 (Complete), 候补 (Waitlist), 爽约 (No-show)">
          <rect class="dd-mask" x="1276" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1276" y="48" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1284" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1298" y="63" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1352" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">完成 (Complete)</text>
          <rect class="dd-mask" x="1276" y="248" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1276" y="248" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1284" y="254" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1298" y="263" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1352" y="291" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">候补 (Waitlist)</text>
          <rect class="dd-mask" x="1276" y="148" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1276" y="148" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1284" y="154" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1298" y="163" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1352" y="191" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">爽约 (No-show)</text>
        </g>
        <line class="dd-rule" x1="40" y1="376" x2="1444" y2="376" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="392" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="404" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="412" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="404" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="412" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

1. **搜索**：用户输入日期、时间、人数、地点等条件，系统返回可用选项
2. **选择**：用户挑选合适的时段/资源
3. **锁定 (Hold)**：系统临时预留该资源（通常 10-30 分钟），防止其他人同时预订。这一步至关重要——没有锁定就会出现 double booking
4. **确认 (Confirm)**：用户完成支付或提交最终确认，预订正式生效
5. **提醒 (Remind)**：系统在预订前发送提醒（邮件、短信、Push），减少爽约率
6. **完成 (Complete)**：用户如约到达，服务完成
7. **取消 (Cancel)**：用户或系统取消预订，资源释放回可用池

### 可用性管理

可用性是预订系统的基础——用户能订什么、什么时候能订。

- **时段 (Time Slot)**：把一天切成固定时段（30 分钟、1 小时）。适合门诊、美发等场景
- **日历视图 (Calendar)**：按天/周/月展示可用性。每个格子显示剩余容量
- **库存 (Inventory)**：酒店有 100 间房、航班有 200 个座位——这就是库存。每次预订消耗一个单位
- **容量控制**：一个时段可以容纳多个预订（比如瑜伽课 20 人），也可以只能一个（比如 1v1 咨询）

### 超卖策略

航空公司和酒店故意卖出超过实际容量的票/房间，因为历史数据表明一定比例的人会取消或爽约。

- **航空超卖**：一架 180 座的飞机可能卖 190 张票。如果所有人都来了，就要花钱请人自愿改签（补偿 + 改下一班）
- **酒店超卖**：100 间房卖 105 个预订。如果全到了，把溢出客人安排到附近同等级酒店（walk 客人）
- **超卖率**：根据历史 no-show 率和取消率动态调整。通常 5-15%
- **风险**：超卖过头会损害品牌声誉，超卖不够会浪费库存。这是个数据驱动的平衡

### 取消政策

取消政策直接影响预订转化率和商家收入：

- **免费取消 (Free Cancellation)**：预订后 X 小时内或入住前 Y 天可免费取消。转化率最高，但商家风险也最大
- **灵活取消 (Flexible)**：可以取消但收取部分费用（比如首晚房费、20% 手续费）
- **严格取消 (Strict / Non-refundable)**：不可退款或只退很小一部分。价格通常更低，用折扣换确定性
- **阶梯式取消**：离预订日期越近，取消费越高（7 天前免费，3 天前 50%，当天 100%）

### 候补名单 (Waitlist)

当所有时段/库存已满时：

1. 用户加入候补名单，留下联系方式
2. 有人取消或新增库存时，系统按顺序通知候补用户
3. 候补用户在限定时间内确认（通常 30 分钟到几小时），否则名额给下一位
4. 候补优先级可以基于：先到先得、会员等级、出价高低

### 爽约处理与罚金

用户预订了但没出现（No-show）是预订系统的大敌：

- **罚金**：收取全部或部分费用。餐厅可能收取每人 50-200 元的 no-show 费
- **积分惩罚**：扣减会员积分或降级
- **限制未来预订**：多次爽约后限制预订权限或要求预付
- **宽限期 (Grace Period)**：迟到 15 分钟内不算爽约，超过自动取消

### 动态定价

价格根据供需实时变动：

- **需求驱动**：周末、节假日、旺季价格上涨；工作日、淡季打折
- **剩余库存**：剩余越少价格越高（机票越晚买越贵）
- **提前预订折扣 (Early Bird)**：提前 30/60/90 天预订享受折扣
- **最后时刻优惠 (Last Minute)**：临近日期的空余库存低价甩卖
- **算法定价**：基于历史数据、竞品价格、当前需求的机器学习模型

### 周期性预订

用户定期预订同一资源（每周二下午 3 点的会议室、每周四的私教课）：

- 生成规则：RRULE 格式（类似 iCalendar 标准），定义频率、间隔、结束条件
- 冲突检测：生成所有实例后检查每个实例是否与已有预订冲突
- 单次修改：允许修改或取消单次实例而不影响整个系列
- 批量操作：一次取消整个系列，或从某个日期起取消后续所有实例

### 多资源调度

有些预订需要同时锁定多个资源：

- **医疗场景**：一个手术需要同时预订手术室 + 麻醉师 + 主刀医生 + 护理团队
- **会议场景**：会议室 + 投影设备 + 茶歇服务
- **调度算法**：找到所有资源同时可用的时段交集
- **原子性**：要么全部资源都锁定成功，要么全部回滚。不能只订到房间没订到设备

### 团体预订

多人一起预订（旅行团、公司团建、婚宴）：

- **名额管理**：团体占用大块库存，需要特殊审批流程
- **部分确认**：先锁定一个预估人数，后续逐步确认实际参加人数
- **分账**：团体预订可以由组织者统一付款，也可以让每个成员分别付款
- **最低人数**：低于最低人数取消活动或加收费用

### 预订修改

已确认的预订需要改时间、改资源或改人数：

- 把修改当作"取消旧预订 + 创建新预订"的原子操作
- 检查新时段的可用性
- 计算差价（升级补差价、降级退差价）
- 保留原始预订 ID 以维护审计记录

## 常见术语

| 术语                    | 解释                                                   |
| ----------------------- | ------------------------------------------------------ |
| **Availability**        | 可用性——某资源在某时段是否可预订                       |
| **Time Slot**           | 时段——可预订的最小时间单位                             |
| **Hold / Tentative**    | 临时锁定——资源被预留但尚未正式确认                     |
| **Confirmed**           | 已确认——预订正式生效                                   |
| **No-show**             | 爽约——用户预订了但没有出现                             |
| **Overbooking**         | 超卖——故意售出超过实际容量的预订                       |
| **Waitlist**            | 候补名单——满员后排队等待空位                           |
| **Buffer Time**         | 缓冲时间——两个预订之间的间隔（清洁、准备）             |
| **Lead Time**           | 提前时间——最早可以提前多久预订                         |
| **Cut-off Time**        | 截止时间——最晚可以在多久前预订                         |
| **Cancellation Window** | 取消窗口——允许免费取消的时间范围                       |
| **Dynamic Pricing**     | 动态定价——根据供需变动的价格                           |
| **RRULE**               | 循环规则——iCalendar 标准中定义周期性事件的格式         |
| **Double Booking**      | 重复预订——同一资源在同一时段被预订两次（通常是 bug）   |
| **Walk (酒店)**         | 因超卖将客人转移到其他酒店                             |
| **Yield Management**    | 收益管理——通过调整价格和库存最大化总收入               |
| **Channel Manager**     | 渠道管理器——同步多个 OTA 平台库存的工具                |
| **OTA**                 | 在线旅行社 (Online Travel Agency)——如携程、Booking.com |

## 常见模式

### 模式一：基于时段的预订

把一天分成固定时段，用户选择一个时段。适合门诊、美发、餐厅、健身课。

**实现要点：** 定义营业时间和时段长度，计算每天的可用时段列表，用状态标记每个时段（空闲/已占/锁定）。

**取舍：** 简单直观，但灵活性低。不同服务时长不同时（剪发 30 分钟 vs 染发 2 小时），需要跨时段预订。

### 模式二：基于库存的预订

不按时段，按可用数量。某一天有 50 间房、200 张票——用户预订消耗一个单位。适合酒店、机票、活动门票。

**实现要点：** 每天/每班次维护一个库存计数器，用原子操作（数据库事务或乐观锁）扣减库存，防止超卖。

**取舍：** 不需要精确到分钟，但需要处理超卖策略和渠道同步。

### 模式三：基于资源的调度

每个具体资源（某间会议室、某位医生、某台设备）有自己的时间表。预订指定绑定到具体资源。

**实现要点：** 为每个资源维护独立日历，查询可用性时遍历所有符合条件的资源，多资源预订需要计算时段交集。

**取舍：** 最灵活但最复杂。资源之间的依赖关系和冲突检测是难点。

### 模式四：市场平台模式

平台聚合多个服务提供者（Airbnb、美团、携程），用户在平台上浏览和预订。

**实现要点：** Channel Manager 同步多平台库存、统一取消政策映射、评价体系、分账逻辑。

**取舍：** 库存同步是最大挑战——一间房在携程和 Booking.com 同时被订会造成 double booking。

## 踩坑提醒

- **时区陷阱**：用户在北京选了东京酒店的"3月5日"——是北京时间还是东京时间？所有时间必须存储为 UTC，展示时转换为用户本地时区或资源所在时区。明确标注时区。
- **缓冲时间遗漏**：两个 1 小时的预订背靠背排在 10:00-11:00 和 11:00-12:00。中间没留打扫/准备时间。每个预订后面必须加 Buffer Time（15 分钟清洁、30 分钟翻台等）。
- **锁定超时不释放**：用户选了时段进入支付页面，然后关掉浏览器。如果没有超时释放机制，这个时段就永远被占着。用定时任务（cron job）或 TTL 清理过期的 Hold。
- **并发竞争**：两个用户同时点击同一个时段的"预订"按钮。必须用数据库事务、乐观锁（version 字段）或分布式锁来保证只有一个人成功。
- **跨天预订**：酒店入住 3 月 5 日，退房 3 月 7 日——占用的是 5 号和 6 号两晚，7 号的房间是可用的。日期范围计算要用"左闭右开"区间 `[checkIn, checkOut)`。
- **夏令时问题**：美国/欧洲有夏令时切换。3 月某天凌晨 2 点跳到 3 点——如果你预订了 2:30 的时段，它不存在。用 IANA 时区库（如 `date-fns-tz`、`luxon`）处理。
- **周期性预订与假期冲突**：每周二的定期预订碰上节假日闭馆。需要维护假期日历，自动跳过或提前通知用户。
- **修改不是简单的 UPDATE**：改预订时间不能直接改数据库字段。要检查新时段可用性、重新计算价格、处理差价——把它当作取消+重建的原子操作。
- **多渠道库存不同步**：房间在自有网站和 OTA 同时可订，两边同时卖出最后一间。必须用 Channel Manager 实时同步，或者给不同渠道分配固定配额。

## 行业实战经验与非显而易见的最佳实践

### 1. 跨日期库存防超卖：按“入住晚（Room-Night）”拆行锁 vs PostgreSQL 区间排他约束

新手做酒店、民宿或租车预订时，喜欢只建一张订单表 `bookings(resource_id, start_date, end_date)`，下单前执行 `SELECT COUNT(*) ... WHERE start_date < :end AND end_date > :start`。在数据库默认的 `READ COMMITTED` 隔离级别下，两个并发请求分别预订 `6月1日–6月4日` 和 `6月3日–6月6日`（在 6月3日 发生交叉重叠），两个事务同时查出 `COUNT = 0`，随后双双写入成功——瞬间发生**交叉日期超卖**！
- **两种经过大规模生产验证的解法**：
  1. **按天/按晚拆分的库存格子表（酒旅行业标准）**：预先按 `(room_type_id, stay_date)` 为每一晚生成一行库存记录。用户预订 `6月1日入住、6月4日离店`（共 3 晚）时，严格按日期升序（防止交叉死锁）执行一条原子更新：`UPDATE room_night_inventory SET available = available - 1 WHERE room_type_id = $1 AND stay_date IN ('2026-06-01', '2026-06-02', '2026-06-03') AND available > 0`，并校验受影响行数是否严格等于 `3`；若不足 3 行则立即回滚。
  2. **PostgreSQL `EXCLUDE USING gist` 区间排他约束（特定会议室/医生/球场）**：如果必须绑定具体物理个体与任意起止时间戳，直接在数据库层对 `(resource_id, tstzrange(start_at, end_at, '[)'))` 建立 GiST 排他索引，由存储引擎从数学底层拒绝任何时间段重叠的写入。

```html preview title="跨日期库存防超卖：按“入住晚（Room-Night）”拆行锁 vs PostgreSQL 区间排他约束"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>跨日期库存防超卖：按“入住晚（Room-Night）”拆行锁 vs PostgreSQL 区间排他约束</title>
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
      max-width: 1216px;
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
    svg { display: block; width: 100%; min-width: 1216px; }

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
    <h1>跨日期库存防超卖：按“入住晚（Room-Night）”拆行锁 vs PostgreSQL 区间排他约束</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1216 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="27-booking-reservation-1-1-title 27-booking-reservation-1-1-desc">
        <title id="27-booking-reservation-1-1-title">跨日期库存防超卖：按“入住晚（Room-Night）”拆行锁 vs PostgreSQL 区间排他约束</title>
        <desc id="27-booking-reservation-1-1-desc">1. 跨日期库存防超卖：按“入住晚（Room-Night）”拆行锁 vs PostgreSQL 区间排他约束：Architecture图，展示 预订 6月1日入住 -&gt; 6月4日离店 (共 3 个间夜), 按日期升序锁定间夜行 2026-06-01, 2026-06-02, 2026-06-03, 是否全部 3 行均扣减成功 且 available &gt;= 0？, 生成 10 分钟待支付锁库单 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="27-booking-reservation-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="27-booking-reservation-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="27-booking-reservation-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="27-booking-reservation-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="27-booking-reservation-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#27-booking-reservation-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 272,150 H 292 V 154 H 364" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-booking-reservation-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 592,146 H 606 Q 612,146 612,152 V 152 Q 612,158 618,158 H 684" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#27-booking-reservation-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 864,139 H 876 Q 884,139 884,131 V 108 Q 884,100 892,100 H 964" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-booking-reservation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 864,161 H 892 Q 900,161 900,169 V 184 Q 900,192 908,192 H 956" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-booking-reservation-1-1-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 592,146 H 606 Q 612,146 612,152 V 152 Q 612,158 618,158 H 684"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: 预订 6月1日入住 -&gt; 6月4日离店">
          <rect class="dd-mask" x="48" y="120" width="224" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="120" width="224" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="160" y="145" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">预订 6月1日入住 -&gt; 6月4日离店</text>
          <text class="dd-txt-muted" x="160" y="163" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">(共 3 个间夜)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 按日期升序锁定间夜行">
          <rect class="dd-mask" x="364" y="120" width="228" height="60" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="120" width="228" height="60" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="146" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">按日期升序锁定间夜行</text>
          <text class="dd-txt-muted" x="478" y="164" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">2026-06-01, 2026-06-02, 2026-06-03</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 是否全部 3 行均扣减成功">
          <rect class="dd-mask" x="684" y="112" width="180" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="684" y="112" width="180" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="692" y="118" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="712" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="774" y="152" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">是否全部 3 行均扣减成功</text>
          <text class="dd-txt-muted" x="774" y="170" fill="#4f5d75" font-size="12" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">且 available &gt;= 0？</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 生成 10 分钟待支付锁库单, 回滚事务并提示所选日期已满房">
          <rect class="dd-mask" x="964" y="72" width="188" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="964" y="72" width="188" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1058" y="104" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">生成 10 分钟待支付锁库单</text>
          <rect class="dd-mask" x="956" y="164" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="956" y="164" width="204" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1058" y="196" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">回滚事务并提示所选日期已满房</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="1176" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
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

### 2. “售卖房型容量”与“分配物理房间号”解耦（防日历碎片化 / 俄罗斯方块排房）

如果一家酒店有 50 间豪华大床房，允许客人在预订时提前 3 个月选定具体房间号（例如 `304 房`），日历很快就会变成“瑞士奶酪”：`304 房`周一周二有人住，`305 房`周二周四有人住，`306 房`周四周五有人住——此时一个想连住 4 晚（周一至周五）的高价值客人来搜索，系统会提示**“全部满房”**，哪怕酒店每一晚都有空房间！
- **酒旅与航司的收益管理铁律**：预订阶段永远只售卖**同质化的房型容量池（Category Pool，如“豪华大床房”）**，绝不提早锁死具体物理房间号；直到入住前 24 小时，才由后台排房引擎运行**区间装箱算法（Tetris Bin-Packing）**，将零散订单紧凑拼接到同一间物理房，把连续空置天数腾出来卖给长住客。

### 3. 未来预约为什么绝对不能只存 UTC 时间戳？（Wall-Clock Local Time + IANA 时区）

几乎所有后端教科书都教导“数据库里的时间一律转成 UTC 存储”。**但在未来线下预约场景（看病、理发、航班、酒店入住）中，只存 UTC 时间是一个经典的线上事故源。**
- **真实故障场景**：用户在 1 月份预约了伦敦或纽约某诊所 `4月15日 上午 9:00` 的门诊。如果服务端在 1 月份按当时的冬令时偏移量把时间转成 UTC 存进数据库，到了 3 月份进入夏令时（或者某国政府临时宣布废除/调整夏令时切换日），当 4 月 15 日到来时，原本存的 UTC 时间换算回当地钟表时间就变成了 `上午 10:00`——导致全院患者集体迟到或早到 1 小时！
- **黄金准则**：对于未来的本地事件，数据库必须原样存储**当地挂钟时间（Wall-Clock Time，如 `2026-04-15T09:00:00`）+ IANA 时区标识符（如 `Europe/London`）**，并根据最新的时区规则库（`tzdata`）动态计算 UTC 触发时刻。

## 速查表

| 组件       | 关键考虑                                      |
| ---------- | --------------------------------------------- |
| 可用性引擎 | 时段 vs 库存 vs 日历，容量上限，营业时间规则  |
| 锁定机制   | Hold 超时时长，TTL 自动释放，并发控制         |
| 确认流程   | 支付集成，确认邮件/短信，日历同步（.ics）     |
| 取消政策   | 免费/灵活/严格，阶梯式费率，退款逻辑          |
| 提醒系统   | 多渠道（邮件、短信、Push），提前 24h/2h/30min |
| 爽约处理   | 宽限期，罚金规则，未来预订限制                |
| 超卖策略   | 超卖比例，补偿方案，风险控制                  |
| 候补名单   | 排队逻辑，限时确认，优先级规则                |
| 动态定价   | 供需模型，早鸟/尾单折扣，竞品对标             |
| 时区处理   | UTC 存储，本地化展示，夏令时兼容              |
| 周期预订   | RRULE 解析，冲突检测，单次修改 vs 批量操作    |
| 多资源调度 | 时段交集计算，原子锁定，回滚机制              |
| 渠道同步   | Channel Manager，配额分配，实时库存更新       |
| 预订修改   | 可用性检查，差价计算，审计日志                |
