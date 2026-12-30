# 工作流与审批系统

## 这是什么？

工作流与审批系统就是把公司里"走流程"这件事搬到线上。请假要领导批、报销要财务审、合同要法务看、上线要技术负责人签字——这些原来靠口头传话、邮件转发、纸质签字的事情，现在用系统来管理：谁发起、谁审批、按什么顺序审、超时怎么办、批完之后触发什么动作。作为开发者，你会在 OA 系统、ERP、CRM、项目管理工具、甚至电商后台里遇到审批需求。本质上，只要业务流程中有"人做决策"的环节，就需要审批系统。

## 为什么要懂？

审批系统看起来简单——不就是"提交→审批→通过/驳回"吗？但实际上，它是最容易被低估复杂度的系统之一。你以为是两三个状态，结果上线后发现：审批人请假了谁来代审？多个部门需要同时审批怎么办？流程变更后正在进行中的单据用旧流程还是新流程？审批超时了自动通过还是自动驳回？这些问题处理不好，轻则流程卡死没人管，重则合同未经审批就执行、费用未经核实就打款——造成真实的业务损失和合规风险。

## 业务流程

### 申请发起

1. **发起人**选择流程模板（请假、报销、采购、合同审批等）
2. 填写表单信息：金额、事由、附件、关联单据等
3. 系统根据表单内容和发起人信息**自动匹配审批链**（如金额 > 5万走总监审批，否则走经理审批）
4. 提交后生成唯一的**工单编号**，状态变为"审批中"

### 状态机

审批单据的核心状态流转：

```html preview title="状态机"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>状态机</title>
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
      max-width: 1036px;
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
    svg { display: block; width: 100%; min-width: 1036px; }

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
    <h1>状态机</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1036 476" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="31-workflow-approval-0-0-title 31-workflow-approval-0-0-desc">
        <title id="31-workflow-approval-0-0-title">状态机</title>
        <desc id="31-workflow-approval-0-0-desc">状态机：Architecture图，展示 草稿 (Draft), 审批中 (Pending), 已通过 (Approved), 已驳回 (Rejected) 等关键节点 之间的关系与流转。</desc>
        <defs>
          <pattern id="31-workflow-approval-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="31-workflow-approval-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="31-workflow-approval-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="31-workflow-approval-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="31-workflow-approval-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#31-workflow-approval-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 200,204 H 213 Q 220,204 220,211 V 212 Q 220,219 227,219 H 292" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#31-workflow-approval-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 444,171 H 456 Q 464,171 464,163 V 104 Q 464,96 472,96 H 580" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-workflow-approval-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 444,192 H 472 Q 480,192 480,200 V 215 Q 480,223 488,223 H 580" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-workflow-approval-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 580,201 H 504 Q 496,201 496,193 V 52 Q 496,44 488,44 H 244 Q 236,44 236,52 V 177 Q 236,185 244,185 H 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-workflow-approval-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 444,212 H 474 a 6,6 0 0,1 12,0 H 504 Q 512,212 512,220 V 300 Q 512,308 520,308 H 576" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-workflow-approval-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 444,233 H 520 Q 528,233 528,241 V 352 Q 528,360 536,360 H 748 Q 756,360 756,352 V 216 Q 756,208 764,208 H 828" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#31-workflow-approval-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 200,204 H 213 Q 220,204 220,211 V 212 Q 220,219 227,219 H 292"/>
        <rect class="dd-mask" x="336" y="23" width="60" height="14" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="366" y="34" fill="#5a6580" font-size="12" font-weight="500" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">重新提交</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: 草稿 (Draft)">
          <rect class="dd-mask" x="48" y="172" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="172" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="178" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="187" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="124" y="215" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">草稿 (Draft)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: 审批中 (Pending)">
          <rect class="dd-mask" x="292" y="144" width="152" height="116" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="292" y="144" width="152" height="116" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="300" y="150" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="316" y="159" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="368" y="213" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">审批中 (Pending)</text>
          <text class="dd-wm-accent" x="436" y="254" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 已通过 (Approved), 已驳回 (Rejected), 已撤回 (Withdrawn)">
          <rect class="dd-mask" x="580" y="64" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="580" y="64" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="588" y="70" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="604" y="79" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="656" y="107" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">已通过 (Approved)</text>
          <rect class="dd-mask" x="580" y="164" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="580" y="164" width="152" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="588" y="170" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="602" y="179" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="656" y="213" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">已驳回 (Rejected)</text>
          <rect class="dd-mask" x="576" y="276" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="576" y="276" width="160" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="584" y="282" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="598" y="291" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="656" y="319" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">已撤回 (Withdrawn)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 已超时 (Expired)">
          <rect class="dd-mask" x="828" y="172" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="828" y="172" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="836" y="178" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="850" y="187" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="904" y="215" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', 'PingFang SC', 'Noto Sans SC', 'Noto Sans TC', 'Microsoft YaHei', sans-serif" text-anchor="middle">已超时 (Expired)</text>
        </g>
        <line class="dd-rule" x1="40" y1="424" x2="996" y2="424" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="440" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="452" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="460" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="452" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="460" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

每次状态变更都必须记录：操作人、时间戳、变更前状态、变更后状态、操作备注。状态机的转换规则必须严格定义——不能从"已通过"跳到"草稿"，不能从"已撤回"跳到"已通过"。

### 审批链

审批链定义了一个申请需要经过哪些节点、由谁审批、按什么顺序。

- **固定审批链**：流程模板中预设好审批人（如：直属经理 → 部门总监 → 财务）
- **动态审批链**：根据表单内容在运行时计算（如：金额 < 1万只需经理，1万-10万加总监，> 10万加 VP）
- **多级审批**：逐级上报，每级审批人不同

### 单据流转

单据在审批链中的流转过程：

1. 系统将单据推送到当前审批节点对应的审批人待办列表
2. 审批人查看单据详情、历史审批意见、关联附件
3. 审批人做出决策：通过、驳回（需填写原因）、转交他人
4. 通过后单据流转到下一个节点；驳回后回到发起人或上一节点
5. 所有节点都通过后，单据状态变为"已通过"，触发后续动作

### 基于角色的审批

审批人不一定是具体的某个人，而是某个**角色**：

- **按角色**：审批人 = 发起人所在部门的"部门经理"角色
- **按组织架构**：审批人 = 发起人的直属上级的直属上级
- **按职能**：特定节点固定由"法务专员"或"财务主管"角色审批
- **好处**：人员变动时只需调整角色绑定，不用修改每条流程定义

### 串行与并行审批

- **串行审批**：A 审完 → B 审 → C 审。必须按顺序，前一个没完成后一个看不到单据
- **并行审批（会签）**：A、B、C 同时审批。全部通过才算通过（AND 逻辑），任一驳回则整体驳回
- **并行审批（或签）**：A、B、C 同时审批。任一通过即算通过（OR 逻辑）
- **混合模式**：先并行会签（法务 + 财务同时审），再串行（CEO 最终签字）

### 条件分支

根据单据内容走不同的审批路径：

- **金额分支**：< 1万走快速通道（仅经理），> 1万走完整流程（经理 → 总监 → VP）
- **类型分支**：技术采购走 CTO 审批链，市场采购走 CMO 审批链
- **区域分支**：海外业务额外经过合规审批节点
- **实现方式**：条件表达式引擎（规则引擎），运行时求值决定下一个节点

### SLA 时效管理

每个审批节点设置最大处理时间（SLA）：

1. 单据到达审批人后开始计时（通常只算工作时间，排除周末和节假日）
2. **临期提醒**：SLA 还剩 25% 时发送催办通知
3. **超时升级**：超过 SLA 自动升级到审批人的上级，或自动转交给备选审批人
4. **自动处理**：根据业务规则，超时后自动通过或自动驳回
5. SLA 数据用于管理层分析审批效率瓶颈

### 代理审批与委托

审批人不在时的替代方案：

- **临时委托**：审批人出差/请假前，将审批权限委托给指定同事，设定委托时间范围
- **永久代理**：为关键角色配置固定的备选审批人
- **自动转交**：超时未处理时，系统自动转交给预设的代理人
- **委托记录**：所有委托操作必须记录在案，审计时可追溯"谁替谁审的"

### 审计日志

审批系统必须保留完整的操作轨迹：

- 每一步操作记录：操作人、操作时间、操作类型（提交/通过/驳回/转交/撤回）、IP 地址
- 表单数据变更记录：修改前的值、修改后的值、修改人
- 审批意见全文保留，不可编辑删除
- 日志不可篡改（追加写入，禁止更新和删除）
- 满足企业内部审计和外部合规检查要求

### 通知触发

审批流程中的关键事件自动触发通知：

| 事件         | 通知对象       | 通知渠道                |
| ------------ | -------------- | ----------------------- |
| 新单据待审批 | 审批人         | 站内信、邮件、企微/钉钉 |
| 审批通过     | 发起人         | 站内信、邮件            |
| 审批驳回     | 发起人         | 站内信、邮件、短信      |
| 即将超时     | 当前审批人     | 邮件、即时通讯          |
| 已超时升级   | 上级审批人     | 邮件、短信              |
| 流程全部完成 | 发起人、相关方 | 站内信、邮件            |

### 流程模板

流程模板是审批系统的核心配置单元：

- **表单模板**：定义需要填写哪些字段（文本、数字、日期、下拉、附件等）
- **审批链模板**：定义节点顺序、每个节点的审批人规则、串行/并行模式
- **条件规则**：定义分支条件和跳转逻辑
- **通知模板**：定义各事件的通知内容和渠道
- **权限配置**：谁可以发起这个流程、谁可以查看

### 流程版本管理

流程定义会随业务变化而调整，必须做好版本管理：

- 每次修改流程模板生成新版本（v1、v2、v3...）
- **已发起的单据继续使用发起时的流程版本**（不能半路换规则）
- 新发起的单据使用最新发布的版本
- 可以回滚到历史版本
- 版本变更记录：谁改的、改了什么、什么时候生效

## 常见术语

| 术语            | 含义                                                                            |
| --------------- | ------------------------------------------------------------------------------- |
| **工单/工作单** | 一个具体的审批请求实例，包含表单数据和审批状态                                  |
| **审批链**      | 一条审批请求需要经过的所有审批节点的有序集合                                    |
| **会签**        | 多个审批人同时审批，全部通过才算通过                                            |
| **或签**        | 多个审批人同时审批，任一通过即算通过                                            |
| **加签**        | 审批过程中临时增加一个审批人（当前审批人觉得需要额外的人看一下）                |
| **转签**        | 审批人将单据转交给其他人审批                                                    |
| **驳回**        | 审批人不同意，单据退回给发起人或上一节点                                        |
| **撤回**        | 发起人主动取消已提交的审批请求                                                  |
| **SLA**         | Service Level Agreement，服务时效承诺，这里指审批处理的最长允许时间             |
| **状态机**      | 定义单据所有可能状态及其合法转换路径的模型                                      |
| **流程引擎**    | 驱动审批流转的核心组件，负责路由、条件判断、超时处理等                          |
| **BPMN**        | Business Process Model and Notation，业务流程建模与标注，一种可视化流程定义标准 |
| **规则引擎**    | 负责执行条件分支判断的组件，根据输入数据输出路由决策                            |
| **代理审批**    | 某人代替原审批人进行审批操作                                                    |
| **催办**        | 系统或人工提醒审批人尽快处理待审单据                                            |

## 常见模式

### 模式一：基于 BPMN 的可视化流程设计

用 BPMN 标准定义审批流程，提供拖拽式流程设计器，业务人员（非开发者）可以自己配置和修改审批流程。

**适用场景：** 流程频繁变化、流程种类多（几十甚至上百种）的大中型企业。

**代表产品：** Camunda、Flowable、Activiti、钉钉审批。

**取舍：** 灵活性极高，但引擎本身的学习和维护成本也高。小团队慎用。

### 模式二：硬编码审批链

审批逻辑直接写在代码里：`if (amount > 50000) { approvers = [manager, director, vp] }`。

**适用场景：** 流程简单且稳定、只有几种审批类型的小型团队或早期产品。

**取舍：** 开发快，但每次调整流程都要改代码、测试、上线。流程变多后维护成本急剧上升。

### 模式三：配置驱动的审批链

审批规则存储在数据库或配置文件中，代码实现通用的流程引擎，流程定义通过管理后台配置。

**适用场景：** 中等复杂度，流程偶尔调整，不需要 BPMN 那么重的方案。

**取舍：** 平衡了灵活性和复杂度。大多数 SaaS 产品的审批模块采用这种模式。

### 模式四：事件驱动的异步审批

每个审批动作发布事件到消息队列，后续节点监听事件并触发处理。审批结果通过事件通知下游系统（如审批通过后自动触发打款、发货、开通权限等）。

**适用场景：** 审批系统需要与多个下游系统联动的场景。

**取舍：** 解耦性好，但调试和排查问题更复杂。需要完善的事件追踪和重试机制。

## 踩坑提醒

- **审批人离职没处理**：审批链里绑的是具体用户 ID，该用户离职后单据永远卡在这个节点。必须用角色而非具体人，或者有离职交接流程自动转移待办。
- **并行节点的驳回逻辑没想清楚**：A 和 B 并行审批，A 通过了 B 驳回了——算通过还是驳回？通过的那条怎么回滚？上线前必须和业务方确认清楚。
- **状态机转换没有守卫**：代码里直接 `status = 'approved'` 而不检查当前状态是否允许转换。应该用状态机库或者严格的校验逻辑，杜绝非法状态跳转。
- **流程变更影响在途单据**：修改了审批流程后，正在审批中的单据突然找不到下一个节点了。在途单据必须沿用发起时的流程版本。
- **SLA 只算自然时间不算工作时间**：周五下午 5 点提交，SLA 24 小时，周六早上就超时了。SLA 计时应该扣除非工作时间和节假日。
- **审计日志可以被修改**：审批记录存在普通业务表里，有权限的人可以改。审计日志必须追加写入、禁止更新删除，最好用独立的日志存储。
- **通知轰炸**：一个审批人同时有 50 条待审，每条都发邮件 + 短信 + 钉钉通知。必须做通知合并和频率控制——比如每 30 分钟汇总一次。
- **没有考虑撤回的时机**：发起人在审批人已经通过后才撤回，但下游系统已经执行了。撤回操作必须检查当前流程进度，已触发下游动作的不能简单撤回。
- **条件分支测试不充分**：金额判断写成 `amount > 10000`，忽略了刚好等于 10000 的情况。所有边界条件必须有对应的测试用例。

## 行业实战经验与非显而易见的最佳实践

### 1. 审批单据载荷哈希绑定（Cryptographic Payload-Hash Binding：防范审批中途“偷梁换柱”）

**实战教训：** 某企业的采购付款审批流包含三个串行节点：`部门经理` $\rightarrow$ `法务风控` $\rightarrow$ `财务 VP`。某员工发起一笔 4,500 元的供应商采购单，在前两级（部门经理与法务）都已经点击“通过”、单据正停留在财务 VP 待办列表时，发起人利用系统的“编辑单据”功能修改了表单——将金额从 4,500 元偷偷改成了 45,000 元，并替换了收款方银行卡号和合同附件。更致命的是，在另一起事故中，财务 VP 在上午 9:00 打开审批详情页（看到的是 4,500 元），发起人在 9:02 修改了金额，财务 VP 在 9:03 没刷新页面直接点击了“同意”。结果系统审计日志赫然记录着三级领导全部签名批准了这笔 45,000 元的打款！

**非显而易见的最佳实践：**
- **规范化载荷快照与 SHA-256 摘要签名绑定：** 审批动作绝不能仅仅外键关联一个可变的 `request_id`。单据每次提交或变更时，必须将其核心业务载荷（按字典序排列的明细行、总金额、币种、收款账号，以及所有合同附件文件的 SHA-256 哈希值）序列化为不可变的快照记录（`request_revisions`），并计算出唯一的 `payload_sha256` 摘要。
- **审批提交时的 CAS（Compare-and-Swap）一致性校验：** 审批人点击“通过”时，前端必须同时上送当前页面渲染的 `(request_id, revision_version, payload_sha256)`。后端强校验当前单据的最新摘要是否与审批人眼前看到的完全一致；若期间单据发生过任何改动，立即拦截并返回 `409 Conflict（单据内容已变更，请刷新后重新审阅）`。
- **实质性变更自动作废前置审批（Material-Change Reset）：** 单据一旦离开 `草稿（Draft）` 状态进入审批流，默认锁定核心字段禁止就地编辑。若业务允许修改，只要检测到**实质性字段**发生变动（如金额上调、收款方信息变更、合同附件哈希改变、成本中心调整），系统必须自动将所有已通过的前置节点状态置为 `因单据变更而作废（INVALIDATED_BY_AMENDMENT）`，强制退回第一级节点重新走完整审批链。

### 2. 组织架构调整与审批人离职/休假（OOO）动态重路由，避免在途单据死锁

**实战教训：** 某审批系统在发起人点击“提交”的瞬间，就根据当时的组织架构计算出整条审批链的具体人员 ID（`step1 = user_402`, `step2 = user_109`）并写死在 `workflow_tasks` 表里。两周后公司进行部门重组，`user_402` 离职并在飞书/Okta 中被禁用账号。结果全公司 180 多条正在流转中的报销单、合同审批和权限申请全部卡死在 `user_402` 节点上无法推进；更荒诞的是，另一位普通员工在发起报销单三天后被提拔为部门主管，当单据流转到“部门主管审批”节点时，系统竟然把单据派给了**发起人自己审批自己**！

**非显而易见的最佳实践：**
- **延迟绑定角色解析（Late-Binding Role Resolution）：** 在流程实例中保存声明式的角色寻址表达式（如 `REL:REQUESTER_MANAGER_LVL(1)`、`ROLE:COST_CENTER_OWNER(cost_center_id)`），**只在单据真正流转到达该节点激活的那一刻**，才实时查询组织架构树解析出具体的审批人 ID，切勿在发起时一次性静态展开整条链路。
- **接入 HRIS / IAM 人员变动事件驱动自愈：** 审批引擎必须订阅人事系统（HRIS）与身份中心（IdP）的生命周期事件（`员工离职禁用 USER_TERMINATED`、`部门汇报线调整 ORG_CHANGED`、`休假开启 OOO_ENABLED`）：
  - 当检测到在途活动节点的审批人离职或账号被冻结时，引擎自动触发**重路由策略（Re-routing）**：优先转交其预设代理人，无代理人则自动向上冒泡至其直属上级（`manager_of(terminated_user)`）或回退至流程管理员兜底池，并在审计日志中追加 `系统自动转交（原因：原审批人已离职）`。
- **利益冲突与“四眼原则”运行时动态守卫（Self-Approval & Four-Eyes Guard）：** 无论因为组织架构调整、超时向上升级还是休假委托，每当系统将节点派发给目标审批人 $U$ 时，必须实时校验不相容职责约束：
  $$U \neq \text{发起人 (Requester)} \quad \land \quad U \neq \text{实际受益人 (Beneficiary)} \quad \land \quad U \notin \text{需双人复核的前序已批人}$$
  一旦触发“自己审自己”（例如发起人的上级正好把休假审批权委托给了发起人自己），系统必须自动穿透跳过 $U$，继续向更上一级主管寻址。

### 3. 流程定义多版本隔离（在途长周期单据锁定 v1 快照，新发起单据走 v2）

**实战教训：** 一家跨国企业的《年度框架合同审批流》耗时长达 1–2 个月。某天法务部要求在原来的 3 步流程（`经理` $\rightarrow$ `法务` $\rightarrow$ `CFO`）中间插入一个新节点 `信息安全评审`，管理员直接在后台流程设计器里修改并覆盖保存了 `workflow_definitions` 表。结果线上正在流转的 300 多份合同单据瞬间崩溃：原本停留在老版本第 2 步（法务）的单据，状态指针突然指向了新插入的“信息安全评审”；部分已完成节点的历史外键断裂，状态机引擎在推演下一跳时大面积抛出 `InvalidTransitionException` 异常。

**非显而易见的最佳实践：**
- **流程定义不可变版本化（Immutable Versioned DAG）：** 将发布后的流程模板视为编译后的不可变镜像。任何对审批节点、分支条件或表单必填项的修改，在发布时严禁执行 `UPDATE` 覆盖原记录，必须生成全新的递增版本号 `(template_id, version = v2)`，完整保留 `v1` 的所有有向无环图（DAG）节点与连线配置。
- **在途实例强绑定发起时版本（Pinning In-Flight Instances）：** 单据创建时，在实例表上永久打上 `template_version = v1` 烙印（或将解析后的 DAG 定义 JSON 内联快照到实例中）。所有已发起的在途单据继续沿着 `v1` 的轨道平稳跑完终态；同时新提交的单据无缝启用 `v2`。
- **受控的在途实例热迁移协议（Controlled Instance Migration）：** 仅当遇到重大合规整改（监管要求所有未打款的在途单据也必须补走新合规节点）时，才通过专用的运维迁移工具执行显式版本升级：按节点映射表比对已签名的 `payload_sha256`，保留合法的历史审批记录，将状态指针安全重定位到新增的合规关卡，并写入不可篡改的 `流程版本迁移审计事件（v1 -> v2）`。

## 速查表

| 场景                | 推荐方案                                                |
| ------------------- | ------------------------------------------------------- |
| 简单审批（< 5 种）  | 配置驱动的审批链 + 数据库存储流程定义                   |
| 复杂审批（> 20 种） | BPMN 流程引擎（Camunda / Flowable）+ 可视化设计器       |
| 审批人匹配          | 基于角色 + 组织架构动态解析，避免绑定具体用户 ID        |
| 并行审批            | 明确定义会签（AND）还是或签（OR），以及驳回时的回滚策略 |
| 条件分支            | 规则引擎或表达式解析器，支持运行时动态求值              |
| 超时处理            | SLA 计时（仅工作时间）+ 临期提醒 + 超时自动升级/转交    |
| 代理审批            | 委托机制 + 时间范围限定 + 完整委托记录                  |
| 通知系统            | 多渠道（站内信 + 邮件 + IM）+ 通知合并 + 频率控制       |
| 审计合规            | 追加写入的不可变日志 + 独立存储 + 操作人/时间/IP 全记录 |
| 流程版本管理        | 版本号递增 + 在途单据绑定发起时版本 + 可回滚            |
| 下游联动            | 事件驱动架构 + 审批通过后发布事件 + 下游系统订阅消费    |
| 流程设计工具        | Camunda Modeler、钉钉审批设计器、自建拖拽式设计器       |
