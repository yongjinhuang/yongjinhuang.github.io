# Networking Operations — DNS, Load Balancers, CDN, Service Mesh

> Cloud Operations Interview Prep — Deep Technical Reference

---

## 1. DNS Operations at Scale

### Architecture Overview

```
                          ┌─────────────────────────────────┐
                          │         Route 53 Hosted Zone      │
                          │  api.example.com                  │
                          │                                   │
                          │  ┌──────────┐  ┌──────────────┐  │
                          │  │ Weighted │  │ Latency-based│  │
                          │  │ Routing  │  │   Routing    │  │
                          │  └────┬─────┘  └──────┬───────┘  │
                          │       │               │          │
                          └───────┼───────────────┼──────────┘
                                  │               │
              ┌───────────────────┘               └──────────────────┐
              │                                                       │
     ┌────────▼────────┐                                   ┌─────────▼───────┐
     │  us-east-1      │                                   │  eu-west-1      │
     │  ALB (weight 80)│                                   │  ALB (weight 20)│
     └─────────────────┘                                   └─────────────────┘
```

### Route 53 Routing Policies Compared

| Policy       | Use Case                                   | Failover | Cost |
| ------------ | ------------------------------------------ | -------- | ---- |
| Simple       | Single resource, no health checks          | No       | Low  |
| Weighted     | A/B testing, gradual migration             | Optional | Low  |
| Latency      | Route to lowest-latency region             | Optional | Low  |
| Failover     | Active-passive HA setup                    | Yes      | Low  |
| Geolocation  | Compliance, localization                   | Optional | Low  |
| Geoproximity | Traffic shifting with bias                 | No       | Low  |
| Multivalue   | Return up to 8 healthy IPs                 | Yes      | Low  |
| IP-based     | Route by CIDR block (ISP/corporate splits) | No       | Low  |

### Weighted Routing — Canary Deployment

```bash
# Create weighted record sets for canary release
# v1 gets 90%, v2 gets 10%
aws route53 change-resource-record-sets \
  --hosted-zone-id Z123456789 \
  --change-batch '{
    "Changes": [
      {
        "Action": "UPSERT",
        "ResourceRecordSet": {
          "Name": "api.example.com",
          "Type": "A",
          "SetIdentifier": "v1-primary",
          "Weight": 90,
          "AliasTarget": {
            "HostedZoneId": "Z35SXDOTRQ7X7K",
            "DNSName": "v1-alb.us-east-1.elb.amazonaws.com",
            "EvaluateTargetHealth": true
          }
        }
      },
      {
        "Action": "UPSERT",
        "ResourceRecordSet": {
          "Name": "api.example.com",
          "Type": "A",
          "SetIdentifier": "v2-canary",
          "Weight": 10,
          "AliasTarget": {
            "HostedZoneId": "Z35SXDOTRQ7X7K",
            "DNSName": "v2-alb.us-east-1.elb.amazonaws.com",
            "EvaluateTargetHealth": true
          }
        }
      }
    ]
  }'
```

### DNS Failover — Active/Passive

```bash
# Create health check first
aws route53 create-health-check \
  --caller-reference "hc-primary-$(date +%s)" \
  --health-check-config '{
    "IPAddress": "203.0.113.10",
    "Port": 443,
    "Type": "HTTPS",
    "ResourcePath": "/health",
    "FullyQualifiedDomainName": "api.example.com",
    "RequestInterval": 10,
    "FailureThreshold": 3,
    "EnableSNI": true
  }'

# Associate with primary record (Failover = PRIMARY)
aws route53 change-resource-record-sets \
  --hosted-zone-id Z123456789 \
  --change-batch '{
    "Changes": [{
      "Action": "UPSERT",
      "ResourceRecordSet": {
        "Name": "api.example.com",
        "Type": "A",
        "SetIdentifier": "primary",
        "Failover": "PRIMARY",
        "HealthCheckId": "abc123",
        "AliasTarget": {
          "HostedZoneId": "Z35SXDOTRQ7X7K",
          "DNSName": "primary-alb.us-east-1.elb.amazonaws.com",
          "EvaluateTargetHealth": true
        }
      }
    }]
  }'
```

### TTL Strategy by Record Type

| Record Type     | Recommended TTL | Reasoning                                 |
| --------------- | --------------- | ----------------------------------------- |
| Root/Apex (A)   | 300s (5 min)    | CDN or ALB rarely changes                 |
| API endpoints   | 60s             | Allows faster failover                    |
| Health-checked  | 30–60s          | Minimize failover window                  |
| Internal SRV    | 10s             | Service discovery needs freshness         |
| MX records      | 3600s           | Mail infra is stable                      |
| NS records      | 172800s (2 day) | Never change; high cache efficiency       |
| During incident | 30s             | Pre-lower TTL 24h before planned failover |

### DNS-Based Service Discovery

```bash
# Register service in Route 53 Private Hosted Zone
# Services self-register on startup via AWS SDK

# SRV record for service discovery
aws route53 change-resource-record-sets \
  --hosted-zone-id ZPRIVATE123 \
  --change-batch '{
    "Changes": [{
      "Action": "UPSERT",
      "ResourceRecordSet": {
        "Name": "_http._tcp.payments.internal",
        "Type": "SRV",
        "TTL": 10,
        "ResourceRecords": [
          {"Value": "0 1 8080 payments-1.internal"},
          {"Value": "0 1 8080 payments-2.internal"}
        ]
      }
    }]
  }'

# Lookup from application
dig SRV _http._tcp.payments.internal @169.254.169.253
```

---

## 2. Load Balancer Operations

### ALB vs NLB vs GLB Decision Tree

```html preview title="ALB vs NLB vs GLB Decision Tree"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>ALB vs NLB vs GLB Decision Tree</title>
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
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>ALB vs NLB vs GLB Decision Tree</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 372" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="07-networking-ops-0-0-title 07-networking-ops-0-0-desc">
        <title id="07-networking-ops-0-0-title">ALB vs NLB vs GLB Decision Tree</title>
        <desc id="07-networking-ops-0-0-desc">Architecture diagram for ALB vs NLB vs GLB Decision Tree illustrating relationships across Traffic Type?, Application Load Balancer (ALB — L7) Path/Host routing, OIDC Auth, WAF integration, Network Load Balancer (NLB — L</desc>
        <defs>
          <pattern id="07-networking-ops-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="07-networking-ops-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="07-networking-ops-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="07-networking-ops-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="07-networking-ops-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#07-networking-ops-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 449,104 V 116 Q 449,124 441,124 H 220 Q 212,124 212,132 V 200" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#07-networking-ops-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 480,104 V 140 H 476 V 200" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#07-networking-ops-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 511,104 V 148 Q 511,156 519,156 H 736 Q 744,156 744,164 V 200" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#07-networking-ops-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 449,104 V 116 Q 449,124 441,124 H 220 Q 212,124 212,132 V 200"/>
        <rect class="dd-mask" x="288" y="105" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="330" y="114" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HTTP / HTTPS…</text>
        <rect class="dd-mask" x="484" y="164" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="534" y="173" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">TCP / UDP / TLS…</text>
        <rect class="dd-mask" x="578" y="137" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="628" y="146" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">L3/L4 INLINE IN…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Traffic Type?">
          <rect class="dd-mask" x="412" y="48" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="412" y="48" width="136" height="56" rx="20" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="80" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Traffic Type?</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Application Load Balancer (ALB — L7), Network Load Balancer (NLB — L4),">
          <rect class="dd-mask" x="100" y="200" width="224" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="100" y="200" width="224" height="88" rx="20" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="212" y="226" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Application Load Balancer</text>
          <text class="dd-txt-ink" x="212" y="241" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">(ALB — L7)</text>
          <text class="dd-txt-muted" x="212" y="259" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Path/Host routing, OIDC Auth, WAF</text>
          <text class="dd-txt-muted" x="212" y="272" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">integration</text>
          <rect class="dd-mask" x="364" y="200" width="224" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="364" y="200" width="224" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="476" y="226" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Network Load Balancer (NLB</text>
          <text class="dd-txt-ink" x="476" y="241" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">— L4)</text>
          <text class="dd-txt-muted" x="476" y="259" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Ultra-low latency, static Elastic</text>
          <text class="dd-txt-muted" x="476" y="272" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">IPs, millions of RPS</text>
          <rect class="dd-mask" x="628" y="200" width="232" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="628" y="200" width="232" height="88" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="744" y="226" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Gateway Load Balancer (GWLB</text>
          <text class="dd-txt-ink" x="744" y="241" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">— GENEVE)</text>
          <text class="dd-txt-muted" x="744" y="259" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">3rd-party virtual firewalls, IDS/IPS</text>
          <text class="dd-txt-muted" x="744" y="272" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">appliances</text>
        </g>
        <line class="dd-rule" x1="40" y1="320" x2="920" y2="320" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="336" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="348" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="356" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-security" x="160" y="348" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="180" y="356" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-backend" x="290" y="348" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="310" y="356" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="405" y="348" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="425" y="356" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### ALB vs NLB vs GWLB — Feature Comparison

| Feature            | ALB               | NLB            | GWLB              |
| ------------------ | ----------------- | -------------- | ----------------- |
| OSI Layer          | 7 (HTTP)          | 4 (TCP/UDP)    | 3/4               |
| Protocols          | HTTP, HTTPS, gRPC | TCP, UDP, TLS  | GENEVE (UDP 6081) |
| Latency            | ~1ms              | ~100µs         | Transparent       |
| Static IP          | No (DNS only)     | Yes (per AZ)   | No                |
| Preserve Client IP | Via X-Forwarded   | Native         | Native            |
| Health Check       | HTTP/HTTPS        | TCP/HTTP/HTTPS | HTTP              |
| WAF Support        | Yes               | No             | No                |
| Lambda targets     | Yes               | No             | No                |
| Cross-zone default | On (free)         | Off (charged)  | Off (charged)     |
| Idle timeout       | 60s (adjustable)  | 350s TCP       | N/A               |

### Health Check Configuration — Best Practices

```bash
# ALB target group health check
aws elbv2 modify-target-group \
  --target-group-arn arn:aws:elasticloadbalancing:us-east-1:123456:targetgroup/api/abc \
  --health-check-protocol HTTP \
  --health-check-path /health/live \
  --health-check-interval-seconds 15 \
  --health-check-timeout-seconds 5 \
  --healthy-threshold-count 2 \
  --unhealthy-threshold-count 3 \
  --matcher '{"HttpCode": "200-299"}'

# Inspect unhealthy targets
aws elbv2 describe-target-health \
  --target-group-arn arn:aws:elasticloadbalancing:us-east-1:123456:targetgroup/api/abc \
  --query 'TargetHealthDescriptions[?TargetHealth.State!=`healthy`]'
```

### Connection Draining (Deregistration Delay)

```bash
# Set deregistration delay — allow in-flight requests to complete
aws elbv2 modify-target-group-attributes \
  --target-group-arn arn:aws:elasticloadbalancing:us-east-1:123456:targetgroup/api/abc \
  --attributes '[
    {"Key": "deregistration_delay.timeout_seconds", "Value": "30"},
    {"Key": "slow_start.duration_seconds", "Value": "60"},
    {"Key": "load_balancing.algorithm.type", "Value": "least_outstanding_requests"}
  ]'

# Slow start: ramp new targets from 0% to full over 60s
# Prevents cold-start spike on newly registered targets
```

### Cross-Zone Load Balancing

```
DNS resolves equally (50% / 50%) to 1 LB node per AZ across 10 total targets:

Without cross-zone LB (NLB default):         With cross-zone LB (ALB default):

AZ-1 LB node (50% traffic -> 2 targets):     All LB nodes distribute across all 10 targets:
  ├── Target 1: 25.0%  (4x overloaded!)        AZ-1 (2 targets): 10% each (20% total)
  └── Target 2: 25.0%  (4x overloaded!)          ├── Target 1: 10%
                                                 └── Target 2: 10%
AZ-2 LB node (50% traffic -> 8 targets):       AZ-2 (8 targets): 10% each (80% total)
  ├── Target 3:  6.25%                           ├── Target 3: 10%
  ├── Target 4:  6.25%                           ├── Target 4: 10%
  └── Targets 5-10: 6.25% each                   └── Targets 5-10: 10% each

Takeaway: Uneven target counts across AZs (autoscaling, spot eviction, maintenance)
skew per-instance load (25% vs 6.25%) unless cross-zone load balancing is enabled.
```

### Sticky Sessions

```bash
# Enable duration-based stickiness (ALB cookie)
aws elbv2 modify-target-group-attributes \
  --target-group-arn arn:aws:elasticloadbalancing:us-east-1:123456:targetgroup/api/abc \
  --attributes '[
    {"Key": "stickiness.enabled", "Value": "true"},
    {"Key": "stickiness.type", "Value": "lb_cookie"},
    {"Key": "stickiness.lb_cookie.duration_seconds", "Value": "86400"}
  ]'

# App-based cookie (uses your app's own cookie, e.g., JSESSIONID)
aws elbv2 modify-target-group-attributes \
  --target-group-arn arn:aws:elasticloadbalancing:us-east-1:123456:targetgroup/api/abc \
  --attributes '[
    {"Key": "stickiness.enabled", "Value": "true"},
    {"Key": "stickiness.type", "Value": "app_cookie"},
    {"Key": "stickiness.app_cookie.cookie_name", "Value": "JSESSIONID"},
    {"Key": "stickiness.app_cookie.duration_seconds", "Value": "3600"}
  ]'
```

---

## 3. CDN Operations

### CloudFront Architecture

```
User Request
    │
    ▼
┌─────────────────────────────────────────────┐
│          CloudFront Edge Location           │
│                                             │
│  ┌──────────┐    Cache Hit?    ┌─────────┐  │
│  │ WAF/Shield│──────────────► │  Cache  │  │
│  └──────────┘        Yes      └────┬────┘  │
│                       │           │No      │
│                       │      ┌────▼──────┐ │
│                       │      │Origin     │ │
│                       │      │Shield     │ │
│                       │      │(Regional) │ │
│                       │      └────┬──────┘ │
└───────────────────────┼───────────┼────────┘
                        │           │
                        ▼           ▼
                   Response     Origin
                  (from cache)  (ALB/S3/API GW)
```

### Cache Invalidation Strategies

```bash
# Invalidate specific paths — costs $0.005 per path after first 1000/month
aws cloudfront create-invalidation \
  --distribution-id E1234567890 \
  --paths '/api/v1/users/*' '/static/css/main.css'

# Wildcard invalidation — invalidates everything (expensive, use sparingly)
aws cloudfront create-invalidation \
  --distribution-id E1234567890 \
  --paths '/*'

# Monitor invalidation status
aws cloudfront get-invalidation \
  --distribution-id E1234567890 \
  --id I1234567890

# Better practice: versioned assets avoid invalidation entirely
# /static/css/main.a1b2c3d4.css  — hash in filename, set long Cache-Control
```

### Cache Control Headers Strategy

| Content Type     | Cache-Control                         | TTL    |
| ---------------- | ------------------------------------- | ------ |
| HTML pages       | `no-cache, no-store`                  | 0s     |
| API responses    | `no-cache` or `max-age=60`            | 0-60s  |
| JS/CSS (hashed)  | `public, max-age=31536000, immutable` | 1 year |
| Images (hashed)  | `public, max-age=31536000, immutable` | 1 year |
| Images (no hash) | `public, max-age=86400`               | 1 day  |
| Font files       | `public, max-age=31536000, immutable` | 1 year |
| Config/manifest  | `public, max-age=300`                 | 5 min  |

### Origin Shield — Reduce Origin Load

```bash
# Enable Origin Shield in CloudFront distribution
aws cloudfront update-distribution \
  --id E1234567890 \
  --distribution-config '{
    "Origins": {
      "Items": [{
        "Id": "primary-origin",
        "DomainName": "api-alb.us-east-1.elb.amazonaws.com",
        "OriginShield": {
          "Enabled": true,
          "OriginShieldRegion": "us-east-1"
        }
      }]
    }
  }'

# Origin Shield collapses cache misses from all edges
# into a single regional origin request — reduces origin load by ~60%
```

### CloudFront Functions vs Lambda@Edge

| Feature            | CloudFront Functions       | Lambda@Edge               |
| ------------------ | -------------------------- | ------------------------- |
| Execution location | 218+ edge locations        | Regional edge caches      |
| Latency            | Sub-millisecond            | 1-5ms                     |
| Triggers           | Viewer request/response    | All 4 event types         |
| Runtime            | JavaScript (ES5.1)         | Node.js, Python           |
| Max duration       | 1ms                        | 5s (viewer), 30s (origin) |
| Max memory         | 2MB                        | 128MB–10GB                |
| Network access     | No                         | Yes                       |
| File system        | No                         | No                        |
| Use case           | URL rewrite, header modify | Auth, dynamic routing     |
| Cost               | $0.10/1M invocations       | $0.60/1M invocations      |

---

## 4. VPC Architecture at Scale

### Multi-Account Hub-and-Spoke with Transit Gateway

```
                    ┌──────────────────────────┐
                    │  Transit Gateway (TGW)    │
                    │  Route Tables:            │
                    │  - prod-rt                │
                    │  - dev-rt                 │
                    │  - shared-rt              │
                    └───────────┬──────────────┘
                                │
        ┌───────────────────────┼────────────────────────┐
        │                       │                        │
┌───────▼────────┐    ┌─────────▼──────┐    ┌───────────▼────┐
│  Prod Account  │    │  Dev Account   │    │ Shared Services │
│  10.0.0.0/16   │    │  10.2.0.0/16   │    │  10.4.0.0/16   │
│                │    │                │    │                 │
│ ┌────────────┐ │    │ ┌────────────┐ │    │ ┌───────────┐  │
│ │ VPC: Prod  │ │    │ │ VPC: Dev   │ │    │ │VPC: Shared│  │
│ │ App: 10.0  │ │    │ │ App: 10.2  │ │    │ │ DNS: 10.4 │  │
│ │ Data: 10.1 │ │    │ │ Data: 10.3 │ │    │ │ NTP: 10.4 │  │
│ └────────────┘ │    │ └────────────┘ │    │ └───────────┘  │
└────────────────┘    └────────────────┘    └────────────────┘
```

### CIDR Planning for 100+ VPCs

```
RFC 1918 Space Allocation Plan:
────────────────────────────────────────────────────────
10.0.0.0/8 = 16,777,216 addresses

Strategy: /16 per VPC = 65,536 addresses each
          Supports 256 VPCs within 10.0.0.0/8

Org Layout:
  10.0.0.0/8
  ├── 10.0.0.0/10  [0-63.x.x]   = Production (64 VPCs)
  ├── 10.64.0.0/10 [64-127.x.x] = Staging    (64 VPCs)
  ├── 10.128.0.0/10[128-191.x.x]= Dev        (64 VPCs)
  └── 10.192.0.0/10[192-255.x.x]= Shared/Mgmt(64 VPCs)

Per VPC /16 → 4 x /18 subnets (AZ tiers):
  AZ-a:
    - Public:   /20  (~4094 IPs)
    - Private:  /18  (~16382 IPs)
    - Data:     /21  (~2046 IPs)
  AZ-b: mirror of AZ-a
  AZ-c: mirror of AZ-a

Anti-patterns to avoid:
  - Overlapping CIDRs between VPCs (breaks peering/TGW)
  - Using 172.16.0.0/12 (conflicts with Docker default)
  - /24 subnets in data tier (only 251 usable IPs — too small for RDS clusters)
```

### VPC Peering vs PrivateLink vs TGW

| Feature            | VPC Peering          | PrivateLink (Endpoint Svc) | Transit Gateway   |
| ------------------ | -------------------- | -------------------------- | ----------------- |
| Traffic path       | Direct (no hop)      | NLB-fronted endpoint       | TGW router        |
| Transitive routing | No                   | Yes (1:many)               | Yes               |
| Cross-account      | Yes                  | Yes                        | Yes               |
| Cross-region       | Yes (inter-region)   | Limited                    | Yes (TGW peering) |
| Scalability        | 125 peerings/VPC max | Unlimited consumers        | 5000 VPCs per TGW |
| Cost               | Data transfer only   | Per-hour + data            | Per-hour + data   |
| Use case           | Small # VPCs         | Expose SaaS services       | Enterprise mesh   |
| Security           | SG by IP             | SG by VPCE                 | Route table segmt |

```bash
# Create TGW attachment
aws ec2 create-transit-gateway-vpc-attachment \
  --transit-gateway-id tgw-0abc1234 \
  --vpc-id vpc-0prod1234 \
  --subnet-ids subnet-0a1b2c3d subnet-0e5f6g7h \
  --options '{"DnsSupport":"enable","Ipv6Support":"disable"}'

# Add route to TGW in VPC route table
aws ec2 create-route \
  --route-table-id rtb-0abc1234 \
  --destination-cidr-block 10.0.0.0/8 \
  --transit-gateway-id tgw-0abc1234
```

---

## 5. Service Mesh Operations

### Service Mesh Architecture (Istio)

```
┌─────────────────────────────────────────────────────────┐
│                   Kubernetes Cluster                     │
│                                                         │
│  ┌────────────┐           ┌────────────┐                │
│  │  Service A │           │  Service B │                │
│  │            │           │            │                │
│  │ ┌────────┐ │  mTLS     │ ┌────────┐ │                │
│  │ │App     │ │◄─────────►│ │App     │ │                │
│  │ │:8080   │ │           │ │:8080   │ │                │
│  │ └────────┘ │           │ └────────┘ │                │
│  │ ┌────────┐ │           │ ┌────────┐ │                │
│  │ │Envoy   │ │           │ │Envoy   │ │                │
│  │ │Sidecar │ │           │ │Sidecar │ │                │
│  │ │:15001  │ │           │ │:15001  │ │                │
│  │ └────────┘ │           │ └────────┘ │                │
│  └────────────┘           └────────────┘                │
│                                                         │
│  ┌─────────────────────────────────────────────────┐   │
│  │              Istio Control Plane                 │   │
│  │  istiod: Pilot + Citadel + Galley               │   │
│  └─────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────┘
```

### Traffic Management — VirtualService

```yaml
# Canary deployment: 90/10 split via Istio VirtualService
apiVersion: networking.istio.io/v1beta1
kind: VirtualService
metadata:
  name: payments-vs
spec:
  hosts:
    - payments
  http:
    - match:
        - headers:
            x-canary:
              exact: 'true'
      route:
        - destination:
            host: payments
            subset: v2
    - route:
        - destination:
            host: payments
            subset: v1
          weight: 90
        - destination:
            host: payments
            subset: v2
          weight: 10
      retries:
        attempts: 3
        perTryTimeout: 2s
        retryOn: gateway-error,connect-failure,retriable-4xx
      timeout: 10s
---
apiVersion: networking.istio.io/v1beta1
kind: DestinationRule
metadata:
  name: payments-dr
spec:
  host: payments
  trafficPolicy:
    connectionPool:
      tcp:
        maxConnections: 100
      http:
        h2UpgradePolicy: UPGRADE
        http1MaxPendingRequests: 50
    outlierDetection:
      consecutive5xxErrors: 5
      interval: 10s
      baseEjectionTime: 30s
      maxEjectionPercent: 50
  subsets:
    - name: v1
      labels:
        version: v1
    - name: v2
      labels:
        version: v2
```

### Circuit Breaker Pattern

```
State Machine:
                         threshold exceeded
  ┌─────────┐           ┌──────────────────►┌───────────┐
  │  CLOSED │           │                   │   OPEN    │
  │(normal) ├───────────┘    timeout        │(fail fast)│
  └─────────┘                               └─────┬─────┘
       ▲                                          │
       │                                          │ half-open
       │                            probe request │
       │                                          ▼
       │                                   ┌──────────────┐
       └───────────────────────────────────┤  HALF-OPEN   │
              success                      │(test traffic)│
                                           └──────────────┘

Istio outlierDetection = circuit breaker at the client side
```

### mTLS Configuration

```bash
# Enforce strict mTLS across namespace
kubectl apply -f - <<EOF
apiVersion: security.istio.io/v1beta1
kind: PeerAuthentication
metadata:
  name: default
  namespace: production
spec:
  mtls:
    mode: STRICT
EOF

# Verify mTLS is active
istioctl x describe pod payments-abc123 -n production
# Should show: mTLS: yes

# Check certificate expiry
istioctl proxy-config secret payments-abc123 -n production \
  -o json | jq '.dynamicActiveSecrets[].secret.tlsCertificate.certificateChain'
```

### Mesh Observability — Key Metrics

| Metric           | Tool               | Signal                                           |
| ---------------- | ------------------ | ------------------------------------------------ |
| Request rate     | Prometheus/Grafana | Baseline + alert on 2x spike                     |
| Error rate (5xx) | Prometheus         | Alert at >1% of requests                         |
| P99 latency      | Prometheus/Jaeger  | Alert if >2x baseline                            |
| Circuit open     | Envoy stats        | `cluster.payments.circuit_breakers.default.open` |
| mTLS failures    | Istio access log   | `response_flags: DC` = downstream connection     |
| Retry budget     | Envoy stats        | `cluster.payments.upstream_rq_retry`             |

---

## 6. Network Troubleshooting

### VPC Flow Logs Analysis

```bash
# Enable flow logs to S3
aws ec2 create-flow-logs \
  --resource-type VPC \
  --resource-ids vpc-0prod1234 \
  --traffic-type ALL \
  --log-destination-type s3 \
  --log-destination arn:aws:s3:::my-flow-logs-bucket/vpc/ \
  --log-format '${version} ${account-id} ${interface-id} ${srcaddr} ${dstaddr} ${srcport} ${dstport} ${protocol} ${packets} ${bytes} ${windowstart} ${windowend} ${action} ${flow-direction} ${log-status}'

# Query with Athena — find top rejected connections
SELECT srcaddr, dstaddr, dstport, COUNT(*) as count
FROM vpc_flow_logs
WHERE action = 'REJECT'
  AND windowstart > to_unixtime(current_timestamp - interval '1' hour)
GROUP BY srcaddr, dstaddr, dstport
ORDER BY count DESC
LIMIT 20;

# Find all traffic to specific instance on port 443
SELECT *
FROM vpc_flow_logs
WHERE dstaddr = '10.0.1.45'
  AND dstport = 443
  AND windowstart > to_unixtime(current_timestamp - interval '30' minute)
ORDER BY windowstart;
```

### Security Group Debugging — Step-by-Step

```
Problem: EC2 cannot reach RDS on port 5432

Checklist:
1. EC2 security group outbound rules
   aws ec2 describe-security-groups --group-ids sg-ec2 \
     --query 'SecurityGroups[].IpPermissionsEgress'

2. RDS security group inbound rules
   aws ec2 describe-security-groups --group-ids sg-rds \
     --query 'SecurityGroups[].IpPermissions'
   → Look for rule: port 5432, source = sg-ec2

3. Subnet route tables
   aws ec2 describe-route-tables \
     --filters "Name=association.subnet-id,Values=subnet-ec2"

4. Network ACLs (stateless — need BOTH inbound and outbound)
   aws ec2 describe-network-acls \
     --filters "Name=association.subnet-id,Values=subnet-rds"
   → Check inbound port 5432 AND outbound ephemeral ports 1024-65535

5. VPC DNS resolution (for RDS endpoint)
   aws ec2 describe-vpc-attribute \
     --vpc-id vpc-0prod1234 \
     --attribute enableDnsHostnames

6. From inside EC2, test connectivity
   nc -vz rds-endpoint.rds.amazonaws.com 5432
   curl -v telnet://rds-endpoint.rds.amazonaws.com:5432
```

### NACL vs Security Group

| Property        | Security Group                    | Network ACL                        |
| --------------- | --------------------------------- | ---------------------------------- |
| Applies to      | Instance (ENI)                    | Subnet                             |
| State           | Stateful (return traffic auto)    | Stateless (must allow both dirs)   |
| Rules           | Allow only                        | Allow + Deny                       |
| Rule evaluation | All rules evaluated               | Lowest numbered rule wins          |
| Default         | Deny all inbound, allow all out   | Allow all inbound and outbound     |
| Use case        | Instance-level micro-segmentation | Subnet-level block list (DDoS IPs) |

### Packet Capture in Cloud

```bash
# Use SSM + tcpdump (no SSH needed)
aws ssm start-session --target i-0abc1234

# On the instance
sudo tcpdump -i eth0 -nn port 443 -w /tmp/capture.pcap -c 1000

# Copy back via S3
aws s3 cp /tmp/capture.pcap s3://debug-bucket/captures/

# VPC Traffic Mirroring (production-safe alternative)
aws ec2 create-traffic-mirror-session \
  --network-interface-id eni-0abc1234 \
  --traffic-mirror-target-id tmt-0abc1234 \
  --traffic-mirror-filter-id tmf-0abc1234 \
  --session-number 1 \
  --description "Debug session for pod payments"
```

---

## 7. Hybrid Networking

### Direct Connect Architecture

```
On-Premises Data Center
         │
         │ Physical fiber (1G/10G/100G)
         │
    ┌────▼────────────────────┐
    │  AWS Direct Connect      │
    │  Location (colocation)   │
    │                          │
    │  ┌──────────────────┐   │
    │  │  Customer Router  │   │
    │  └────────┬──────────┘   │
    │           │ BGP session  │
    │  ┌────────▼──────────┐   │
    │  │  AWS DX Router    │   │
    │  └────────┬──────────┘   │
    └───────────┼──────────────┘
                │
    ┌───────────▼──────────────┐
    │  Virtual Private Gateway │
    │  or Direct Connect GW    │
    └───────────┬──────────────┘
                │
    ┌───────────▼──────────────┐
    │     AWS VPC              │
    └──────────────────────────┘
```

### DX vs VPN — Comparison

| Property    | Direct Connect         | Site-to-Site VPN           |
| ----------- | ---------------------- | -------------------------- |
| Bandwidth   | 1G, 10G, 100G          | Up to 1.25 Gbps per tunnel |
| Latency     | Consistent low latency | Variable (public internet) |
| Reliability | SLA-backed             | Best-effort                |
| Setup time  | Weeks to months        | Minutes to hours           |
| Cost        | Port hours + data      | VPN hours + data           |
| Encryption  | No (use MACsec/IPsec)  | Yes (IPsec)                |
| BGP         | Yes                    | Yes                        |
| Typical use | Production workloads   | Backup/Dev or DX failover  |

### Bandwidth Planning for Hybrid

```
Formula:
  Required_BW = (Peak_data_transfer_GB_per_hour × 8 × 1024) / 3600 × headroom_factor

Example:
  - 500 GB/hour peak transfer
  - 20% headroom
  Required = (500 × 8 × 1024) / 3600 × 1.2
           = 4,096,000 / 3600 × 1.2
           ≈ 1,365 Mbps → provision 2x 1G DX links (active/passive)

For critical workloads:
  - 2x DX connections (different DX locations for resilience)
  - VPN as tertiary fallback
  - BGP MED/LOCAL_PREF for traffic preference
```

---

## 8. Network Security

### WAF Rule Hierarchy

```
AWS WAF Evaluation Order:
  1. AWS Managed Rules (AWSManagedRulesCommonRuleSet)
  2. Custom IP reputation lists (Block known bad IPs)
  3. Rate-based rules (100 req/5min per IP)
  4. Custom rules (SQLi, XSS, path traversal)
  5. Default action (Allow/Block)

Each rule has priority 0-100 (lower = evaluated first)
First matching rule terminates evaluation (BLOCK/ALLOW/COUNT)
```

```bash
# Create WAF web ACL with rate limiting
aws wafv2 create-web-acl \
  --name prod-waf \
  --scope REGIONAL \
  --default-action Allow={} \
  --rules '[
    {
      "Name": "AWSManagedRulesCommonRuleSet",
      "Priority": 0,
      "OverrideAction": {"None": {}},
      "Statement": {
        "ManagedRuleGroupStatement": {
          "VendorName": "AWS",
          "Name": "AWSManagedRulesCommonRuleSet"
        }
      },
      "VisibilityConfig": {
        "SampledRequestsEnabled": true,
        "CloudWatchMetricsEnabled": true,
        "MetricName": "CommonRuleSet"
      }
    },
    {
      "Name": "RateLimit",
      "Priority": 1,
      "Action": {"Block": {}},
      "Statement": {
        "RateBasedStatement": {
          "Limit": 2000,
          "AggregateKeyType": "IP"
        }
      },
      "VisibilityConfig": {
        "SampledRequestsEnabled": true,
        "CloudWatchMetricsEnabled": true,
        "MetricName": "RateLimit"
      }
    }
  ]' \
  --visibility-config SampledRequestsEnabled=true,CloudWatchMetricsEnabled=true,MetricName=prod-waf

# Associate WAF with ALB
aws wafv2 associate-web-acl \
  --web-acl-arn arn:aws:wafv2:us-east-1:123456:regional/webacl/prod-waf/abc123 \
  --resource-arn arn:aws:elasticloadbalancing:us-east-1:123456:loadbalancer/app/prod-alb/abc123
```

### DDoS Protection Layers

```
Layer 3/4 (Network/Transport):
  AWS Shield Standard (free) → Absorbs SYN floods, UDP reflection
  AWS Shield Advanced ($3K/mo) → DDoS response team, cost protection

Layer 7 (Application):
  CloudFront + WAF → Rate limiting, geo-blocking, bot detection
  ALB + WAF → WAF before app servers

Zero-Trust Networking:
  - All internal traffic must be authenticated (SPIFFE/X.509)
  - mTLS everywhere (Istio / AWS App Mesh)
  - No implicit trust by network location
  - PrivateLink for service exposure (no public IPs)
  - VPC Endpoints for AWS services (no internet egress)
```

### PrivateLink for Service Exposure

```
Before PrivateLink (complex, insecure):
  Consumer VPC ──(peering/internet)──► Producer VPC

After PrivateLink:
  Consumer VPC                          Producer VPC
  ┌──────────────┐                   ┌─────────────────┐
  │              │                   │                 │
  │  Interface   │◄────PrivateLink───┤  NLB            │
  │  VPC Endpoint│                   │   │             │
  │  10.1.0.100  │                   │  ┌▼──────────┐  │
  │              │                   │  │ Service   │  │
  └──────────────┘                   │  └───────────┘  │
                                     └─────────────────┘

Benefits:
  - No VPC peering needed (no transitive routing complexity)
  - Traffic never leaves AWS backbone
  - Consumer cannot reach any other resource in producer VPC
  - Producer can sell service to thousands of consumers
```

---

## 9. IPv4 Exhaustion & IPv6 Migration

### NAT Gateway Cost Analysis

```
NAT Gateway Pricing (us-east-1):
  - $0.045/hour × 730 hours = $32.85/month per NAT GW
  - $0.045/GB data processed

Common mistake: 1 NAT GW per region (not per AZ)
  → All AZ traffic crosses AZ boundary: $0.01/GB cross-AZ charge

Correct: 1 NAT GW per AZ
  AZ-a private → NAT GW in AZ-a → Internet  (no cross-AZ fee)
  AZ-b private → NAT GW in AZ-b → Internet  (no cross-AZ fee)

Cost for 1TB/day cross-region savings:
  1000 GB × $0.01 = $10/day = $300/month saved per NAT GW pair
```

### IPv6 Dual-Stack Migration Checklist

```
Phase 1: Audit
  [ ] Identify all VPCs, subnets, SGs, NACLs
  [ ] Audit applications for IPv4 hardcoding
  [ ] Check OS/kernel IPv6 support

Phase 2: VPC enablement
  [ ] Enable IPv6 CIDR on VPC (/56 from Amazon)
  [ ] Assign /64 per subnet
  [ ] Add ::/0 route to Internet Gateway for public subnets
  [ ] Add ::/0 route to Egress-Only Internet Gateway for private

Phase 3: Compute
  [ ] Add IPv6 to EC2 launch templates
  [ ] Update security groups to include IPv6 CIDR blocks
  [ ] Update NACLs for IPv6 ranges

Phase 4: DNS
  [ ] Create AAAA records in Route 53
  [ ] Test dual-stack resolution
  [ ] Monitor IPv6 traffic ratio

Phase 5: Cutover
  [ ] Enable prefer IPv6 in application configs
  [ ] Monitor for IPv6-related errors
  [ ] Gradually reduce NAT Gateway capacity
```

### Prefix Lists — Manage CIDRs at Scale

```bash
# Create managed prefix list for corporate IPs
aws ec2 create-managed-prefix-list \
  --prefix-list-name corporate-ips \
  --max-entries 20 \
  --address-family IPv4

# Add entries
aws ec2 modify-managed-prefix-list \
  --prefix-list-id pl-0abc1234 \
  --add-entries '[
    {"Cidr": "203.0.113.0/24", "Description": "HQ Singapore"},
    {"Cidr": "198.51.100.0/24", "Description": "HQ London"}
  ]' \
  --current-version 1

# Reference in security group (updates all SGs when prefix list changes)
aws ec2 authorize-security-group-ingress \
  --group-id sg-0abc1234 \
  --ip-permissions '[{
    "IpProtocol": "tcp",
    "FromPort": 443,
    "ToPort": 443,
    "PrefixListIds": [{"PrefixListId": "pl-0abc1234"}]
  }]'
```

---

## 10. Global Traffic Management

### Multi-Region Load Balancing

```
                    ┌──────────────────────────┐
                    │      Route 53            │
                    │  Latency-based routing   │
                    │  + health checks         │
                    └─────────┬────────────────┘
                              │
           ┌──────────────────┼───────────────────┐
           │                  │                   │
  ┌────────▼────────┐ ┌───────▼────────┐ ┌───────▼────────┐
  │  us-east-1      │ │  eu-west-1     │ │ ap-southeast-1 │
  │  ALB            │ │  ALB           │ │  ALB           │
  │  + CloudFront   │ │  + CloudFront  │ │  + CloudFront  │
  └─────────────────┘ └────────────────┘ └────────────────┘

AWS Global Accelerator Alternative:
  - Anycast IPs (2 static IPs)
  - Ingress at closest AWS edge (not DNS-based)
  - TCP-level failover in <30s vs DNS TTL delay
  - Best for: non-HTTP, gaming, IoT, latency-critical APIs
```

### Global Accelerator vs CloudFront vs Route 53

| Feature         | Global Accelerator   | CloudFront             | Route 53 (Latency) |
| --------------- | -------------------- | ---------------------- | ------------------ |
| Static IPs      | Yes (2 anycast IPs)  | No (DNS-based)         | No                 |
| Protocol        | TCP, UDP, HTTP       | HTTP/HTTPS only        | DNS (any protocol) |
| Caching         | No                   | Yes                    | No                 |
| Failover speed  | <30s                 | TTL-based              | TTL-based          |
| DDoS protection | Shield (included)    | Shield (Standard)      | No                 |
| Use case        | Low-latency non-HTTP | Static + dynamic cache | DNS-level routing  |
| Cost            | $0.025/hr + $0.01/GB | $0.0085/10K requests   | $0.40/1M queries   |

### GeoDNS Implementation

```bash
# Route EU users to EU endpoint
aws route53 change-resource-record-sets \
  --hosted-zone-id Z123456789 \
  --change-batch '{
    "Changes": [
      {
        "Action": "UPSERT",
        "ResourceRecordSet": {
          "Name": "api.example.com",
          "Type": "A",
          "SetIdentifier": "eu-west",
          "GeoLocation": {"ContinentCode": "EU"},
          "AliasTarget": {
            "HostedZoneId": "Z32O12XQLNTSW2",
            "DNSName": "eu-alb.eu-west-1.elb.amazonaws.com",
            "EvaluateTargetHealth": true
          }
        }
      },
      {
        "Action": "UPSERT",
        "ResourceRecordSet": {
          "Name": "api.example.com",
          "Type": "A",
          "SetIdentifier": "default",
          "GeoLocation": {"CountryCode": "*"},
          "AliasTarget": {
            "HostedZoneId": "Z35SXDOTRQ7X7K",
            "DNSName": "us-alb.us-east-1.elb.amazonaws.com",
            "EvaluateTargetHealth": true
          }
        }
      }
    ]
  }'
```

---

## 11. Real-World Architecture: Multi-Region SaaS with 50 Microservices

### Architecture Diagram

```
                          Users (Global)
                               │
              ┌────────────────▼────────────────┐
              │         Route 53                 │
              │  Latency Routing + Health Checks │
              └──────────┬─────────────┬─────────┘
                         │             │
              ┌──────────▼──┐     ┌────▼──────────┐
              │  us-east-1  │     │  ap-southeast-1│
              │  (Primary)  │     │  (Secondary)   │
              └──────┬──────┘     └──────┬─────────┘
                     │                   │
              ┌──────▼──────┐     ┌──────▼─────────┐
              │ CloudFront  │     │  CloudFront     │
              │ + WAF       │     │  + WAF          │
              │ + Shield    │     │  + Shield       │
              └──────┬──────┘     └──────┬──────────┘
                     │                   │
              ┌──────▼──────┐     ┌──────▼──────────┐
              │ API Gateway │     │  API Gateway    │
              │ (Edge-opt.) │     │  (Regional)     │
              └──────┬──────┘     └──────┬──────────┘
                     │                   │
              ┌──────▼──────────────────▼──────────┐
              │         EKS Cluster (Istio mesh)    │
              │                                     │
              │  Ingress (Istio Gateway)             │
              │      │                              │
              │  ┌───▼─────────────────────────┐   │
              │  │  Service Mesh (mTLS)         │   │
              │  │                             │   │
              │  │ auth  payments  orders  ... │   │
              │  │  (50 microservices)         │   │
              │  └─────────────────────────────┘   │
              └──────────────────────────────────────┘
                     │                   │
              ┌──────▼────┐      ┌───────▼──────┐
              │   RDS     │      │  ElastiCache  │
              │ (Aurora   │      │  (Redis)      │
              │  Global)  │      └──────────────┘
              └───────────┘
```

### Network Segmentation for 50 Microservices

```
VPC CIDR: 10.0.0.0/16

Subnet Layout (per AZ × 3 AZs):
  Public tier:    10.0.0.0/20    – ALB, NAT GW, Bastion
  App tier:       10.0.16.0/18   – EKS worker nodes
  Data tier:      10.0.80.0/21   – RDS, ElastiCache, MSK

EKS Network Policy (Calico / Cilium):
  Default: deny all pod-to-pod traffic
  Allow: explicitly via NetworkPolicy per namespace

Example NetworkPolicy (payments can only be called by orders):
  apiVersion: networking.k8s.io/v1
  kind: NetworkPolicy
  metadata:
    name: payments-ingress
    namespace: payments
  spec:
    podSelector:
      matchLabels:
        app: payments
    ingress:
      - from:
          - namespaceSelector:
              matchLabels:
                app: orders
        ports:
          - port: 8080
```

### Operational Runbooks for Network Incidents

```
INCIDENT: High 5xx from ALB

1. Check ALB target health
   aws elbv2 describe-target-health --target-group-arn <ARN>

2. Check ALB access logs in S3 for error pattern
   SELECT elb_status_code, target_status_code, request_url, count(*)
   FROM alb_access_logs
   WHERE elb_status_code >= 500
   GROUP BY 1,2,3 ORDER BY 4 DESC LIMIT 20;

3. Check instance/container health
   kubectl get pods -n production | grep -v Running

4. Check security group if new deployment changed SGs
   aws ec2 describe-security-groups --group-ids sg-prod

5. Check if NACLs block ephemeral ports (common mistake)
   aws ec2 describe-network-acls --filters Name=vpc-id,Values=vpc-prod

6. Roll back if deployment-related
   kubectl rollout undo deployment/api-service -n production

INCIDENT: DNS resolution failure

1. Check Route 53 health check status
   aws route53 list-health-checks | jq '.HealthChecks[] | {Id, Status: .HealthCheckConfig}'

2. Check health check CloudWatch alarms
   aws cloudwatch describe-alarms \
     --alarm-name-prefix "Route53-HealthCheck"

3. Verify TTL propagation (wait up to current TTL seconds)
   dig api.example.com +trace

4. Verify private DNS in VPC
   aws ec2 describe-vpc-attribute \
     --vpc-id vpc-prod --attribute enableDnsSupport

5. Force re-resolve from specific resolver
   dig @169.254.169.253 api.example.com  (AWS VPC resolver)
```

### Cost Optimization Checklist for Network

```
Monthly Network Cost Review:
  [ ] NAT Gateway — 1 per AZ, not 1 per region
  [ ] CloudFront — cache hit ratio >80%? Review cache policies
  [ ] DX port hours — right-sized? Consider shared connection
  [ ] TGW attachments — remove unused attachments ($0.05/hr each)
  [ ] VPC Endpoints — replace NAT GW traffic to S3/DynamoDB ($0 for gateway endpoints)
  [ ] Data transfer — same-region cross-AZ vs cross-region rates
  [ ] ALB — any idle load balancers? ($0.008/LCU-hr)
  [ ] Route 53 — health checks ($0.50/mo each) — remove stale ones

Quick wins:
  - S3/DynamoDB Gateway VPC Endpoints = $0 (saves NAT data processing)
  - CloudFront Origin Shield = small cost, big origin savings
  - NLB over ALB for non-HTTP = lower LCU consumption
  - Reserved capacity for DX = 12/36 month discounts available
```

---

## Quick Reference — Key Port Numbers & Protocols

| Service        | Port  | Protocol | Notes                                     |
| -------------- | ----- | -------- | ----------------------------------------- |
| HTTP           | 80    | TCP      | Redirect to 443 at ALB level              |
| HTTPS          | 443   | TCP      | TLS termination at ALB or pass-through    |
| gRPC           | 443   | HTTP/2   | ALB supports gRPC natively                |
| SSH            | 22    | TCP      | Use SSM Session Manager instead           |
| RDS PostgreSQL | 5432  | TCP      | Within VPC only, no public exposure       |
| RDS MySQL      | 3306  | TCP      | Within VPC only                           |
| Redis          | 6379  | TCP      | Use ElastiCache endpoint                  |
| Kafka/MSK      | 9092  | TCP      | Within VPC; 9094 for TLS                  |
| DNS            | 53    | UDP/TCP  | UDP for queries <512 bytes, TCP otherwise |
| NTP            | 123   | UDP      | AWS Time Sync: 169.254.169.123            |
| Envoy admin    | 15000 | HTTP     | Istio sidecar admin interface             |
| Envoy inbound  | 15006 | TCP      | All inbound traffic intercepted           |
| Envoy outbound | 15001 | TCP      | All outbound traffic intercepted          |
| GENEVE (GWLB)  | 6081  | UDP      | Gateway Load Balancer encapsulation       |
| BGP            | 179   | TCP      | DX, VPN, TGW routing protocol             |

---

## Interview Cheat Sheet — Instant Recall

```
DNS Failover:   TTL 30s + health check + SECONDARY record
ALB vs NLB:     HTTP routing → ALB; TCP/static IP → NLB
CDN Cache Miss: Check Cache-Control, CloudFront behaviors, origin response headers
TGW vs Peering: >10 VPCs or transitive routing needed → TGW
Service Mesh:   Envoy sidecar + control plane (istiod) + mTLS + VirtualService
Flow Logs:      VPC/Subnet/ENI level; S3 + Athena for analysis
NACL vs SG:     NACL = stateless subnet firewall; SG = stateful instance firewall
DX vs VPN:      Production consistent latency → DX; quick/cheap/backup → VPN
IPv6:           Egress-Only IGW for private subnets (like NAT GW for IPv4)
Global Acc.:    Anycast ingress + AWS backbone transit; better than DNS for TCP
PrivateLink:    NLB-backed endpoint service; no VPC peering needed; no IP overlap issues
```
