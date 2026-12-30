# Instant Messaging & Real-time Chat

## What Is It?

Instant messaging (IM) is the ability for users to exchange text, images, videos, and files in real time through your application. It covers everything from a simple 1:1 conversation between two people to large group chats with hundreds of participants, complete with read receipts, typing indicators, presence status, and push notifications. At the protocol level, real-time chat relies on persistent connections -- typically WebSockets -- so that messages arrive instantly without the client constantly polling the server. From a business perspective, chat is one of the stickiest features you can build. Once users start communicating inside your product, they have a strong reason to keep coming back.

Whether you're building a standalone messaging app, adding customer support chat to an e-commerce site, or embedding team communication into a SaaS product, the underlying patterns are remarkably similar. The differences lie in scale, compliance requirements, and how much you invest in features like end-to-end encryption, message search, and moderation. The core challenge is always the same: deliver messages reliably, instantly, and in order -- across unreliable networks, multiple devices, and potentially millions of concurrent users.

## Why Should You Care?

Chat is everywhere. Slack, Discord, WhatsApp, Intercom, Zendesk -- users expect real-time messaging as a baseline feature in most digital products. If your product involves any form of collaboration, marketplace transactions, customer support, or community interaction, chat will come up in planning conversations sooner or later.

For developers, building a chat system touches almost every part of the stack: persistent connections, message storage and indexing, push notification infrastructure, media upload pipelines, presence tracking, encryption, and moderation. Understanding how these pieces fit together makes you effective in system design interviews and in production.

For product and business teams, chat directly impacts engagement metrics, support resolution time, and user retention. A poorly built chat system -- one with lost messages, delayed notifications, or no moderation tools -- can damage trust faster than almost any other feature. And the numbers back this up: apps with in-product messaging see 2-3x higher retention rates, and customer support chat typically resolves issues 40-60% faster than email.

The build vs buy decision is also significant. Managed chat SDKs (Stream, Sendbird, PubNub) can get you to production in days, but they charge per monthly active user and you give up control over your data. Building from scratch gives you full control but requires significant engineering investment in infrastructure you'll need to maintain forever. Most teams start with a managed solution and only consider building custom when they hit scale, cost, or customization limits.

## How It Works (The Business Flow)

### The Message Lifecycle

```html preview title="The Message Lifecycle"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The Message Lifecycle</title>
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
      max-width: 2420px;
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
    svg { display: block; width: 100%; min-width: 2420px; }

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
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>The Message Lifecycle</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 2420 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="23-instant-messaging-0-0-title 23-instant-messaging-0-0-desc">
        <title id="23-instant-messaging-0-0-title">The Message Lifecycle</title>
        <desc id="23-instant-messaging-0-0-desc">Architecture diagram for The Message Lifecycle illustrating relationships across Sender types, Typing indicator broadcast, Message sent, Server receives and 5 related components.</desc>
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
        <path class="dd-line-accent" d="M 200,148 H 220 V 152 H 292" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#23-instant-messaging-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 516,144 H 530 Q 536,144 536,150 V 150 Q 536,156 542,156 H 608" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-instant-messaging-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 760,140 H 772 Q 780,140 780,148 V 152 Q 780,160 788,160 H 852" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-instant-messaging-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1004,136 H 1018 Q 1024,136 1024,142 V 142 Q 1024,148 1030,148 H 1096" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-instant-messaging-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1256,148 H 1348" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-instant-messaging-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1552,148 H 1644" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-instant-messaging-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1832,148 H 1924" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-instant-messaging-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 2076,148 H 2168" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#23-instant-messaging-0-0-arrow)"/>
        <path data-motion-item data-step="1" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 200,148 H 220 V 152 H 292"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Sender types, Typing indicator broadcast">
          <rect class="dd-mask" x="48" y="116" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="116" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="124" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sender types</text>
          <rect class="dd-mask" x="292" y="116" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="292" y="116" width="224" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="300" y="122" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="316" y="131" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="404" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Typing indicator broadcast</text>
          <text class="dd-wm-accent" x="508" y="174" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Message sent">
          <rect class="dd-mask" x="608" y="116" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="608" y="116" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="616" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="630" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="684" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Message sent</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Server receives">
          <rect class="dd-mask" x="852" y="116" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="852" y="116" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="860" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="874" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="928" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Server receives</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Store in database">
          <rect class="dd-mask" x="1096" y="116" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="1096" y="116" width="160" height="64" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="1104" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="1118" y="131" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="1176" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Store in database</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: Deliver to recipient(s)">
          <rect class="dd-mask" x="1348" y="116" width="204" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1348" y="116" width="204" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1356" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1370" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1450" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Deliver to recipient(s)</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: Delivery confirmation">
          <rect class="dd-mask" x="1644" y="116" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1644" y="116" width="188" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1652" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1666" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1738" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Delivery confirmation</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: Recipient reads">
          <rect class="dd-mask" x="1924" y="116" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1924" y="116" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1932" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1946" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="2000" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Recipient reads</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: Read receipt sent back">
          <rect class="dd-mask" x="2168" y="116" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="2168" y="116" width="196" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="2176" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="2190" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="2266" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Read receipt sent back</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="2380" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="275" y="340" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### Step 1: Connection Establishment

When a user opens your app, the client establishes a persistent WebSocket connection to your messaging server. This connection stays open as long as the user is active. The server tracks which users are connected and on which devices. If the user has multiple devices (phone, laptop, tablet), each device maintains its own connection. The server uses this connection map for real-time delivery and presence tracking.

The connection is authenticated -- the client sends a token (usually a JWT) during the WebSocket handshake. The server validates this token before accepting the connection. Without authentication at the connection level, anyone could subscribe to other users' messages.

For environments where WebSockets are blocked (certain corporate firewalls, older proxies), fall back to Server-Sent Events (SSE) or long-polling. These are slower but universally supported.

### Step 2: Sending a Message

The sender composes a message and hits send. The client generates a temporary client-side ID (for optimistic UI updates) and transmits the message over the WebSocket. The server receives it, assigns a permanent server-side message ID and timestamp, stores it in the message database, and then fans out the message to all recipients. In a 1:1 chat, there is one recipient. In a group chat, the server iterates through the member list and delivers to each connected member.

Each message carries a delivery state that progresses through a clear pipeline: **pending** (client generated, not yet sent) to **sent** (server received and stored) to **delivered** (arrived on recipient's device) to **read** (recipient viewed). The sender's UI updates at each stage.

### Step 3: Delivery and Read Receipts

Once the recipient's device receives the message, it sends a delivery acknowledgment back to the server. The server updates the message status from "sent" to "delivered" and notifies the sender. When the recipient actually views the message (the chat window is open and the message is visible on screen), a read receipt is sent. The familiar pattern: one checkmark (sent), two checkmarks (delivered), blue checkmarks (read).

In group chats, read receipts get more complex. You need to track per-member read status. Most implementations track a "read up to" cursor per user per conversation rather than individual read receipts per message -- this dramatically reduces storage and network overhead.

### Step 4: Offline Handling and Push Notifications

If a recipient is offline (no active WebSocket connection), the server queues the message and fires a push notification through APNs (Apple) or FCM (Google). When the user comes back online, the client syncs all missed messages from the server. This sync uses a cursor or timestamp-based approach -- "give me everything after my last received message ID."

Push notification content should be carefully managed. Show enough to be useful (sender name, message preview) without exposing sensitive content on a lock screen. Many apps let users configure notification privacy -- showing "New message from Alice" instead of the actual message text.

### Step 5: Media Sharing

When a user sends an image, video, or file, the client uploads the media to object storage (S3, GCS, or a CDN). Once uploaded, the client sends a message containing the media URL and metadata (file type, dimensions, thumbnail URL, file size). The server stores and delivers this message like any text message. Recipients download the media from the CDN.

For images, generating thumbnails server-side before delivery avoids forcing clients to download full-resolution files in the chat list. For videos, generate a preview thumbnail and consider transcoding to web-friendly formats. Set file size limits (typically 25-100 MB for chat) and validate file types server-side to prevent abuse.

### Step 6: Presence and Typing Indicators

Presence (online/offline/away) is tracked via the WebSocket connection. When a connection drops, the server marks the user as offline after a brief grace period (typically 30-60 seconds, to handle brief network hiccups). Typing indicators are lightweight events sent over the WebSocket when a user starts and stops typing. These are ephemeral -- they are never stored in the database, only broadcast to the other participants in the conversation.

Typing indicators should include debouncing logic on the client: send a "started typing" event when the user begins, then a "stopped typing" event after 3-5 seconds of inactivity. Without debouncing, you flood the WebSocket with unnecessary events.

## Key Terms You'll Hear

| Term                             | What It Means                                                                                                                                                                                        |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **WebSocket**                    | A persistent, bidirectional connection between client and server. The backbone of real-time chat. Unlike HTTP, the server can push data to the client without the client asking                      |
| **Presence**                     | A user's online status -- online, offline, away, do not disturb. Derived from active connections and user-set preferences                                                                            |
| **Typing Indicator**             | An ephemeral signal broadcast to chat participants when someone is composing a message. Never persisted                                                                                              |
| **Read Receipt**                 | Confirmation that a recipient has seen a message. Triggered when the message becomes visible in the recipient's viewport                                                                             |
| **Delivery Receipt**             | Confirmation that a message reached the recipient's device, even if they haven't opened the chat yet                                                                                                 |
| **Fan-out**                      | The process of distributing a single message to multiple recipients in a group chat. Can be fan-out-on-write (push to all at send time) or fan-out-on-read (recipients pull when they open the chat) |
| **Message Queue**                | A buffer (e.g., Kafka, RabbitMQ, Redis Streams) that decouples message ingestion from delivery. Absorbs traffic spikes and ensures no messages are lost                                              |
| **Push Notification**            | An alert sent to a user's device when they're not actively using the app. Delivered via APNs (iOS) or FCM (Android/web)                                                                              |
| **End-to-End Encryption (E2EE)** | Encryption where only the sender and recipient can read the message. The server sees only ciphertext. Used by Signal, WhatsApp, and iMessage                                                         |
| **Idempotency Key**              | A unique identifier (usually the client-generated message ID) that prevents duplicate messages if the client retries a send due to network issues                                                    |
| **Thread / Reply**               | A message linked to a parent message, creating a sub-conversation within a chat. Reduces noise in busy group chats                                                                                   |
| **Conversation / Channel**       | The container for a set of messages and participants. Can be 1:1 (direct message) or group (multiple members)                                                                                        |
| **Message Retention Policy**     | Rules governing how long messages are stored. Important for compliance (HIPAA, GDPR) and storage cost management                                                                                     |
| **Webhook**                      | An HTTP callback triggered by chat events (new message, user joined). Used to integrate bots and external services                                                                                   |
| **SSE (Server-Sent Events)**     | A one-way persistent connection from server to client. Simpler than WebSockets but only supports server-to-client push                                                                               |
| **Long-Polling**                 | The client sends a request that the server holds open until new data is available. A fallback when WebSockets and SSE are unavailable                                                                |

## Common Patterns

### Pattern 1: Fan-out on Write for Small Groups, Fan-out on Read for Large Channels

In a 1:1 chat or small group (under 100 members), write the message to each recipient's inbox at send time. This makes reads fast -- each user just queries their own inbox. For large channels (thousands of members), this approach creates too many writes. Instead, store the message once in the channel and let recipients read from the channel when they open it.

Most production systems use a hybrid: fan-out-on-write for direct messages and small groups, fan-out-on-read for large public channels. Slack, Discord, and Teams all use variations of this pattern.

### Pattern 2: Optimistic UI with Server Reconciliation

Display the message in the sender's chat window immediately, before the server confirms. Assign it a temporary client ID and a "sending" state. When the server responds with the permanent ID and timestamp, reconcile the temporary entry. If the send fails, show a retry button. This pattern makes chat feel instant even on slow networks. Every major messaging app uses it.

### Pattern 3: End-to-End Encryption with the Signal Protocol

For sensitive communication, encrypt messages on the sender's device so only the intended recipient can decrypt them. The Signal Protocol (used by Signal, WhatsApp, and others) uses a double-ratchet algorithm that provides forward secrecy -- even if a key is compromised, past messages remain encrypted. The trade-off: the server cannot index or search message content, which limits features like server-side search, link previews, and content moderation. E2EE also complicates multi-device support because keys must be securely shared across a user's devices.

### Pattern 4: Bot and Automation Integration

Bots participate in conversations just like human users. They connect via WebSocket or receive events via webhooks. Common bot patterns include command-based bots (respond to /slash commands), event-driven bots (auto-respond to keywords or new member joins), and scheduled bots (send daily summaries or reminders). Bots should have clear visual indicators so users know they're not talking to a person. Many businesses use bots for onboarding flows, FAQ responses, ticket creation, order status lookups, and appointment scheduling.

### Pattern 5: Chat Moderation Pipeline

In any community or marketplace chat, you need moderation. Build a pipeline: incoming messages pass through automated filters (profanity, spam, link blocking, phone number detection), then flagged messages go to a moderation queue for human review. For real-time chat, automated filters must be fast (under 50ms) to avoid delaying message delivery. Store moderation decisions for audit trails. Give moderators tools to mute users, ban accounts, delete messages, and shadow-ban repeat offenders with a single click.

Consider a tiered approach: auto-block obvious violations (slurs, known spam patterns), auto-flag borderline content for human review, and let everything else through. This keeps the moderation queue manageable while still catching the worst content in real time.

### Pattern 6: Message Search with Full-Text Indexing

Users expect to search their chat history. Store messages in a search-optimized index (Elasticsearch, OpenSearch, or PostgreSQL full-text search). Index message text, sender, timestamp, and conversation ID. Support filters like "messages from Alice in the last 30 days" and "messages with attachments." For E2EE chats, search must happen client-side since the server can't read message content -- this means building a local index on the device, which is significantly more limited.

### Pattern 7: Conversation Pagination and Lazy Loading

Chat history can span years and millions of messages. Never load an entire conversation at once. Load the most recent N messages (typically 20-50) when the user opens a chat, then load older messages in pages as the user scrolls up. Use cursor-based pagination (not offset-based) for consistent performance regardless of conversation size.

### Pattern 8: Unread Count and Badge Management

Every chat app needs unread counts -- both per-conversation and a global total. Maintain a counter per user per conversation that increments on new messages and resets when the user reads the conversation. The global badge count (the red number on the app icon) is the sum of all per-conversation unread counts. Keep these counters in a fast store like Redis, not computed on the fly from the message database. Badge counts drive push notification badges on iOS and Android, so they need to stay in sync across your entire system.

## Common Pitfalls

1. **Not handling message ordering correctly.** Network delays mean messages can arrive out of order. Use server-assigned timestamps or sequence numbers for ordering, not client timestamps. Display messages in server-determined order, not arrival order.

2. **Duplicate messages on retry.** If a client retries a failed send, the server may process it twice. Use idempotency keys (client-generated message IDs) so the server can detect and discard duplicates.

3. **Presence storms at scale.** If 10,000 users are online and one goes offline, broadcasting that status change to everyone who can see it creates a thundering herd of updates. Batch presence updates, use probabilistic presence (update every 30 seconds instead of instantly), or limit presence visibility to active conversations only.

4. **Unbounded group sizes without fan-out strategy changes.** Fan-out-on-write for a group with 50,000 members means 50,000 write operations per message. This kills your database. Switch to fan-out-on-read or a pub/sub model for large groups.

5. **Ignoring push notification fatigue.** Sending a push for every single message in a group chat will get your app uninstalled. Batch notifications, respect mute settings, and implement smart notification rules (e.g., only notify for mentions or direct messages in muted groups).

6. **Storing media inline in the message database.** Never store binary media (images, videos, files) in your message store. Upload to object storage, store the URL in the message. Your message database should stay lean and fast.

7. **No message retention or deletion policy.** Messages accumulate forever if you let them. Define retention policies based on business and compliance needs. Give users the ability to delete their own messages. For regulated industries (healthcare, finance), you may need to retain messages for years but restrict access.

8. **Skipping rate limiting on message sends.** Without rate limits, a single abusive user or a buggy client can flood a chat with thousands of messages per second, overwhelming your server and ruining the experience for everyone else.

9. **Building E2EE without understanding the UX trade-offs.** End-to-end encryption breaks server-side search, link previews, content moderation, and message backup/restore. Decide early whether E2EE is a requirement, because retrofitting it changes your entire architecture.

10. **Neglecting multi-device sync.** Users expect their chat history to be consistent across phone, tablet, and desktop. Each device needs to sync from a central source of truth, handle conflicts (e.g., a message deleted on one device), and manage encryption keys across devices if using E2EE.

11. **Not designing for reconnection gracefully.** Mobile users constantly lose and regain connectivity. Your client needs robust reconnection logic: exponential backoff on reconnect attempts, a sync mechanism to catch up on missed messages, and UI that clearly indicates connection status without alarming the user.

12. **Unread counts drifting out of sync.** If your unread badge says 3 but the user sees no new messages, trust is broken. Unread counters must be updated atomically with message delivery and reset atomically when the user reads the conversation. Use Redis counters, not database queries, for this.

## Industry War Stories & Non-Obvious Best Practices

### 1. Per-Conversation Monotonic `seq_id` Gap Detection (Why Timestamps Can Never Order Chat)

Beginners order chat messages by `created_at` timestamp and rely on the WebSocket connection to push every message. In production, mobile clients switch between Wi-Fi and cellular constantly, server clocks drift across nodes (NTP skew), and messages sent 10ms apart arrive out of order.
- **How WeChat, Slack, and Discord Actually Do It**: Every conversation (or user inbox) maintains a strictly monotonic integer sequence counter (`seq_id = 1041, 1042, 1043...`).
- **Deterministic Gap Healing**: The client persists `last_ack_seq_id = 1041` in local SQLite/IndexedDB. If the next WebSocket frame carries `seq_id = 1044`, the client immediately detects the missing range `[1042, 1043]` and fires an HTTP pull `GET /conversations/{id}/messages?after_seq=1041&limit=50` before rendering—guaranteeing zero silently dropped messages even across flaky mobile tunnels.

```html preview title="Per-Conversation Monotonic seqid Gap Detection"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Per-Conversation Monotonic seqid Gap Detection</title>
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
    <h1>Per-Conversation Monotonic seqid Gap Detection</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 372" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="23-instant-messaging-1-1-title 23-instant-messaging-1-1-desc">
        <title id="23-instant-messaging-1-1-title">Per-Conversation Monotonic seqid Gap Detection</title>
        <desc id="23-instant-messaging-1-1-desc">Sequence diagram for 1. Per-Conversation Monotonic seqid Gap Detection (Why Tim illustrating relationships across Client (Local max_seq = 1041), WebSocket Gateway, Sync HTTP API.</desc>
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
        <line class="dd-line-soft" x1="254" y1="108" x2="254" y2="296" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="456" y1="108" x2="456" y2="296" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="658" y1="108" x2="658" y2="296" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: WebSocket Gateway to Client">
          <line class="dd-line-muted" x1="456" y1="152" x2="254" y2="152" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#23-instant-messaging-1-1-arrow)"/>
          <rect class="dd-mask" x="297" y="133" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="355" y="142" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PUSH MSG (SEQ_ID =…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Client to Sync HTTP API">
          <line class="dd-line-link" x1="254" y1="200" x2="658" y2="200" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#23-instant-messaging-1-1-arrow-link)"/>
          <rect class="dd-mask" x="293" y="181" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="355" y="190" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">GET /SYNC?AFTER_SEQ…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Sync HTTP API to Client">
          <line class="dd-line-accent" x1="658" y1="248" x2="254" y2="248" stroke="#bf4520" stroke-width="1.4" marker-end="url(#23-instant-messaging-1-1-arrow-accent)"/>
          <rect class="dd-mask" x="297" y="229" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="355" y="238" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">RETURN MSGS [1042,…</text>
        </g>
        <rect class="dd-mask" x="184" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="184" y="32" width="140" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="192" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="208" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
        <text class="dd-txt-ink" x="254" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client</text>
        <text class="dd-txt-muted" x="254" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Local max_seq = 1041</text>
        <rect class="dd-mask" x="380" y="32" width="152" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="380" y="32" width="152" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="388" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="404" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
        <text class="dd-txt-ink" x="456" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">WebSocket Gateway</text>
        <rect class="dd-mask" x="588" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="588" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="596" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="610" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
        <text class="dd-txt-ink" x="658" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Sync HTTP API</text>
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

### 2. The "Large Group Read-Receipt & Presence Amplification" Storm

In a 1-on-1 chat, sending a `"read"` receipt or `"online"` presence event notifies 1 peer. In a 10,000-member Discord server or enterprise Slack channel, if 3,000 people view a newly posted announcement at the same second and you broadcast each person's read receipt to all 10,000 members, a single message triggers $3,000 \times 10,000 = 30,000,000$ WebSocket frames—instantly melting your gateway cluster.
- **Battle-Tested Threshold Rules**:
  - **Read Receipts**: Above a strict group size threshold (typically 50–100 members), switch from pushing per-user read events to **lazy pull aggregation** (only track a single `unread_watermark_seq_id` per user, and compute the "Read by N people" list only when the sender explicitly opens the message info drawer).
  - **Presence Subscriptions**: Never push full guild/workspace presence on connect. Use **Viewport-Scoped Presence Subscriptions**—the client only subscribes to real-time status changes for the ~30 user avatars currently visible inside the scroll viewport.

### 3. Link-Preview Crawler SSRF & The "10,000-Client Stampede"

When a user pastes `https://example.com/article` into a 5,000-person channel, whose machine fetches the OpenGraph title and thumbnail?
- **Trap 1 (Client-Side Fetch)**: If every recipient's client fetches the URL to render the preview card, pasting a link in a large channel turns your users into a 5,000-node DDoS botnet against the target website (and leaks every recipient's IP address to an attacker-controlled server!).
- **Trap 2 (Naive Server-Side Fetch)**: If your backend fetches the URL directly from your production VPC without network isolation, an attacker will paste `http://169.254.169.254/latest/meta-data/iam/security-credentials/` or a domain that DNS-rebinds to `10.0.1.25:6379` (Server-Side Request Forgery / SSRF).
- **Production Standard**: Unfurl links asynchronously once on the backend inside an **egress-isolated, zero-privilege proxy VPC** with strict DNS-resolution IP blacklisting, response byte caps (e.g., max 2MB), and image re-hosting through your own media CDN.

## Quick Reference

| Decision                        | Recommendation                                                                                                                         |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| Protocol for real-time delivery | WebSockets for persistent connections; fall back to SSE or long-polling for restrictive networks                                       |
| Message storage                 | Partitioned by conversation ID. Use a time-series-friendly schema. PostgreSQL for small scale, Cassandra or ScyllaDB for massive scale |
| Push notifications              | FCM for Android/web, APNs for iOS. Use a unified service like Firebase or Amazon SNS                                                   |
| Media handling                  | Upload to S3/GCS/CDN, store URL in message. Generate thumbnails server-side. Enforce file size and type limits                         |
| Search                          | Elasticsearch or OpenSearch for server-side. SQLite FTS for client-side (E2EE chats)                                                   |
| Encryption                      | Signal Protocol for E2EE. TLS for transport encryption (non-negotiable baseline)                                                       |
| Presence tracking               | Redis or in-memory store with TTL-based expiry. Batch updates for large user bases                                                     |
| Moderation                      | Automated filters (fast, inline) plus human review queue for flagged content                                                           |
| Build vs buy                    | Use a managed SDK (Stream, Sendbird, PubNub) to ship fast; build custom only when you need full control over data and UX               |
| Bot integration                 | Webhook-based for simple bots, WebSocket-based for interactive real-time bots                                                          |
| Read receipts in groups         | Track per-user "read up to" cursor, not per-message receipts                                                                           |
| Message ordering                | Server-assigned sequence numbers per conversation, not client timestamps                                                               |

| Scale Consideration                     | Typical Threshold                                   |
| --------------------------------------- | --------------------------------------------------- |
| WebSocket connections per server        | 50,000 - 100,000 with proper tuning                 |
| Messages per second (single server)     | 10,000 - 50,000 depending on fan-out strategy       |
| Message storage per user per year       | 50 MB - 500 MB (text only), 5 - 50 GB (with media)  |
| Push notification delivery time         | Under 1 second for FCM/APNs in normal conditions    |
| Acceptable message delivery latency     | Under 300ms for a good user experience              |
| Typing indicator broadcast frequency    | Debounce to at most once every 2-3 seconds          |
| Group size threshold for fan-out switch | Around 100-500 members, depending on message volume |

| Build vs Buy Option                  | Best For                                                                              |
| ------------------------------------ | ------------------------------------------------------------------------------------- |
| **Stream Chat**                      | High-quality SDKs, strong React/React Native support, quick integration               |
| **Sendbird**                         | Enterprise features, compliance certifications, global infrastructure                 |
| **PubNub**                           | Real-time infrastructure beyond just chat (IoT, gaming, live events)                  |
| **Firebase Realtime DB / Firestore** | Prototypes and small-scale apps, tight integration with Google ecosystem              |
| **Custom (WebSocket + your stack)**  | Full control over data, UX, and costs at scale. Highest engineering investment        |
| **Matrix (open protocol)**           | Self-hosted, federated, open-source. Good for privacy-focused or government use cases |

| Feature                   | Implementation Complexity                                          |
| ------------------------- | ------------------------------------------------------------------ |
| 1:1 text messaging        | Low -- WebSocket + message store                                   |
| Group chat (small groups) | Medium -- fan-out, member management                               |
| Read receipts             | Medium -- per-user cursor tracking                                 |
| Typing indicators         | Low -- ephemeral WebSocket events                                  |
| Presence (online/offline) | Medium -- connection tracking + grace periods                      |
| Push notifications        | Medium -- APNs/FCM integration, notification preferences           |
| Media sharing             | Medium -- object storage, thumbnails, file validation              |
| Message search            | High -- full-text index, query optimization                        |
| End-to-end encryption     | Very High -- key management, multi-device, protocol implementation |
| Moderation pipeline       | High -- real-time filters, review queue, audit trails              |
| Bots and automation       | Medium -- webhook/WebSocket bot API, command parsing               |
