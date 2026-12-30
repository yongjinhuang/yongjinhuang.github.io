# Full-Stack Interview Framework

## Table of Contents - Full-Stack Interview Series

| #                                          | Topic                              | Key Areas                                 |
| ------------------------------------------ | ---------------------------------- | ----------------------------------------- |
| [00](./00-FRAMEWORK.md)                    | **Interview Framework**            | Format, strategy, preparation             |
| [01](./01-API-DESIGN.md)                   | **API Design**                     | REST, GraphQL, gRPC, versioning           |
| [02](./02-DATABASE-FUNDAMENTALS.md)        | **Database Fundamentals**          | SQL, NoSQL, optimization, ORMs            |
| [03](./03-AUTHENTICATION-AUTHORIZATION.md) | **Authentication & Authorization** | JWT, OAuth 2.0, RBAC, security            |
| [04](./04-DEPLOYMENT-DEVOPS.md)            | **Deployment & DevOps**               | CI/CD, Docker, Kubernetes, IaC                   |
| [05](./05-TESTING-STRATEGY.md)             | **Testing Strategy**                  | Unit, integration, E2E, TDD                      |
| [06](./06-CACHING-STRATEGIES.md)           | **Caching Strategies**                | Browser, CDN, Redis, HTTP caching, invalidation  |
| [07](./07-MESSAGE-QUEUES-ASYNC.md)         | **Message Queues & Async Processing** | Queues, workers, retries, idempotency            |
| [08](./08-MONITORING-DEBUGGING.md)         | **Monitoring & Debugging**            | Structured logging, tracing, metrics, alerting   |
| [09](./09-SECURITY-FULL-STACK.md)          | **Full-Stack Security**               | OWASP Top 10, XSS, CSRF, SSRF, CSP, headers      |
| [10](./10-MICROSERVICES-VS-MONOLITH.md)    | **Microservices vs Monolith**         | Service boundaries, sagas, gateways, trade-offs  |
| [11](./11-GOLANG-PYTHON-PATTERNS.md)       | **Go & Python Backend Patterns**      | Gin, goroutines, channels, Django/DRF, Celery    |
| [12](./12-SYSTEM-DESIGN-LITE.md)           | **System Design Lite**                | Product architecture, scaling, trade-offs        |

---

## Overview

Full-stack engineering interviews differ fundamentally from specialist roles. You are not expected to be the deepest expert in any single domain. Instead, interviewers evaluate your ability to **think across boundaries**, reason about trade-offs between layers of the stack, and build complete, working systems.

This guide provides a framework for preparing for full-stack interviews. It covers interview formats, what distinguishes strong full-stack candidates, and how to structure your preparation to demonstrate both breadth and depth.

### Why Full-Stack Interviews Are Different

A frontend specialist might be asked to implement a complex animation system. A backend specialist might be asked to design a distributed consensus protocol. A full-stack engineer is more likely to be asked:

- "Design and build a feature that lets users upload, process, and view images."
- "Walk me through how you would add real-time notifications to this application."
- "Here is a slow page. Diagnose and fix the performance issues."

The distinguishing factor is **end-to-end thinking**. You need to demonstrate that you can:

1. Understand user requirements and translate them to technical decisions
2. Choose appropriate technologies across the stack
3. Identify where complexity lives and make principled trade-offs
4. Debug problems that span multiple layers
5. Ship complete features, not just components

### The T-Shaped Engineer

The ideal full-stack candidate has a **T-shaped** skill profile:

```html preview title="The T-Shaped Engineer"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>The T-Shaped Engineer</title>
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
      max-width: 1128px;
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
    svg { display: block; width: 100%; min-width: 1128px; }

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
    <h1>The T-Shaped Engineer</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1128 448" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-framework-0-0-title 00-framework-0-0-desc">
        <title id="00-framework-0-0-title">The T-Shaped Engineer</title>
        <desc id="00-framework-0-0-desc">Architecture diagram for The T-Shaped Engineer illustrating relationships across Frontend: HTML, CSS, JS frameworks, a11y, perf, Backend: APIs, server architecture, middleware, caching, Database: Modeling, queries, index</desc>
        <defs>
          <pattern id="00-framework-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="00-framework-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="00-framework-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="00-framework-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="00-framework-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#00-framework-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="72" y="48" width="984" height="332" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="84" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="150" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">T-SHAPED FULL-STACK E…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Frontend, Backend, Database">
          <rect class="dd-mask" x="88" y="76" width="212" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="88" y="76" width="212" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="96" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="110" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="194" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Frontend</text>
          <text class="dd-txt-muted" x="194" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">HTML, CSS, JS frameworks, a11y,</text>
          <text class="dd-txt-muted" x="194" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">perf</text>
          <rect class="dd-mask" x="352" y="76" width="184" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="352" y="76" width="184" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="360" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="374" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="444" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Backend</text>
          <text class="dd-txt-muted" x="444" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">APIs, server architecture,</text>
          <text class="dd-txt-muted" x="444" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">middleware, caching</text>
          <rect class="dd-mask" x="588" y="76" width="196" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="588" y="76" width="196" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="596" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="610" y="91" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AI</text>
          <text class="dd-txt-ink" x="686" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Database</text>
          <text class="dd-txt-muted" x="686" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Modeling, queries, indexing,</text>
          <text class="dd-txt-muted" x="686" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">migrations</text>
          <rect class="dd-mask" x="836" y="76" width="204" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="836" y="76" width="204" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="844" y="82" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="858" y="91" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="938" y="115" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Infrastructure</text>
          <text class="dd-txt-muted" x="938" y="133" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Deployment, CI/CD, monitoring,</text>
          <text class="dd-txt-muted" x="938" y="146" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">containers</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Security, Depth (Vertical Bar of the T — 1-2 Areas of Deep Experti…">
          <rect class="dd-mask" x="320" y="280" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="320" y="280" width="204" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="328" y="286" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="344" y="295" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="422" y="317" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Security</text>
          <text class="dd-txt-muted" x="422" y="335" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Auth, encryption, OWASP basics</text>
          <rect class="dd-mask" x="576" y="264" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="576" y="264" width="232" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="584" y="270" width="28" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="598" y="279" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="692" y="303" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Depth (Vertical Bar of the T</text>
          <text class="dd-txt-ink" x="692" y="318" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">— 1-2 Areas of Deep Experti…</text>
          <text class="dd-txt-muted" x="692" y="336" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- React performance &amp; architecture ·</text>
          <text class="dd-txt-muted" x="692" y="349" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Database design &amp; query optimizati…</text>
          <text class="dd-wm-accent" x="800" y="358" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <line class="dd-rule" x1="40" y1="396" x2="1088" y2="396" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="412" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="424" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="432" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="424" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="432" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-security" x="265" y="424" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="285" y="432" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-focal" x="395" y="424" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="432" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

Interviewers are looking for this shape. They want to see that you can hold a conversation about any part of the stack, and that you can go deep when the problem demands it.

---

## Core Concepts

### Interview Formats

Full-stack interviews typically combine multiple formats. Understanding each format helps you prepare effectively.

#### 1. Take-Home Projects

**What to expect**: Build a small application (4-8 hours) that demonstrates full-stack capability. Common examples include a task management app, a URL shortener, or a simplified social feed.

**What interviewers evaluate**:

- Code organization and architecture decisions
- Data modeling and API design
- Error handling and edge cases
- Testing coverage
- README and documentation quality
- Git history (clean, meaningful commits)

**How to excel**:

```
DO:
├── Use a well-structured project layout
├── Write meaningful tests (not 100% coverage, but thoughtful)
├── Include a clear README with setup instructions
├── Handle errors gracefully on both frontend and backend
├── Use environment variables for configuration
├── Make atomic, descriptive commits
└── Deploy it somewhere (Vercel, Railway, etc.)

DON'T:
├── Over-engineer with unnecessary abstractions
├── Skip error handling to save time
├── Use technologies you are not comfortable discussing
├── Submit without testing the happy path end-to-end
└── Leave TODO comments or dead code
```

#### 2. Live Coding Sessions

**What to expect**: 45-90 minutes building a feature or small application with an interviewer watching. May involve a pre-built codebase you extend.

**What interviewers evaluate**:

- How you break down a problem
- Communication while coding
- Debugging approach
- Code quality under time pressure
- Ability to ask clarifying questions

**How to excel**:

```
1. Clarify requirements BEFORE writing code (2-3 minutes)
2. Outline your approach verbally (2-3 minutes)
3. Start with the data model / API contract
4. Build the simplest working version first
5. Refactor and add features incrementally
6. Talk through your decisions as you make them
```

#### 3. System Design Interviews

**What to expect**: Design a system at a high level. Full-stack system design differs from backend-only design because you need to address the entire user experience.

**What interviewers evaluate**:

- Ability to scope the problem
- Understanding of how frontend and backend interact
- Knowledge of trade-offs (consistency vs availability, latency vs throughput)
- Awareness of operational concerns (monitoring, deployment, failure modes)

**Full-stack system design template**:

```
1. Requirements Clarification (5 min)
   - Functional requirements (what the system does)
   - Non-functional requirements (scale, latency, availability)
   - Constraints (budget, team size, timeline)

2. High-Level Architecture (10 min)
   - Client layer (web, mobile, API consumers)
   - API layer (gateway, load balancer, services)
   - Data layer (databases, caches, queues)
   - External integrations

3. API Design (10 min)
   - Key endpoints
   - Request/response shapes
   - Authentication flow

4. Data Model (10 min)
   - Core entities and relationships
   - Storage technology choices
   - Indexing strategy

5. Deep Dive (15 min)
   - Pick 1-2 areas to go deep on
   - Address scaling challenges
   - Discuss failure modes and recovery

6. Frontend Architecture (5 min)
   - State management approach
   - Data fetching strategy
   - Offline/optimistic updates
   - Rendering strategy (SSR, CSR, ISR)
```

#### 4. Debugging / Troubleshooting Sessions

**What to expect**: Given a buggy application or a production incident scenario, diagnose and fix the problem.

**What interviewers evaluate**:

- Systematic debugging approach
- Ability to read unfamiliar code quickly
- Understanding of how layers interact
- Communication of findings and hypotheses

**Debugging framework**:

```
1. Reproduce the issue
2. Isolate the layer (frontend, API, database, infrastructure)
3. Form a hypothesis
4. Test the hypothesis with minimal changes
5. Fix and verify
6. Consider what monitoring/testing would have caught this
```

---

### What Interviewers Expect at Each Level

#### Junior Full-Stack (0-2 years)

```
Must demonstrate:
├── Can build CRUD applications end-to-end
├── Understands HTTP, REST basics
├── Comfortable with one frontend framework and one backend framework
├── Can write basic SQL queries
├── Understands Git workflow
└── Can debug with browser DevTools and server logs

Nice to have:
├── Testing experience
├── Deployment experience
└── Basic Docker knowledge
```

#### Mid-Level Full-Stack (2-5 years)

```
Must demonstrate:
├── Designs clean APIs with proper error handling
├── Makes informed database choices (SQL vs NoSQL)
├── Implements authentication/authorization properly
├── Writes meaningful tests
├── Understands caching strategies
├── Can optimize performance across the stack
└── Communicates trade-offs clearly

Nice to have:
├── CI/CD pipeline experience
├── System design fundamentals
├── Experience with message queues or real-time systems
└── Mentoring experience
```

#### Senior Full-Stack (5+ years)

```
Must demonstrate:
├── Leads technical design discussions
├── Makes architecture decisions with long-term thinking
├── Considers operational concerns (monitoring, alerting, on-call)
├── Designs for scale, security, and maintainability
├── Mentors and elevates team capability
├── Can navigate ambiguity and make progress without perfect information
└── Understands business context and aligns technical decisions

Nice to have:
├── Experience with distributed systems
├── Cross-team collaboration examples
├── Open-source contributions or technical writing
└── Experience building developer tools or platforms
```

---

## Practical Scenarios

### Scenario 1: "We Need This Feature by Friday"

**Context**: Product manager asks you to add a commenting system to a blog application. The existing stack is React + Node.js + PostgreSQL. You have 4 days.

**How to approach it**:

```
Day 1: Design and Data Model
- Clarify requirements (nested comments? editing? moderation?)
- Design the database schema
- Define the API endpoints
- Set up migrations

Day 2: Backend Implementation
- Build API endpoints with validation
- Add authorization (who can edit/delete?)
- Write integration tests for the API

Day 3: Frontend Implementation
- Build the comment component tree
- Implement optimistic updates
- Handle loading and error states
- Add basic form validation

Day 4: Polish and Deploy
- Manual testing of edge cases
- Add rate limiting
- Review security (XSS in comment content)
- Deploy to staging, then production
```

**What this demonstrates**: Scoping, prioritization, end-to-end execution, and shipping complete features.

### Scenario 2: "The Page Is Slow"

**Context**: Users report that the dashboard page takes 8 seconds to load. You need to diagnose and fix it.

**Systematic approach**:

```
1. Measure first
   - Browser DevTools: Network tab, Performance tab
   - Server-side: Add timing logs to the request handler
   - Database: Check query execution time

2. Common findings and fixes:

   Frontend:
   ├── Bundle too large → Code splitting, lazy loading
   ├── Too many re-renders → Memoization, state restructuring
   ├── Large images → Compression, lazy loading, CDN
   └── Blocking resources → Defer non-critical JS/CSS

   Backend:
   ├── Slow database queries → Add indexes, optimize joins
   ├── N+1 queries → Use eager loading or DataLoader
   ├── No caching → Add Redis cache for expensive computations
   └── Synchronous external calls → Make async or move to background

   Infrastructure:
   ├── No CDN → Add CloudFront/Cloudflare
   ├── Server far from users → Deploy to edge or regional servers
   └── Cold starts → Keep-alive or provisioned concurrency
```

### Scenario 3: "Design a Multi-Tenant SaaS"

**Context**: System design interview. Design a project management tool (like Jira) for multiple organizations.

**Key decisions**:

```
Data Isolation Strategy:
├── Shared database, shared schema (simplest, uses tenant_id column)
├── Shared database, separate schemas (moderate isolation)
└── Separate databases per tenant (strongest isolation, highest cost)

Recommendation for most cases: Shared database with tenant_id
- Add tenant_id to every table
- Enforce tenant isolation at the query layer
- Use Row-Level Security (RLS) in PostgreSQL as a safety net

API Design:
- Tenant identified via subdomain (acme.app.com) or header
- Middleware extracts tenant context
- All queries scoped to tenant automatically

Frontend:
- Tenant-specific theming (logo, colors)
- Role-based UI (admin vs member views)
- Shared component library across tenants
```

---

## Interview Questions

### Q1: "Walk me through how a user request travels through your application."

**Strong answer structure**:

```
1. User clicks a button in the React frontend
2. Frontend makes an HTTP request (fetch/axios)
   - Includes JWT token in Authorization header
   - Sends JSON payload in request body

3. Request hits the load balancer / reverse proxy (Nginx, ALB)
   - TLS termination happens here
   - Routes to appropriate service

4. Application server receives the request
   - Middleware chain executes:
     a. CORS validation
     b. Rate limiting check
     c. JWT verification and user extraction
     d. Request logging
     e. Body parsing and validation

5. Route handler processes the business logic
   - Validates input (Zod, Joi)
   - Calls service layer
   - Service interacts with database via ORM or raw queries

6. Database executes the query
   - Connection pool provides a connection
   - Query is executed (with prepared statements)
   - Results returned to service layer

7. Response flows back
   - Service returns domain objects
   - Controller serializes to API response format
   - Middleware adds response headers (CORS, cache-control)
   - HTTP response sent to client

8. Frontend handles the response
   - Updates local state / cache
   - Re-renders affected components
   - Shows success/error feedback to user
```

### Q2: "How do you decide between building something from scratch vs using a third-party service?"

**Framework for answering**:

```
Build when:
- It is core to your product differentiation
- You need deep customization
- Third-party costs scale poorly with your usage
- You need full control over data (compliance)

Buy/use a service when:
- It is commodity infrastructure (email, payments, auth)
- Time-to-market matters more than customization
- The service has better expertise (Stripe for payments)
- Maintenance burden of building is too high

Example: Authentication
- For a startup MVP: Use Auth0 or Firebase Auth
  - Fast to implement, handles edge cases (MFA, social login)
  - Cost is minimal at low scale
- For a large enterprise: Consider building with Passport.js
  - Full control over user data
  - Custom flows for enterprise SSO
  - Lower cost at scale
```

### Q3: "How do you handle a situation where frontend and backend teams disagree on API design?"

**What they are really asking**: Can you collaborate across domains?

```
Answer approach:
1. Start with the user experience
   - What does the frontend need to render this view efficiently?
   - What data transformations are expensive on the client?

2. Consider backend constraints
   - What is the natural shape of the data in the database?
   - What are the performance implications of reshaping data?

3. Find common ground
   - API contracts defined together (OpenAPI spec)
   - Backend provides efficient data access
   - Frontend can request specific fields (sparse fieldsets or GraphQL)
   - BFF (Backend for Frontend) pattern as a compromise

4. Process improvements
   - Co-design API contracts before implementation
   - Use mock servers to unblock frontend development
   - Review API changes together
```

### Q4: "Describe a time you had to debug an issue that spanned multiple services."

**Use STAR format with technical depth**:

```
Situation: Users reported intermittent 500 errors on checkout page.

Task: Diagnose and fix the issue. Checkout involved 3 services:
- Web frontend (React)
- Order service (Node.js)
- Payment service (Python)

Action:
1. Checked frontend error tracking (Sentry)
   - Errors were "Network Error" - unhelpful
2. Checked order service logs
   - Found timeout errors calling payment service
3. Checked payment service metrics
   - Response times spiked from 200ms to 5s at peak hours
4. Investigated payment service
   - Database connection pool exhausted (max 10 connections)
   - Long-running transactions holding connections
5. Root cause: A recent migration added a new index concurrently,
   which was locking rows during peak traffic

Resolution:
- Increased connection pool size (short-term)
- Scheduled migrations during off-peak hours (process fix)
- Added connection pool monitoring and alerting (prevention)
- Added circuit breaker between order and payment service

Result: Zero checkout errors in the following month.
```

### Q5: "How do you stay current with technology across the full stack?"

```
Practical answer:
- Follow key newsletters (JavaScript Weekly, DB Weekly, DevOps Weekly)
- Read engineering blogs from companies (Netflix, Stripe, Airbnb)
- Build side projects that force learning new tools
- Attend meetups or conferences (1-2 per year)
- Contribute to open source when possible
- Read RFCs and proposals for technologies I use daily

Key insight: Focus on fundamentals that transfer.
- HTTP protocol knowledge applies everywhere
- Database indexing concepts apply to any RDBMS
- Caching patterns are universal
- Security principles do not change with frameworks
```

### Q6: "How would you add a new feature to a legacy codebase you have never seen before?"

```
Step-by-step approach:

1. Understand the existing system (1-2 days)
   - Read the README and architecture docs
   - Run the application locally
   - Trace a request through the codebase
   - Identify testing patterns and coverage

2. Understand the feature requirements
   - Talk to the product owner
   - Identify affected areas of the codebase
   - Map data flow for the new feature

3. Plan the implementation
   - Write a brief technical design document
   - Identify risks and unknowns
   - Get feedback from team members who know the codebase

4. Implement incrementally
   - Start with the data model changes
   - Build and test backend changes
   - Build and test frontend changes
   - Write integration tests

5. Ship safely
   - Deploy behind a feature flag
   - Monitor error rates and performance
   - Roll out gradually
```

---

## Code Examples

### Example 1: Full-Stack Feature - Task List with Real-Time Updates

**Database Schema (PostgreSQL)**:

```sql
CREATE TABLE tasks (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    description TEXT,
    status VARCHAR(20) DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'done')),
    assignee_id UUID REFERENCES users(id),
    created_by UUID NOT NULL REFERENCES users(id),
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_tasks_status ON tasks(status);
CREATE INDEX idx_tasks_assignee ON tasks(assignee_id);
```

**Backend API (Node.js + Express)**:

```typescript
// routes/tasks.ts
import { Router } from 'express';
import { z } from 'zod';
import { pool } from '../db';
import { authenticate } from '../middleware/auth';
import { broadcast } from '../websocket';

const router = Router();

const CreateTaskSchema = z.object({
  title: z.string().min(1).max(255),
  description: z.string().optional(),
  assigneeId: z.string().uuid().optional(),
});

const UpdateTaskSchema = z.object({
  title: z.string().min(1).max(255).optional(),
  description: z.string().optional(),
  status: z.enum(['todo', 'in_progress', 'done']).optional(),
  assigneeId: z.string().uuid().nullable().optional(),
});

// GET /api/tasks?status=todo&page=1&limit=20
router.get('/', authenticate, async (req, res) => {
  try {
    const page = Math.max(1, parseInt(req.query.page as string) || 1);
    const limit = Math.min(
      100,
      Math.max(1, parseInt(req.query.limit as string) || 20)
    );
    const offset = (page - 1) * limit;
    const status = req.query.status as string | undefined;

    const listParams: (string | number)[] = status
      ? [limit, offset, status]
      : [limit, offset];
    const listWhereClause = status ? 'WHERE t.status = $3' : '';
    const countWhereClause = status ? 'WHERE status = $1' : '';

    const [tasksResult, countResult] = await Promise.all([
      pool.query(
        `SELECT t.*, u.name as assignee_name
         FROM tasks t
         LEFT JOIN users u ON t.assignee_id = u.id
         ${listWhereClause}
         ORDER BY t.created_at DESC
         LIMIT $1 OFFSET $2`,
        listParams
      ),
      pool.query(
        `SELECT COUNT(*) FROM tasks ${countWhereClause}`,
        status ? [status] : []
      ),
    ]);

    return res.json({
      success: true,
      data: tasksResult.rows,
      meta: {
        total: parseInt(countResult.rows[0].count),
        page,
        limit,
      },
    });
  } catch (error) {
    console.error('Failed to fetch tasks:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to fetch tasks',
    });
  }
});

// POST /api/tasks
router.post('/', authenticate, async (req, res) => {
  try {
    const input = CreateTaskSchema.parse(req.body);

    const result = await pool.query(
      `INSERT INTO tasks (title, description, assignee_id, created_by)
       VALUES ($1, $2, $3, $4)
       RETURNING *`,
      [
        input.title,
        input.description || null,
        input.assigneeId || null,
        req.user.id,
      ]
    );

    const task = result.rows[0];

    broadcast('task:created', task);

    return res.status(201).json({
      success: true,
      data: task,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: error.errors,
      });
    }
    console.error('Failed to create task:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to create task',
    });
  }
});

// PATCH /api/tasks/:id
router.patch('/:id', authenticate, async (req, res) => {
  try {
    const taskId = z.string().uuid().parse(req.params.id);
    const input = UpdateTaskSchema.parse(req.body);

    const setClauses: string[] = [];
    const params: (string | null)[] = [taskId];
    let paramIndex = 2;

    if (input.title !== undefined) {
      setClauses.push(`title = $${paramIndex++}`);
      params.push(input.title);
    }
    if (input.description !== undefined) {
      setClauses.push(`description = $${paramIndex++}`);
      params.push(input.description);
    }
    if (input.status !== undefined) {
      setClauses.push(`status = $${paramIndex++}`);
      params.push(input.status);
    }
    if (input.assigneeId !== undefined) {
      setClauses.push(`assignee_id = $${paramIndex++}`);
      params.push(input.assigneeId);
    }

    if (setClauses.length === 0) {
      return res.status(400).json({
        success: false,
        error: 'No fields to update',
      });
    }

    setClauses.push('updated_at = NOW()');

    const result = await pool.query(
      `UPDATE tasks SET ${setClauses.join(', ')} WHERE id = $1 RETURNING *`,
      params
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        success: false,
        error: 'Task not found',
      });
    }

    const task = result.rows[0];
    broadcast('task:updated', task);

    return res.json({
      success: true,
      data: task,
    });
  } catch (error) {
    if (error instanceof z.ZodError) {
      return res.status(400).json({
        success: false,
        error: 'Validation failed',
        details: error.errors,
      });
    }
    console.error('Failed to update task:', error);
    return res.status(500).json({
      success: false,
      error: 'Failed to update task',
    });
  }
});

export default router;
```

**Frontend (React + TypeScript)**:

```tsx
// hooks/useTasks.ts
import { useState, useEffect, useCallback } from 'react';

interface Task {
  id: string;
  title: string;
  description: string | null;
  status: 'todo' | 'in_progress' | 'done';
  assignee_name: string | null;
  created_at: string;
}

interface TasksResponse {
  success: boolean;
  data: Task[];
  meta: { total: number; page: number; limit: number };
}

export function useTasks(status?: string) {
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchTasks = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (status) params.set('status', status);

      const response = await fetch(`/api/tasks?${params}`);
      const data: TasksResponse = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to fetch tasks');
      }

      setTasks(data.data);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unknown error');
    } finally {
      setLoading(false);
    }
  }, [status]);

  useEffect(() => {
    fetchTasks();
  }, [fetchTasks]);

  // Listen for real-time updates
  useEffect(() => {
    const ws = new WebSocket(`ws://${window.location.host}/ws`);

    ws.onmessage = (event) => {
      const message = JSON.parse(event.data);

      if (message.type === 'task:created') {
        setTasks((prev) => [message.payload, ...prev]);
      }

      if (message.type === 'task:updated') {
        setTasks((prev) =>
          prev.map((task) =>
            task.id === message.payload.id ? message.payload : task
          )
        );
      }
    };

    return () => ws.close();
  }, []);

  return { tasks, loading, error, refetch: fetchTasks };
}
```

### Example 2: Environment-Aware Configuration

```typescript
// config/index.ts - Server-side configuration pattern
import { z } from 'zod';

const ConfigSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.string().url(),
  REDIS_URL: z.string().url().optional(),
  JWT_SECRET: z.string().min(32),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).default('info'),
});

function loadConfig() {
  const result = ConfigSchema.safeParse(process.env);

  if (!result.success) {
    const missing = result.error.issues
      .map((issue) => `  ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');

    throw new Error(`Invalid configuration:\n${missing}`);
  }

  return result.data;
}

export const config = loadConfig();
```

---

## Quick Reference

### Full-Stack Interview Preparation Checklist

```
Week 1: Foundations
├── [ ] Review HTTP protocol (methods, status codes, headers)
├── [ ] Practice SQL queries (joins, aggregations, subqueries)
├── [ ] Build a CRUD API from scratch
├── [ ] Implement JWT authentication
└── [ ] Review basic system design patterns

Week 2: Depth
├── [ ] Study database indexing and query optimization
├── [ ] Learn caching strategies (application, database, CDN)
├── [ ] Practice API design with proper error handling
├── [ ] Implement WebSocket communication
└── [ ] Review security fundamentals (OWASP Top 10)

Week 3: Breadth
├── [ ] Study Docker and container basics
├── [ ] Review CI/CD pipeline concepts
├── [ ] Practice system design problems
├── [ ] Learn about message queues and async processing
└── [ ] Study monitoring and observability

Week 4: Practice
├── [ ] Complete 2-3 take-home-style projects
├── [ ] Practice explaining your decisions out loud
├── [ ] Do mock system design interviews
├── [ ] Review behavioral question responses (STAR format)
└── [ ] Prepare questions to ask interviewers
```

### Key Phrases That Signal Strong Full-Stack Thinking

```
"It depends on the requirements..."     → Shows you think about context
"The trade-off here is..."              → Shows you weigh options
"From the user's perspective..."         → Shows you think about UX
"For observability, we would need..."    → Shows production awareness
"At this scale, we might need to..."     → Shows you think about growth
"The security concern here is..."        → Shows security awareness
"We could start simple and iterate..."   → Shows pragmatism
```

### Common Mistakes in Full-Stack Interviews

```
1. Going too deep in one area
   Fix: Set a time limit for each topic, then move on

2. Not asking clarifying questions
   Fix: Always start with "What are the requirements?"

3. Jumping to implementation before design
   Fix: Spend 20% of your time planning

4. Ignoring error cases
   Fix: Explicitly discuss "What happens when X fails?"

5. Not mentioning testing
   Fix: Describe your testing strategy for every feature

6. Treating frontend and backend as separate problems
   Fix: Think about the full data flow from user action to database

7. Over-engineering solutions
   Fix: Start with the simplest solution that meets requirements

8. Not discussing deployment and operations
   Fix: Mention how you would deploy, monitor, and maintain
```

### The RAPID Framework for Answering Technical Questions

```
R - Requirements: Clarify what is being asked
A - Approach: Outline your high-level strategy
P - Plan: Break it into concrete steps
I - Implement: Walk through the implementation (or code it)
D - Discussion: Discuss trade-offs, alternatives, and improvements
```

### Technology Comparison Cheat Sheet

```html preview title="Technology Comparison Cheat Sheet"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Technology Comparison Cheat Sheet</title>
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
    <h1>Technology Comparison Cheat Sheet</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 540" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="00-framework-1-1-title 00-framework-1-1-desc">
        <title id="00-framework-1-1-title">Technology Comparison Cheat Sheet</title>
        <desc id="00-framework-1-1-desc">Architecture diagram for Technology Comparison Cheat Sheet illustrating relationships across Rendering - CSR -&gt; Dashboards, internal tools - SSR (Next.js) -&gt; SEO + dynamic - SSG (Astro/Next.js) -&gt; Blogs, marketing - ISR </desc>
        <defs>
          <pattern id="00-framework-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="00-framework-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="00-framework-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="00-framework-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="00-framework-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#00-framework-1-1-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="56" y="52" width="628" height="368" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="68" y="56" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="134" y="65" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">FULL-STACK TECHNOLOGY…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Rendering, Databases, API Styles">
          <rect class="dd-mask" x="72" y="80" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="72" y="80" width="232" height="84" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="80" y="86" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="96" y="95" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="188" y="119" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rendering</text>
          <text class="dd-txt-muted" x="188" y="137" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- CSR -&gt; Dashboards, internal tools ·</text>
          <text class="dd-txt-muted" x="188" y="150" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- SSR (Next.js) -&gt; SEO + dynamic…</text>
          <text class="dd-wm-accent" x="296" y="158" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="72" y="200" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="72" y="200" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="80" y="206" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="98" y="215" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="188" y="239" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Databases</text>
          <text class="dd-txt-muted" x="188" y="257" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- PostgreSQL -&gt; Complex queries,</text>
          <text class="dd-txt-muted" x="188" y="270" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">ACID, JSONB · - MySQL -&gt; Read-heavy…</text>
          <rect class="dd-mask" x="72" y="320" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="72" y="320" width="232" height="84" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="80" y="326" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="96" y="335" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="188" y="359" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Styles</text>
          <text class="dd-txt-muted" x="188" y="377" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- REST -&gt; Standard CRUD · - GraphQL</text>
          <text class="dd-txt-muted" x="188" y="390" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">-&gt; Complex mobile/client views · - g…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Authentication">
          <rect class="dd-mask" x="436" y="200" width="232" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="436" y="200" width="232" height="84" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="444" y="206" width="32" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="460" y="215" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="552" y="239" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Authentication</text>
          <text class="dd-txt-muted" x="552" y="257" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- JWT -&gt; Stateless distributed</text>
          <text class="dd-txt-muted" x="552" y="270" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">systems · - Sessions -&gt; Server-rende…</text>
        </g>
        <line class="dd-rule" x1="40" y1="488" x2="920" y2="488" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="504" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="516" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="524" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="160" y="516" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="524" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-input" x="270" y="516" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="524" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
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
