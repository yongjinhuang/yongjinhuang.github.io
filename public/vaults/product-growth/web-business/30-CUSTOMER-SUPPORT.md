# Customer Support & Ticketing

## What Is It?

A customer support system is how businesses handle incoming questions, problems, and requests from their users. At its core, you're turning an unstructured "I need help" into a tracked, prioritized, routable work item called a ticket. That ticket moves through a lifecycle — created, assigned, worked on, resolved, closed — while the system enforces response time commitments (SLAs), routes work to the right people, and measures how well the team is doing. Whether it's Zendesk, Freshdesk, Intercom, or a custom-built solution, the fundamentals are the same: capture the issue, get it to someone who can fix it, track it until it's done, and learn from the data.

## Why Should You Care?

Support systems touch nearly every product once it has real users. As a developer, you'll either build one, integrate with one, or build features that feed into one. A poorly designed ticketing system means lost customer issues, blown SLAs, frustrated agents, and churn. A well-designed one gives the business visibility into product pain points, reduces resolution time, and directly impacts retention. The patterns here — state machines, routing logic, SLA timers, escalation workflows — show up across many domains. Understanding them makes you better at designing any workflow-driven system.

## How It Works (The Business Flow)

### Ticket Creation Channels

Customers reach out through multiple channels, and all of them need to funnel into the same ticketing system:

- **Email**: Customer sends an email to support@company.com. The system parses the email, creates a ticket, and threads all replies under the same ticket ID.
- **Web form / Help center**: A structured form on the website with dropdowns for category, priority, and a description field. Gives the support team cleaner data upfront.
- **Live chat**: Real-time widget on the site. If the issue isn't resolved in-chat, it converts into a ticket for follow-up.
- **Phone / Voice**: Agent takes the call, creates a ticket manually or the phone system (IVR) creates one automatically. Call recordings attach to the ticket.
- **Social media**: Mentions on Twitter/X, Facebook, Instagram get pulled in via integrations. Public complaints often get escalated faster.
- **In-app**: A "Report a problem" button inside the product that auto-attaches context — user ID, browser info, current page, error logs.
- **API**: Other internal systems create tickets programmatically — a monitoring alert that fires when a service goes down, or an automated fraud detection flag.

The key principle is omnichannel: no matter how the customer reaches out, the agent sees one unified view of the conversation and history.

### Ticket Lifecycle and States

A ticket follows a clear state machine:

```html preview title="Ticket Lifecycle and States"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Ticket Lifecycle and States</title>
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
    <h1>Ticket Lifecycle and States</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1484 384" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="30-customer-support-0-0-title 30-customer-support-0-0-desc">
        <title id="30-customer-support-0-0-title">Ticket Lifecycle and States</title>
        <desc id="30-customer-support-0-0-desc">Architecture diagram for Ticket Lifecycle and States illustrating relationships across new, open, pending, on_hold and 4 related components.</desc>
        <defs>
          <pattern id="30-customer-support-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="30-customer-support-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="30-customer-support-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="30-customer-support-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="30-customer-support-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#30-customer-support-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 200,168 H 216 Q 220,168 220,172 V 173 Q 220,177 224,177 H 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-customer-support-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 444,162 H 458 Q 464,162 464,168 V 168 Q 464,174 470,174 H 536" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#30-customer-support-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 688,159 H 700 Q 708,159 708,151 V 124 Q 708,116 716,116 H 780" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-customer-support-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 932,120 H 944 Q 952,120 952,128 V 163 Q 952,171 960,171 H 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-customer-support-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1176,165 H 1188 Q 1196,165 1196,157 V 120 Q 1196,112 1204,112 H 1276" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-customer-support-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 688,181 H 716 Q 724,181 724,189 V 208 Q 724,216 732,216 H 780" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-customer-support-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1176,187 H 1204 Q 1212,187 1212,195 V 221 Q 1212,229 1220,229 H 1276" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-customer-support-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1276,207 H 1236 Q 1228,207 1228,199 V 68 Q 1228,60 1220,60 H 244 Q 236,60 236,68 V 147 Q 236,155 244,155 H 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#30-customer-support-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 444,162 H 458 Q 464,162 464,168 V 168 Q 464,174 470,174 H 536"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: new">
          <rect class="dd-mask" x="48" y="136" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="136" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="142" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="151" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="124" y="179" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">new</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: open">
          <rect class="dd-mask" x="292" y="128" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="128" width="152" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="134" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="143" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="368" y="177" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">open</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: pending">
          <rect class="dd-mask" x="536" y="128" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="536" y="128" width="152" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="544" y="134" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="560" y="143" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="612" y="177" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">pending</text>
          <text class="dd-wm-accent" x="680" y="198" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: on_hold, escalated">
          <rect class="dd-mask" x="780" y="84" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="780" y="84" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="788" y="90" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="802" y="99" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="856" y="127" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">on_hold</text>
          <rect class="dd-mask" x="780" y="184" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="780" y="184" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="788" y="190" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="802" y="199" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="856" y="227" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">escalated</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: solved">
          <rect class="dd-mask" x="1024" y="128" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1024" y="128" width="152" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1032" y="134" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1046" y="143" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1100" y="177" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">solved</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: closed, reopened">
          <rect class="dd-mask" x="1276" y="80" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1276" y="80" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1284" y="86" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1298" y="95" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1352" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">closed</text>
          <rect class="dd-mask" x="1276" y="180" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1276" y="180" width="152" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1284" y="186" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1298" y="195" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1352" y="229" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">reopened</text>
        </g>
        <line class="dd-rule" x1="40" y1="332" x2="1444" y2="332" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="348" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="360" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="360" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

- **New**: Just created, not yet seen by any agent.
- **Open**: An agent is actively working on it.
- **Pending**: Waiting on the customer to respond (e.g., "Can you send a screenshot?"). SLA clocks typically pause here.
- **On Hold**: Waiting on an internal team or third party (e.g., engineering needs to deploy a fix). SLA clocks may pause depending on policy.
- **Escalated**: Moved to a higher-tier agent or manager because the current agent can't resolve it.
- **Solved**: Agent believes the issue is resolved. Customer has a window (e.g., 48 hours) to reopen if not satisfied.
- **Closed**: Finalized. No further action. Typically auto-closed X days after solved if the customer doesn't respond.
- **Reopened**: Customer replied after the ticket was solved, restarting the workflow.

### SLA Management

Service Level Agreements define how fast the team must respond and resolve:

- **First Response Time (FRT)**: How quickly the customer gets a non-automated reply. Typical targets: 1 hour for urgent, 4 hours for high, 8 hours for normal, 24 hours for low.
- **Resolution Time**: How long until the issue is fully resolved. Targets vary by severity: 4 hours for critical production outages, days for feature requests.
- **Business Hours vs. Calendar Hours**: SLAs usually tick during business hours only (Mon-Fri 9-5). Critical/emergency SLAs may run 24/7.
- **SLA Breach**: When a target is missed. Triggers alerts, manager notifications, and shows up in reports. Repeated breaches signal staffing or process problems.
- **SLA Pausing**: The clock stops when the ticket is in a "waiting on customer" state. Otherwise teams get penalized for slow customer replies.

### Priority and Severity Levels

Priority determines the order of work. Severity describes the impact:

| Level         | Severity                                | Example                                  | Typical FRT |
| ------------- | --------------------------------------- | ---------------------------------------- | ----------- |
| P1 / Critical | System down, all users affected         | Payment processing is broken             | 15 min      |
| P2 / High     | Major feature broken, workaround exists | Export function fails for large datasets | 1 hour      |
| P3 / Medium   | Minor feature issue, non-blocking       | Formatting bug in reports                | 4 hours     |
| P4 / Low      | Cosmetic or nice-to-have request        | Typo in UI, feature suggestion           | 24 hours    |

Priority can be set by the customer, auto-assigned by rules (e.g., enterprise customers always get P2+), or adjusted by the agent after triage.

### Escalation Policies

When a ticket can't be resolved at the current level or is about to breach SLA:

- **Tier 1 → Tier 2 → Tier 3**: L1 handles common questions with scripts and knowledge base articles. L2 handles technical troubleshooting. L3 involves engineering or specialists.
- **Time-based escalation**: If a P1 ticket isn't acknowledged within 15 minutes, auto-escalate to the team lead. If still unresolved after 1 hour, escalate to the engineering on-call.
- **Manager escalation**: Customer explicitly asks for a manager, or the agent flags the issue as needing senior judgment.
- **VIP escalation**: High-value customers (enterprise accounts, high-spend users) get automatically routed to senior agents or dedicated account teams.

### Agent Assignment and Routing

How tickets land on the right agent's queue:

- **Round-robin**: Distribute evenly across available agents. Simple and fair but ignores skill match.
- **Skill-based routing**: Route billing tickets to billing specialists, technical tickets to engineering support. Tags, categories, or NLP classification drive the routing.
- **Load-balanced**: Assign to the agent with the fewest open tickets. Prevents one agent from being overwhelmed.
- **Geographical / Language-based**: Route to agents who speak the customer's language or are in the customer's time zone.
- **Queue-based**: Tickets sit in team queues (Billing, Technical, Account) and agents pull from their queue. Works well with specialized teams.
- **AI-assisted**: Machine learning classifies the ticket type and suggests or auto-assigns the best agent based on historical resolution data.

### Knowledge Base and FAQ

A self-service layer that deflects tickets before they're created:

- Searchable library of articles organized by category.
- Surfaced contextually — when a user types "reset password" in the help widget, the relevant article appears before they submit a ticket.
- Internal knowledge base for agents: troubleshooting runbooks, escalation procedures, common solutions.
- Must be actively maintained. Outdated articles cause more tickets than they prevent.

### Chatbot Integration

Automated first line of defense:

- **Rule-based bots**: Decision trees that handle known flows ("Want to reset your password? Click here."). Cheap to build, limited in scope.
- **AI/LLM-powered bots**: Understand natural language, search the knowledge base, and generate responses. Can handle a wider range of questions but need guardrails to avoid hallucination.
- **Handoff protocol**: When the bot can't resolve the issue, it transfers to a human agent with the full conversation context attached. A bad handoff (losing context, making the customer repeat themselves) is worse than no bot at all.
- **Deflection rate**: The percentage of conversations resolved by the bot without human intervention. A good target is 20-40% for general support.

### Customer Satisfaction (CSAT / NPS)

Measuring how well support is performing:

- **CSAT (Customer Satisfaction Score)**: "How satisfied were you with this interaction?" Usually a 1-5 scale sent after ticket resolution. Target: 4.0+ average or 85%+ positive.
- **NPS (Net Promoter Score)**: "How likely are you to recommend us?" 0-10 scale. Detractors (0-6), Passives (7-8), Promoters (9-10). Score = % Promoters - % Detractors.
- **CES (Customer Effort Score)**: "How easy was it to resolve your issue?" Lower effort correlates with higher retention.
- Survey timing matters. Send immediately after resolution for CSAT. Send periodically (quarterly) for NPS. Low response rates skew data — don't over-survey.

### Macros and Templates

Pre-written responses that agents insert with one click:

- Standardize common responses ("Your refund has been processed and will appear in 3-5 business days.").
- Include dynamic placeholders: `{{customer_name}}`, `{{ticket_id}}`, `{{order_number}}`.
- Speed up response time and ensure consistency. But over-reliance on templates makes responses feel robotic — agents should personalize.

### Reporting Dashboards

What the support team and leadership track:

- **Volume**: Tickets created per day/week/month, by channel and category. Spikes indicate product issues or incidents.
- **FRT and Resolution Time**: Averages and distributions, broken down by priority level.
- **SLA Compliance**: Percentage of tickets resolved within SLA targets.
- **CSAT Trends**: Satisfaction scores over time, by agent, by category.
- **Backlog**: Number of open tickets and how long they've been open. Growing backlog means the team is underwater.
- **Deflection Rate**: How many issues were resolved by self-service or bots before becoming tickets.
- **Top Contact Reasons**: What customers are asking about most. Feeds back into product improvements — if 30% of tickets are about the same confusing feature, fix the feature.

## Key Terms You'll Hear

| Term               | What It Means                                                                                |
| ------------------ | -------------------------------------------------------------------------------------------- |
| **Ticket**         | A tracked unit of work representing a customer issue, question, or request                   |
| **SLA**            | Service Level Agreement — contractual response and resolution time targets                   |
| **FRT**            | First Response Time — how fast the customer gets a human reply                               |
| **CSAT**           | Customer Satisfaction Score — post-interaction rating (1-5 scale)                            |
| **NPS**            | Net Promoter Score — overall loyalty metric (-100 to +100)                                   |
| **Escalation**     | Moving a ticket to a higher-tier agent, team, or manager                                     |
| **Triage**         | The initial assessment of a ticket's priority, category, and routing                         |
| **Macro**          | A pre-built response template agents can insert into replies                                 |
| **Deflection**     | Resolving an issue via self-service (knowledge base, bot) before a ticket is created         |
| **Omnichannel**    | Unified support across email, chat, phone, social, and in-app — one view for the agent       |
| **Queue**          | A pool of unassigned tickets organized by team, skill, or priority                           |
| **Backlog**        | The accumulation of open, unresolved tickets                                                 |
| **IVR**            | Interactive Voice Response — the automated phone menu ("Press 1 for billing")                |
| **MTTR**           | Mean Time to Resolution — average time from ticket creation to resolution                    |
| **Reopened Rate**  | Percentage of solved tickets that customers reopen. High rates indicate premature resolution |
| **Contact Reason** | The categorized "why" behind a ticket, used for reporting and product feedback               |

## Common Patterns

### Tiered Support Structure

Most companies use a 3-tier model. L1 agents handle 70-80% of volume using knowledge base articles and macros — password resets, order status, basic how-to questions. L2 agents handle technical troubleshooting, account issues, and anything requiring investigation. L3 involves engineering, product, or specialized teams for bugs, infrastructure issues, and edge cases. The goal is to resolve as much as possible at L1 to keep costs low and L2/L3 agents focused on hard problems.

### Tagging and Categorization

Every ticket gets tagged with a category (billing, technical, account), a subcategory (refund, bug report, login issue), and sometimes a product area. These tags drive routing, reporting, and trend analysis. Auto-tagging with NLP models is common — classify the ticket based on the subject and description before an agent even sees it.

### Internal Notes vs. Public Replies

Tickets have two communication threads: public replies (visible to the customer) and internal notes (visible only to agents). Agents use internal notes to document investigation steps, tag colleagues, and leave context for the next shift. Never mix up the two — an internal note accidentally sent as a public reply is a common and embarrassing mistake.

### Merge and Link

Duplicate tickets happen constantly — the same customer emails twice, or contacts via chat and email about the same issue. Agents merge duplicates into a single ticket. Related tickets (multiple customers reporting the same bug) get linked so that when the bug is fixed, all linked tickets can be resolved in batch.

### SLA by Customer Tier

Enterprise customers paying $100K/year get a 1-hour FRT. Free-tier users get 48 hours. SLA policies are attached to the customer's account tier, and the ticketing system automatically applies the correct SLA when a ticket is created. This is standard practice and directly tied to contract terms.

### Incident-Linked Support

When a production incident occurs, hundreds of tickets may come in about the same issue. A support-engineering bridge links the incident to a parent ticket. All incoming tickets about the same issue get auto-linked. When the incident is resolved, a bulk update closes all related tickets with a single communication.

## Gotchas

- **SLA clock misconfiguration**: If you don't pause the SLA timer when waiting on the customer, your metrics will be skewed and agents will be penalized unfairly. Get the pause/resume logic right from day one.
- **Lost context on channel switch**: Customer starts on chat, then follows up via email. If the system creates a separate ticket instead of threading it, the agent asks the customer to repeat everything. Omnichannel unification is hard but essential.
- **Bot-to-human handoff failure**: The bot collects five minutes of context, then drops it all when transferring to an agent. The customer has to start over. Always pass the full conversation transcript and any extracted data (order ID, issue type) to the agent.
- **Over-automating empathy**: Templates and bots save time, but a customer whose account was hacked doesn't want a canned response. Train agents and build systems to detect high-emotion situations and switch to personalized handling.
- **Ignoring reopened rate**: If 25% of "solved" tickets get reopened, agents are closing tickets prematurely to hit metrics. Reopened rate is a quality signal — track it and address the root cause.
- **No feedback loop to product**: Support teams sit on a goldmine of user pain data. If there's no process to surface top contact reasons to the product team, the same issues generate tickets indefinitely.
- **Timezone-unaware SLAs**: An SLA that says "respond within 4 business hours" means nothing if you don't define whose business hours. Store the customer's timezone and the support team's operating hours explicitly.
- **Agent burnout from queue pressure**: Optimizing purely for speed (tickets per hour, handle time) burns out agents and degrades quality. Balance efficiency metrics with quality metrics like CSAT and reopened rate.
- **Stale knowledge base**: Articles written two years ago for a feature that's been redesigned three times. Customers follow outdated instructions, get confused, and submit tickets. Schedule regular content audits.
- **Missing audit trail**: Who changed the ticket priority? When was it reassigned? Without a full activity log on every ticket, disputes and post-mortems become guesswork.

## Industry War Stories & Non-Obvious Best Practices

### 1. Resilient Email-to-Ticket Threading (VERP Addressing, RFC 5322 Headers, & Auto-Forking Closed Tickets)

**The War Story:** A B2B SaaS company built an email-to-ticket ingestion pipeline that matched incoming emails to existing tickets by parsing `[Ticket #10492]` from the email `Subject` line. In production, chaos ensued:
1. Corporate email gateways and non-English mail clients stripped or localized `Re:` prefixes and truncated long subjects, causing every reply to spawn a brand-new orphan ticket.
2. When an enterprise customer forwarded a ticket thread to their internal legal team (`CC: legal@client.com`) and legal replied after changing the subject line to `"Contract clause review"`, the system opened a separate ticket with zero context.
3. Conversely, lazy customers searched their inbox for `"support@company.com"`, found a resolved ticket email from 8 months ago about a password reset, hit "Reply", and asked about an urgent billing outage—silently reopening an 8-month-old closed ticket assigned to an agent who had left the company, corrupting historical MTTR metrics.

**Non-Obvious Best Practices:**
- **4-Signal Waterfall Threading Resolution:** Never rely on subject-line regex alone. Resolve incoming emails to tickets using a strict waterfall of cryptographic and RFC 5322 signals:
  1. **VERP / Plus-Addressing (`Reply-To: support+t_8f92a1c4@company.com`):** Encode an HMAC-signed ticket token directly in the outbound `Reply-To` envelope address. Even if the subject and headers are mangled, the recipient address uniquely identifies the ticket.
  2. **RFC 5322 `In-Reply-To` and `References` Headers:** Store every outbound and inbound `Message-ID` (`<msg_99182@support.company.com>`) in a `ticket_email_messages` lookup table. Match incoming `In-Reply-To` or any ID in the `References` header chain against known message IDs.
  3. **Hidden HTML/Text Token Marker:** Embed a zero-width or footer reference token (`Ref:MSG_8f92a1c4`) in the email body quote.
  4. **Subject Regex + Sender Heuristic (Last Resort):** Only fall back to `[Ticket #12345]` if the sender email or domain matches the ticket's requester/CC list.
- **Auto-Forking Replies to Long-Closed Tickets:** Distinguish between `Solved` (soft-closed; customer can reply within 7–14 days to transition back to `Reopened`) and `Closed` (hard-archived terminal state). If an email threads to a `Closed` ticket, **never mutate or reopen the historical ticket**. Automatically create a **new follow-up ticket** (`parent_ticket_id = #10492`), copy the customer's metadata, link the old transcript for agent reference, and route it to an active triage queue with a fresh SLA clock.
- **Auto-Responder Loop Prevention:** Drop or quarantine emails bearing `Auto-Submitted: auto-replied`, `X-Autoreply`, or empty `Return-Path: <>` headers, and enforce a per-sender rate limiter (e.g., max 5 emails per 10 minutes) so two vacation auto-responders emailing each other cannot generate 50,000 tickets overnight.

### 2. Multi-Timezone, Business-Hours & Holiday-Aware SLA Clocks

**The War Story:** A support engineering team implemented SLA tracking by storing `sla_due_at = created_at + interval '4 hours'` in PostgreSQL. On Friday at 4:50 PM (with support operating 9:00 AM–5:00 PM Mon–Fri), a P2 ticket arrived. At 8:50 PM Friday night, PagerDuty paged the VP of Support for an SLA breach. When the team tried to fix this by adding a cron job that shifted `sla_due_at` over weekends, they discovered a worse bug: whenever an agent moved a ticket to `Pending` (waiting on customer) for 3 days and the customer finally replied, computing how much SLA time remained across pause/resume cycles, regional public holidays, and priority upgrades (`P3` $\rightarrow$ `P1` mid-flight) was completely broken.

**Non-Obvious Best Practices:**
- **Accumulated Elapsed-Business-Seconds State Machine:** Do not model an SLA as a static timestamp. Model each SLA metric (First Response Time, Next Response Time, Resolution Time) as a **stateful stopwatch** tied to a specific `BusinessSchedule` (timezone + weekly operating intervals + holiday calendar):
  - Track `target_business_seconds` (e.g., $4\text{ hours} = 14,400\text{s}$), `accumulated_business_seconds`, `clock_state` (`RUNNING` | `PAUSED` | `COMPLETED`), and `last_resumed_at`.
  - **On Pause (`Open` $\rightarrow$ `Pending`):** Calculate the intersection of `[last_resumed_at, now()]` with the schedule's active business windows, add those seconds to `accumulated_business_seconds`, set `clock_state = PAUSED`, and clear `effective_due_at = NULL`.
  - **On Resume (`Pending` $\rightarrow$ `Open`):** Calculate `remaining_seconds = target_business_seconds - accumulated_business_seconds`, project forward across the schedule's upcoming business intervals (skipping nights, weekends, and holidays) to compute the new indexed `effective_due_at`, and set `clock_state = RUNNING`.
- **Priority Escalation Recalculation:** When a ticket is upgraded from `P3` ($24\text{h}$ target) to `P1` ($1\text{h}$ target), do not reset elapsed time to zero; deduct already-consumed `accumulated_business_seconds` from the new `P1` target so a ticket that already waited 2 hours immediately triggers high-priority breach routing.

### 3. Real-Time Agent Collision Detection & Optimistic Draft Locking

**The War Story:** During a payment outage, 40 high-priority tickets hit the billing queue. Because agents pulled from the shared "Unassigned" view, three agents opened Ticket `#8821` at the same time. Agent A spent 10 minutes investigating the Stripe logs, issued a manual $200 goodwill credit, and sent a detailed reply. Thirty seconds later, Agent B—who had the same ticket open in their browser tab—issued *another* $200 credit and sent a contradicting reply, while overwriting the ticket's status and tags back to `Pending` via a blind `PUT /tickets/8821` update.

**Non-Obvious Best Practices:**
- **Real-Time Presence & Typing Heartbeats (`WebSocket` / `SSE`):** Maintain an ephemeral Redis presence set per ticket (`ticket:8821:viewers`) with a 15-second TTL refreshed by client heartbeats. Broadcast presence states (`VIEWING` vs. `TYPING_PUBLIC_REPLY` vs. `EDITING_FIELDS`) to all connected agents viewing the ticket, displaying live avatar badges and a warning banner (`"Sarah is currently typing a public reply"`).
- **Optimistic Concurrency Control (`ETag` / `version` Check) on Ticket Mutations:** Every ticket row must carry a monotonically increasing `version` integer (or `last_message_id`). When an agent submits a reply or status change, require `expected_version` in the payload:
  ```sql
  UPDATE tickets
  SET status = $1, assignee_id = $2, version = version + 1
  WHERE id = $3 AND version = $4;
  ```
  If `rows_affected == 0`, reject the blind overwrite, push the newly arrived message into the agent's timeline in real time, preserve the agent's unsent draft in the composer, and require explicit confirmation before sending a second public reply to the customer.

## Quick Reference

```
Channels In:
  Email | Web form | Live chat | Phone/IVR | Social media | In-app | API

Ticket Lifecycle:
  new → open → pending → on_hold → solved → closed
                 ↓                    ↓
             escalated            reopened → open

Priority Levels:
  P1 Critical  → 15 min FRT, 4 hr resolution (system down)
  P2 High      → 1 hr FRT, 8 hr resolution (major feature broken)
  P3 Medium    → 4 hr FRT, 24 hr resolution (minor issue)
  P4 Low       → 24 hr FRT, 72 hr resolution (cosmetic/request)

Support Tiers:
  L1 → scripts, knowledge base, common issues (70-80% of volume)
  L2 → technical troubleshooting, investigation
  L3 → engineering, specialists, bugs

Routing Methods:
  Round-robin | Skill-based | Load-balanced | Language/Geo | AI-assisted

Key Metrics:
  FRT (First Response Time) | MTTR (Mean Time to Resolution)
  CSAT (satisfaction) | NPS (loyalty) | CES (effort)
  SLA compliance % | Deflection rate | Reopened rate | Backlog size

Satisfaction Targets:
  CSAT → 85%+ positive (4+ out of 5)
  NPS  → 30+ is good, 50+ is excellent
  Deflection → 20-40% via self-service/bots

Escalation Triggers:
  SLA breach approaching | Agent can't resolve | Customer requests manager
  VIP account | Repeated contacts for same issue

Key Data Per Ticket:
  ticket_id, customer_id, channel, category, subcategory, priority,
  status, assigned_agent, created_at, first_response_at, resolved_at,
  sla_policy, sla_breached, csat_score, tags, linked_tickets,
  internal_notes, public_replies, activity_log
```
