# Design a Notification System

## 1. Requirements Clarification

### Functional Requirements

| Requirement             | Description                                                    |
| ----------------------- | -------------------------------------------------------------- |
| Multi-channel delivery  | Push notifications (iOS/Android), SMS, email, in-app           |
| Real-time notifications | Deliver within seconds of trigger event                        |
| Scheduled notifications | Support future-dated delivery                                  |
| User preferences        | Per-channel opt-in/opt-out, quiet hours, frequency caps        |
| Template system         | Reusable templates with variable substitution and localization |
| Notification grouping   | Batch related notifications into digests                       |
| Delivery tracking       | Track sent, delivered, opened, clicked states                  |
| Priority levels         | Different urgency tiers with corresponding SLAs                |

### Non-Functional Requirements

| Requirement        | Target                                |
| ------------------ | ------------------------------------- |
| Latency            | Soft real-time, < 5 seconds for P0/P1 |
| Delivery guarantee | At-least-once delivery                |
| Availability       | 99.99% uptime                         |
| Scalability        | Billions of notifications per day     |
| Fault tolerance    | No single point of failure            |
| Idempotency        | Prevent duplicate notifications       |
| Observability      | End-to-end tracking and metrics       |

### Scale Estimation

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

### Back-of-Envelope Calculations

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

## 2. Notification Types & Channels

### Channel Overview

#### Push Notifications (APNs / FCM)

Push notifications are delivered to mobile devices via Apple Push Notification Service (APNs) for iOS and Firebase Cloud Messaging (FCM) for Android.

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

Short text messages sent via telecom carriers. Used for OTPs, security alerts, and critical transactional messages.

```
Constraints:
  - 160 characters (GSM-7) or 70 characters (UCS-2/Unicode)
  - Concatenated messages: up to 1600 characters (10 segments)
  - Country-specific regulations (TCPA, GDPR)
  - Sender ID or short code registration required
```

#### Email (SendGrid / SES)

Rich-content notifications supporting HTML, attachments, and tracking pixels.

```
Components:
  - Subject line
  - HTML body (with plain-text fallback)
  - Headers (List-Unsubscribe, Reply-To)
  - Tracking pixel for open tracking
  - Click-tracking URL rewriting
```

#### In-App Notifications

Real-time notifications displayed within the application UI via WebSocket or SSE connections.

```
Delivery methods:
  - WebSocket (persistent bidirectional connection)
  - Server-Sent Events (unidirectional, simpler)
  - Long polling (fallback)

Stored in notification feed for later retrieval.
```

### Channel Comparison Table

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

*  Push is free from the provider side; infrastructure cost applies.
** Only when user is active in the app.
```

### Channel Selection Strategy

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

## 3. High-Level Architecture

### System Architecture Diagram

```html preview title="System Architecture Diagram"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>System Architecture Diagram</title>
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
    <h1>System Architecture Diagram</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1316 1768" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-notification-system-0-0-title 05-notification-system-0-0-desc">
        <title id="05-notification-system-0-0-title">System Architecture Diagram</title>
        <desc id="05-notification-system-0-0-desc">Architecture diagram for System Architecture Diagram illustrating relationships across Payment Service, Social Service, Messaging Service, Scheduled Jobs and 19 related components.</desc>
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

### Component Responsibilities

| Component                | Responsibility                                                                               |
| ------------------------ | -------------------------------------------------------------------------------------------- |
| Notification Service API | Receives notification requests, validates, deduplicates, renders templates, routes to queues |
| Priority Queue (Kafka)   | Decouples producers from consumers, enables backpressure, ordered delivery per partition     |
| Channel Workers          | Consume from queues, format payloads per channel, call third-party APIs                      |
| Template Engine          | Renders templates with variables, handles localization                                       |
| User Preference Store    | Stores opt-in/out, quiet hours, frequency caps (cached in Redis)                             |
| Delivery Tracker         | Records delivery attempts, successes, failures for each notification                         |
| WebSocket Server         | Maintains persistent connections for in-app real-time delivery                               |

---

## 4. Data Model

### Entity Relationship

```html preview title="Entity Relationship"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Entity Relationship</title>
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
    <h1>Entity Relationship</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 920" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-notification-system-1-1-title 05-notification-system-1-1-desc">
        <title id="05-notification-system-1-1-title">Entity Relationship</title>
        <desc id="05-notification-system-1-1-desc">Data Model diagram for Entity Relationship illustrating relationships across USERS, USER_PREFERENCES, DEVICE_TOKENS, NOTIFICATIONS and 2 related components.</desc>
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

### SQL Schema Definitions

```sql
-- Users table (core user data relevant to notifications)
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

-- Device tokens for push notifications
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

-- User notification preferences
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

-- Notification templates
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

-- Notifications table (main record)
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

-- Partition by month for manageability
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

-- Delivery log (tracks every delivery attempt)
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

## 5. Detailed Design

### 5.1 Notification Flow

#### Step-by-Step Flow

```
1. EVENT TRIGGER
   A service (e.g., messaging) generates a notification event.

2. API REQUEST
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

3. VALIDATION & DEDUPLICATION
   - Validate request schema
   - Check idempotency_key against recent notifications
   - If duplicate, return existing notification ID

4. USER PREFERENCE CHECK
   - Load user preferences from Redis cache (fallback to DB)
   - Filter out opted-out channels
   - Check quiet hours against user's timezone
   - Verify frequency cap not exceeded

5. TEMPLATE RENDERING
   - Load template for user's locale and each channel
   - Substitute variables into template
   - Validate rendered output (length limits, etc.)

6. PRIORITY ASSIGNMENT & ROUTING
   - Assign priority queue based on notification priority
   - Produce message to appropriate Kafka topic

7. QUEUE CONSUMPTION
   - Workers consume from priority-ordered queues
   - P0 consumed with highest concurrency

8. CHANNEL-SPECIFIC DELIVERY
   - Format payload for target provider
   - Call third-party API (APNs, FCM, Twilio, SendGrid)
   - Record delivery attempt in delivery_log

9. DELIVERY TRACKING
   - Update notification status (sent -> delivered -> opened -> clicked)
   - Process webhooks from providers for delivery receipts

10. ANALYTICS
    - Emit metrics to time-series DB
    - Update aggregated counters
```

#### Sequence Diagram

```html preview title="Sequence Diagram"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Sequence Diagram</title>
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
    <h1>Sequence Diagram</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 956" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-notification-system-2-2-title 05-notification-system-2-2-desc">
        <title id="05-notification-system-2-2-title">Sequence Diagram</title>
        <desc id="05-notification-system-2-2-desc">Sequence diagram for Sequence Diagram illustrating relationships across Trigger Service, Notification Service, Preference Store, Template Engine and 3 related components.</desc>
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

#### API Contract

```
POST /api/v1/notifications

Request:
{
  "user_id": "uuid",
  "user_ids": ["uuid"],              // for batch (mutually exclusive with user_id)
  "template": "template_name",
  "channels": ["push", "email"],     // optional, defaults to all enabled
  "priority": 1,                     // 0-3
  "category": "social",
  "variables": {                     // template variables
    "key": "value"
  },
  "payload": {                       // extra data
    "deep_link": "app://path",
    "image_url": "https://..."
  },
  "idempotency_key": "unique_key",
  "scheduled_at": "2026-03-01T10:00:00Z"  // optional, for scheduled delivery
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

### 5.2 Priority System

#### Priority Levels

```
┌──────────┬───────────────────────────┬──────────┬──────────────────┬───────────────┐
│ Priority │ Examples                  │ SLA      │ Queue            │ Retry Policy  │
├──────────┼───────────────────────────┼──────────┼──────────────────┼───────────────┤
│ P0       │ OTP, security alerts,     │ < 1s     │ notifications.p0 │ 3x, immediate │
│ Critical │ fraud warnings            │          │ (dedicated)      │ retry         │
├──────────┼───────────────────────────┼──────────┼──────────────────┼───────────────┤
│ P1       │ Direct messages, mentions │ < 5s     │ notifications.p1 │ 5x, exp.      │
│ High     │ order confirmations       │          │                  │ backoff       │
├──────────┼───────────────────────────┼──────────┼──────────────────┼───────────────┤
│ P2       │ Likes, comments, follows  │ < 30s    │ notifications.p2 │ 3x, exp.      │
│ Medium   │ friend requests           │          │                  │ backoff       │
├──────────┼───────────────────────────┼──────────┼──────────────────┼───────────────┤
│ P3       │ Marketing, digests,       │ < 5min   │ notifications.p3 │ 2x, delayed   │
│ Low      │ recommendations           │          │ (batch-friendly) │               │
└──────────┴───────────────────────────┴──────────┴──────────────────┴───────────────┘
```

#### Queue Architecture per Priority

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

#### Worker Allocation Strategy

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

### 5.3 Template System

#### Template Storage and Versioning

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

#### Variable Substitution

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

#### Template Examples by Channel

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

#### Localization Support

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

### 5.4 User Preferences

#### Per-Channel Opt-In/Opt-Out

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

#### Quiet Hours / Do Not Disturb

```
Quiet Hours Logic:

  User timezone: America/New_York (UTC-5)
  Quiet hours:   22:00 - 08:00

  Timeline:
  ─────────────────────────────────────────────────────
  00:00    08:00         22:00    24:00
    │ QUIET  │   ACTIVE    │ QUIET  │
  ─────────────────────────────────────────────────────

  Notification arrives at 23:30 UTC:
    → Convert to user time: 18:30 EST → ACTIVE → send immediately

  Notification arrives at 04:00 UTC:
    → Convert to user time: 23:00 EST → QUIET → defer to 08:00 EST

  Exception: P0 (critical) notifications BYPASS quiet hours.
```

#### Frequency Capping

```
Frequency cap examples:

  Global:     Max 20 notifications/day across all channels
  Push:       Max 10 push notifications/day
  Email:      Max 3 emails/day
  Marketing:  Max 1 marketing notification/week

  Implementation with Redis:

  Key:   freq:{user_id}:{channel}:{category}:{date}
  Value: count (integer)
  TTL:   24 hours (auto-cleanup)

  Before sending:
    INCR freq:user_123:push:social:2026-03-01
    If result > cap → reject
    Else → proceed with delivery
```

---

## 6. Reliability & Delivery Guarantees

### At-Least-Once Delivery

```
The system guarantees at-least-once delivery through:

1. Persistent message queues (Kafka with replication factor 3)
2. Consumer offset management (commit only after successful delivery)
3. Retry mechanism for transient failures
4. Dead letter queue for permanent failures

Flow:
  Producer ──► Kafka (acks=all) ──► Consumer ──► Provider
                                        │
                                   On success:
                                   commit offset
                                        │
                                   On failure:
                                   do NOT commit
                                   message re-delivered
```

### Deduplication (Idempotency Key)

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

### Retry with Exponential Backoff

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

### Dead Letter Queue

```html preview title="Dead Letter Queue"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Dead Letter Queue</title>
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
    <h1>Dead Letter Queue</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 748" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-notification-system-3-3-title 05-notification-system-3-3-desc">
        <title id="05-notification-system-3-3-title">Dead Letter Queue</title>
        <desc id="05-notification-system-3-3-desc">Architecture diagram for Dead Letter Queue illustrating relationships across Main Queue, Worker, Provider, All retries exhausted? and 2 related components.</desc>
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

### Delivery Tracking and Receipts

```
Notification Lifecycle States:

  pending ──► queued ──► sending ──► sent ──► delivered ──► opened ──► clicked
                                       │                       │
                                       └──► failed ◄──────────┘
                                       │                    (bounce)
                                       └──► cancelled

Webhook processing for delivery receipts:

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

  APNs: Use APNs feedback service to detect invalid tokens.
```

---

## 7. Rate Limiting & Throttling

### Per-User Rate Limiting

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

### Per-Channel Rate Limiting (Provider Limits)

```
Provider rate limits (must be respected):

┌────────────┬────────────────────────────────────────────┐
│ Provider   │ Rate Limits                                │
├────────────┼────────────────────────────────────────────┤
│ APNs       │ No strict limit, but throttles at high     │
│            │ volume. Recommended: < 100K/sec per topic  │
├────────────┼────────────────────────────────────────────┤
│ FCM        │ 1,000 msg/sec per project (can request     │
│            │ increase). Batch API: 500 messages/call    │
├────────────┼────────────────────────────────────────────┤
│ Twilio     │ 1 msg/sec per phone number (SMS)           │
│            │ 100 msg/sec per messaging service          │
├────────────┼────────────────────────────────────────────┤
│ SendGrid   │ Depends on plan. Typical: 10K-100K/sec     │
├────────────┼────────────────────────────────────────────┤
│ AWS SES    │ Default: 14 emails/sec (can request        │
│            │ increase to 1000+/sec)                     │
├────────────┼────────────────────────────────────────────┤
│ AWS SNS    │ SMS: varies by country (1-20 msg/sec)      │
│            │ Soft limit: 20 SMS/sec (US)                │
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

### Frequency Capping

```
Per-user daily/weekly caps:

  Global daily cap:       50 notifications/day
  Push daily cap:         20/day
  Email daily cap:        5/day
  Marketing weekly cap:   3/week
  Social daily cap:       30/day

  Implementation:

  Redis keys:
    freq:daily:{user_id}:{channel}    TTL: end of day (user TZ)
    freq:weekly:{user_id}:marketing   TTL: end of week
    freq:daily:{user_id}:global       TTL: end of day

  Before sending:
    1. INCR freq:daily:{user_id}:global
    2. If > 50 → drop (log reason)
    3. INCR freq:daily:{user_id}:{channel}
    4. If > channel_cap → drop
    5. INCR freq:{period}:{user_id}:{category}
    6. If > category_cap → drop
    7. Proceed with delivery

  When cap exceeded, options:
    a) Drop silently (log for analytics)
    b) Queue for digest delivery
    c) Downgrade to less intrusive channel
```

---

## 8. Scaling

### Kafka Partitioning Strategy

```
Partitioning by user_id ensures ordering per user:

  Topic: notifications.p1
  Partitions: 12
  Partition key: user_id

  Partition assignment:
    hash(user_id) % num_partitions → partition number

  This guarantees:
    ✓ All notifications for a user go to the same partition
    ✓ Ordered delivery per user
    ✓ Even distribution (assuming uniform user ID distribution)

  Scaling partitions:
    100M notifications/day = ~1,157/sec average, ~11,570/sec peak

    At 1,000 messages/sec per partition throughput:
      P0: 16 partitions → 16,000 msg/sec capacity
      P1: 12 partitions → 12,000 msg/sec capacity
      P2:  8 partitions →  8,000 msg/sec capacity
      P3:  4 partitions →  4,000 msg/sec capacity
      Total: 40 partitions → 40,000 msg/sec capacity

  Hot partition mitigation:
    - If a single user generates massive volume (e.g., celebrity mention),
      use compound key: user_id + notification_type
    - Or route high-volume users to dedicated overflow topics
```

### Worker Auto-Scaling

```
Auto-scaling based on queue depth and consumer lag:

  Metrics watched:
    - Consumer group lag (messages behind)
    - Average processing time per message
    - Error rate per worker

  Scaling rules:

  ┌─────────────┬──────────────────────┬──────────────────────────────┐
  │ Metric      │ Threshold            │ Action                       │
  ├─────────────┼──────────────────────┼──────────────────────────────┤
  │ Lag         │ > 10,000 (P0)        │ Scale up by 50%              │
  │             │ > 50,000 (P1)        │ Scale up by 50%              │
  │             │ > 200,000 (P2/P3)    │ Scale up by 25%              │
  ├─────────────┼──────────────────────┼──────────────────────────────┤
  │ Lag         │ < 100 for 10 min     │ Scale down by 25%            │
  ├─────────────┼──────────────────────┼──────────────────────────────┤
  │ Error rate  │ > 10% per worker     │ Circuit break that worker    │
  │             │ > 30% across fleet   │ Alert + pause consumption    │
  ├─────────────┼──────────────────────┼──────────────────────────────┤
  │ Latency     │ p99 > 2x SLA         │ Scale up by 25%              │
  └─────────────┴──────────────────────┴──────────────────────────────┘

  Kubernetes HPA configuration (conceptual):
    minReplicas: 4
    maxReplicas: 64
    metrics:
      - kafka consumer lag
      - CPU utilization (secondary)
    scaleUpPeriod: 30s
    scaleDownPeriod: 300s
    scaleDownStabilization: 600s
```

### Database Sharding

```
Sharding strategy for notifications table:

  Primary shard key: user_id
  Shard count: 16 shards (expandable)

  Shard assignment:
    shard_id = consistent_hash(user_id) % num_shards

  Benefits:
    ✓ User's notifications co-located (efficient queries)
    ✓ Even distribution
    ✓ Independent scaling per shard

  Schema per shard:
    notifications_shard_00
    notifications_shard_01
    ...
    notifications_shard_15

  Each shard is further partitioned by created_at (monthly):
    notifications_shard_00_2026_01
    notifications_shard_00_2026_02
    ...

  Query routing:
    SELECT * FROM notifications WHERE user_id = ?
    → Route to shard: consistent_hash(user_id) % 16
    → Within shard: query correct monthly partition

  Cross-shard queries (admin/analytics):
    → Fan out to all shards in parallel
    → Aggregate results
    → Alternatively, use read replicas with full data for analytics
```

```
Delivery log sharding:

  Shard key: notification_id (co-located with notification)
  Retention: 30 days in primary, archived to cold storage

  Cold storage (S3/GCS):
    Partitioned by: date/channel/status
    Format: Parquet (columnar, efficient for analytics)
    Retention: 1 year
```

### Caching User Preferences

```
Cache hierarchy:

  L1: In-process cache (worker-local)
      Size: 10K most recent users
      TTL: 60 seconds
      Eviction: LRU

  L2: Redis cluster
      Size: All 10M users (~10 GB)
      TTL: 1 hour
      Invalidation: Write-through on preference update

  L3: PostgreSQL (source of truth)
      Queried on L2 cache miss

  Cache key format:
    user_prefs:{user_id}

  Cache value (JSON):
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

  Invalidation flow:
    User updates preferences
    → Write to PostgreSQL
    → Delete Redis key (lazy reload)
    → Publish invalidation event to Kafka
    → All workers clear L1 cache for that user
```

---

## 9. Monitoring & Analytics

### Key Metrics

```
Delivery Metrics:
┌──────────────────────┬──────────────────────────────────────────────┐
│ Metric               │ Description                                  │
├──────────────────────┼──────────────────────────────────────────────┤
│ delivery_rate        │ % of notifications successfully delivered    │
│ open_rate            │ % of delivered notifications opened          │
│ click_rate           │ % of opened notifications with click-through│
│ bounce_rate          │ % of notifications that bounced (email/SMS) │
│ opt_out_rate         │ % of users who opted out after notification │
│ unsubscribe_rate     │ Unsubscribes per notification campaign      │
└──────────────────────┴──────────────────────────────────────────────┘

Latency Metrics:
┌──────────────────────┬──────────────────────────────────────────────┐
│ Metric               │ Target                                       │
├──────────────────────┼──────────────────────────────────────────────┤
│ e2e_latency_p50      │ < 500ms (P0), < 2s (P1)                    │
│ e2e_latency_p95      │ < 1s (P0), < 5s (P1)                       │
│ e2e_latency_p99      │ < 3s (P0), < 10s (P1)                      │
│ queue_wait_time_p95  │ < 100ms (P0), < 1s (P1)                    │
│ provider_latency_p95 │ < 500ms (push), < 2s (email), < 3s (SMS)   │
└──────────────────────┴──────────────────────────────────────────────┘

System Health Metrics:
┌──────────────────────┬──────────────────────────────────────────────┐
│ Metric               │ Alert Threshold                              │
├──────────────────────┼──────────────────────────────────────────────┤
│ queue_depth          │ > 100K (P0), > 500K (P1)                   │
│ consumer_lag         │ Growing for > 5 minutes                     │
│ error_rate           │ > 5% per channel                            │
│ dlq_growth           │ > 100 messages/hour                         │
│ provider_errors      │ > 1% per provider                           │
│ worker_cpu           │ > 80% sustained                             │
│ redis_memory         │ > 80% capacity                              │
└──────────────────────┴──────────────────────────────────────────────┘
```

### Error Tracking per Channel

```
Error categorization:

  Push:
    - InvalidToken (remove device token, stop retrying)
    - ExpiredToken (refresh token, retry)
    - PayloadTooLarge (log, do not retry)
    - ServiceUnavailable (retry with backoff)
    - TopicDisabled (log, alert)

  SMS:
    - InvalidNumber (mark user phone invalid)
    - CarrierBlocked (try alternate carrier)
    - RateLimited (backoff, retry)
    - InsufficientFunds (alert ops team)
    - Unreachable (retry with backoff)

  Email:
    - HardBounce (mark email invalid, stop sending)
    - SoftBounce (retry up to 3 times)
    - SpamComplaint (auto-unsubscribe user)
    - Throttled (backoff, retry)
    - InvalidAddress (mark invalid)

Error handling code:

  function classifyError(channel, errorCode):
    if isRetryable(channel, errorCode):
      return { action: 'RETRY', delay: calculateBackoff() }
    if isTokenInvalid(channel, errorCode):
      return { action: 'INVALIDATE_TOKEN' }
    if isPermanentFailure(channel, errorCode):
      return { action: 'DLQ', alert: errorCode.severity === 'HIGH' }
    return { action: 'LOG_AND_SKIP' }
```

### A/B Testing for Notification Content

```
A/B testing framework:

  Experiment definition:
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

  Assignment:
    variant = variants[hash(user_id + experiment_id) % total_weight]

  Tracking:
    For each notification, log:
      - experiment_id
      - variant_id
      - delivered (boolean)
      - opened (boolean)
      - clicked (boolean)
      - timestamp

  Analysis (daily job):
    - Calculate open_rate per variant
    - Run statistical significance test (chi-squared)
    - Auto-promote winner when significance > 95%
```

### Dashboard

```
Real-time dashboard panels:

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

## 10. Deployment Architecture

### Multi-Region Setup

```html preview title="Multi-Region Setup"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Multi-Region Setup</title>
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
    <h1>Multi-Region Setup</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1000 904" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-notification-system-4-4-title 05-notification-system-4-4-desc">
        <title id="05-notification-system-4-4-title">Multi-Region Setup</title>
        <desc id="05-notification-system-4-4-desc">Architecture diagram for Multi-Region Setup illustrating relationships across GLOBAL LOAD BALANCER (Route53 / CloudFlare), US-EAST Region, EU-WEST Region, AP-SOUTH Region and 5 related components.</desc>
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

### Failover Strategy

```
Failover scenarios and handling:

1. SINGLE WORKER FAILURE
   ─────────────────────
   Detection: Health check fails (Kubernetes liveness probe)
   Action:    Pod restarted automatically
   Impact:    Kafka rebalances partitions to remaining workers
   RTO:       < 30 seconds

2. PROVIDER OUTAGE (e.g., FCM down)
   ──────────────────────────────────
   Detection: Error rate > 50% for provider over 60 seconds
   Action:    Circuit breaker opens
              → Messages queued in retry topic
              → Alert sent to on-call
              → Fallback to alternate provider if available
   Impact:    Delayed delivery for affected channel
   RTO:       Automatic recovery when provider returns

3. KAFKA BROKER FAILURE
   ─────────────────────
   Detection: ISR (In-Sync Replicas) count drops
   Action:    Automatic leader election (replication factor 3)
   Impact:    Brief pause in consumption (< 10 seconds)
   RTO:       < 10 seconds

4. FULL REGION FAILURE
   ────────────────────
   Detection: Health checks from Global LB fail
   Action:    Route53 failover to secondary region
              → Secondary region Kafka has replicated data
              → Workers in secondary region take over
   Impact:    Some notifications may be duplicated (at-least-once)
   RTO:       < 60 seconds (DNS propagation)

5. DATABASE FAILURE
   ─────────────────
   Detection: Connection timeouts to primary
   Action:    Promote read replica to primary
              → Update connection strings
              → Workers use cached preferences during transition
   Impact:    Brief read-only period for preferences
   RTO:       < 120 seconds

Circuit breaker configuration:

  ┌─────────────────────────────────────────────────────────┐
  │                   CIRCUIT BREAKER                       │
  │                                                         │
  │  States: CLOSED ──► OPEN ──► HALF-OPEN ──► CLOSED      │
  │                                                         │
  │  CLOSED → OPEN:                                         │
  │    Trigger: > 50% failure rate in 60-second window      │
  │    OR: > 100 consecutive failures                       │
  │                                                         │
  │  OPEN → HALF-OPEN:                                      │
  │    After: 30 seconds cooldown                           │
  │    Action: Allow 5 probe requests through               │
  │                                                         │
  │  HALF-OPEN → CLOSED:                                    │
  │    Trigger: 4 of 5 probe requests succeed               │
  │                                                         │
  │  HALF-OPEN → OPEN:                                      │
  │    Trigger: 2 of 5 probe requests fail                  │
  └─────────────────────────────────────────────────────────┘
```

---

## 11. Common Interview Follow-ups

### How to handle notification storms (viral event)?

```
Problem: A viral post generates millions of notifications in seconds.
         Example: Celebrity post → 10M followers each get a notification.

Solutions:

1. DETECTION
   - Monitor queue depth growth rate
   - Alert when single event generates > 100K notifications
   - Identify "fan-out" events early

2. BACKPRESSURE
   - Kafka naturally provides backpressure
   - Workers consume at sustainable rate
   - Priority queues ensure P0/P1 not starved by P2/P3

3. PROGRESSIVE FAN-OUT
   Instead of producing 10M messages at once:

   Event: Celebrity posts
     → Produce 1 message to "fan-out" topic
     → Fan-out worker reads follower list in batches (1000 at a time)
     → Produces notifications in throttled batches
     → Total fan-out takes 5-10 minutes instead of flooding

   ┌────────┐    ┌──────────┐    ┌──────────────┐    ┌─────────┐
   │ Event  │───>│ Fan-out  │───>│  Batch 1     │───>│ Workers │
   │        │    │ Queue    │    │  (1K users)   │    │         │
   │        │    │          │───>│  Batch 2     │───>│         │
   │        │    │          │    │  (1K users)   │    │         │
   │        │    │          │───>│  ...         │───>│         │
   │        │    │          │    │  Batch 10K   │    │         │
   └────────┘    └──────────┘    └──────────────┘    └─────────┘

4. SMART DEGRADATION
   - If queue depth > threshold, auto-downgrade P3 to digest
   - Collapse multiple notifications for same event into one
   - "Alice and 4,999 others liked your post"

5. AUTO-SCALING
   - Kubernetes HPA scales workers based on queue depth
   - Pre-provisioned capacity for expected viral events
   - Spot/preemptible instances for burst capacity
```

### How to implement digest/batching?

```html preview title="How to implement digest/batching?"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>How to implement digest/batching?</title>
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
    <h1>How to implement digest/batching?</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 776" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="05-notification-system-5-5-title 05-notification-system-5-5-desc">
        <title id="05-notification-system-5-5-title">How to implement digest/batching?</title>
        <desc id="05-notification-system-5-5-desc">Architecture diagram for How to implement digest/batching? illustrating relationships across Notification arrives, Is user eligible for digest? (preference + category check), Send immediately, Add to digest buffer (Redis</desc>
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

### How to track notification effectiveness?

```
Tracking pipeline:

  1. DELIVERY TRACKING (server-side)
     - Record: queued → sent → delivered → failed
     - Source: Provider API response + webhooks

  2. OPEN TRACKING
     Email: 1x1 tracking pixel
       <img src="https://track.example.com/open?id=notif_123" />
     Push: App opens from notification tap
       → App reports: POST /api/v1/notifications/notif_123/opened
     In-app: Component visibility observer

  3. CLICK TRACKING
     Email: URL rewriting
       Original: https://example.com/product/456
       Tracked:  https://track.example.com/click?id=notif_123&url=...
     Push: Deep link handler reports clicks
     In-app: onClick handler

  4. CONVERSION TRACKING
     Tie notification to downstream action:
       notification_id → user opened app → completed purchase
       Attribution window: 24 hours after notification delivery

  5. AGGREGATION
     Daily batch job aggregates per:
       - Template
       - Channel
       - Category
       - User segment
       - Time of day

  Key metrics:
    CTR (Click-Through Rate) = clicks / delivered
    Conversion Rate = conversions / delivered
    Opt-out Rate = opt-outs within 24h / delivered
    Revenue per Notification = attributed revenue / delivered
```

### How to handle unsubscribes?

```
Unsubscribe flow:

  1. ONE-CLICK UNSUBSCRIBE (email, required by law)
     Email header: List-Unsubscribe: <https://example.com/unsub?token=xxx>
     Email header: List-Unsubscribe-Post: List-Unsubscribe=One-Click

     When clicked:
       → Validate token
       → Update user_preferences: channel=email, category=X, enabled=false
       → Invalidate Redis cache
       → Return confirmation page
       → Log unsubscribe event for analytics

  2. GRANULAR PREFERENCES PAGE
     https://example.com/notification-preferences?token=xxx

     Shows:
       ┌──────────────────────────────────────────┐
       │  Notification Preferences                │
       │                                          │
       │  Push Notifications                      │
       │  ├── Messages          [ON]  [OFF]       │
       │  ├── Social Activity   [ON]  [OFF]       │
       │  ├── Marketing         [ON]  [OFF]       │
       │  └── Product Updates   [ON]  [OFF]       │
       │                                          │
       │  Email                                   │
       │  ├── Messages          [ON]  [OFF]       │
       │  ├── Social Activity   [ON]  [OFF]       │
       │  ├── Weekly Digest     [ON]  [OFF]       │
       │  └── Marketing         [ON]  [OFF]       │
       │                                          │
       │  SMS                                     │
       │  ├── Security Alerts   [ON]  [always on] │
       │  └── Marketing         [ON]  [OFF]       │
       │                                          │
       │  [Unsubscribe from ALL]                  │
       └──────────────────────────────────────────┘

  3. COMPLIANCE
     - CAN-SPAM: Must honor unsubscribe within 10 business days
     - GDPR: Must provide easy opt-out mechanism
     - TCPA: Explicit consent required for SMS marketing
     - Implementation: Process unsubscribes synchronously (immediate effect)

  4. RE-ENGAGEMENT
     After unsubscribe, periodically offer to re-subscribe:
       - In-app prompt after 30 days
       - "You're missing out on..." (but never via the unsubscribed channel)
```

### How to implement rich notifications with images?

```
Rich notification support varies by channel:

1. iOS RICH PUSH (Notification Service Extension)
   Payload:
   {
     "aps": {
       "alert": { "title": "New photo", "body": "Alice shared a photo" },
       "mutable-content": 1
     },
     "media_url": "https://cdn.example.com/images/thumb_123.jpg",
     "media_type": "image"
   }

   The iOS Notification Service Extension downloads the image
   and attaches it to the notification before display.

   Requirements:
     - Image must be < 10 MB
     - Supported formats: JPEG, PNG, GIF
     - Must use HTTPS
     - Thumbnail recommended: 1038 x 1038 pixels max

2. ANDROID RICH PUSH (FCM BigPictureStyle)
   Payload:
   {
     "message": {
       "notification": {
         "title": "New photo",
         "body": "Alice shared a photo",
         "image": "https://cdn.example.com/images/thumb_123.jpg"
       }
     }
   }

   Requirements:
     - Image auto-downloaded by system
     - Recommended: 2:1 aspect ratio
     - Max size: 1 MB (200 KB recommended)

3. EMAIL RICH CONTENT
   - Inline images via CID or hosted URLs
   - Responsive HTML templates
   - Preheader text for preview
   - Dark mode compatible styles

4. IMAGE PIPELINE
   When a notification requires an image:
     1. Source image URL provided in notification payload
     2. Image processing service creates thumbnails:
        - Push iOS: 1038x1038
        - Push Android: 800x400
        - Email: 600px wide
     3. Upload to CDN with cache headers
     4. Include CDN URL in notification payload
     5. Set TTL on CDN (match notification relevance window)

   ┌──────────┐    ┌──────────┐    ┌─────┐    ┌──────────┐
   │ Source   │───>│ Image    │───>│ CDN │───>│ Device   │
   │ Image    │    │ Resizer  │    │     │    │ renders  │
   └──────────┘    └──────────┘    └─────┘    └──────────┘
```

---

## Summary Checklist for Interview

```
When designing a notification system, cover these areas:

  [x] Requirements & scale estimation
  [x] Multi-channel support (push, SMS, email, in-app)
  [x] Async architecture with message queues
  [x] Priority-based processing
  [x] Template system with localization
  [x] User preferences and quiet hours
  [x] At-least-once delivery with deduplication
  [x] Retry with exponential backoff + DLQ
  [x] Rate limiting (per-user + per-provider)
  [x] Frequency capping
  [x] Database design with partitioning/sharding
  [x] Caching strategy for preferences
  [x] Monitoring and analytics
  [x] Multi-region deployment
  [x] Failover and circuit breakers

Key trade-offs to discuss:
  - At-least-once vs exactly-once delivery
  - Latency vs cost (SMS is expensive but reliable)
  - Push vs pull for in-app notifications
  - Immediate vs batched/digest delivery
  - Single queue vs priority queues
  - Monolith notification service vs microservices per channel
```
