# Authentication & Authorization

## Overview

Authentication (who are you?) and authorization (what can you do?) are among the most critical aspects of any application. In full-stack interviews, this topic tests your understanding of security fundamentals, protocol design, and practical implementation. Getting auth wrong can lead to data breaches, account takeovers, and regulatory violations. Getting it right means building systems that protect users without creating friction.

Full-stack engineers are uniquely positioned to reason about auth because it spans every layer: how tokens are stored in the browser, how middleware validates requests, how database queries enforce permissions, and how secrets are managed in infrastructure.

---

## Core Concepts

### Authentication vs Authorization

```
Authentication (AuthN):
  "Who are you?"
  ├── Verifying the identity of a user or system
  ├── Happens BEFORE authorization
  ├── Examples: Login form, API key, OAuth token
  └── Result: A verified identity (user ID, service account)

Authorization (AuthZ):
  "What are you allowed to do?"
  ├── Determining permissions for an authenticated identity
  ├── Happens AFTER authentication
  ├── Examples: Role checks, permission lookups, policy evaluation
  └── Result: Allow or deny access to a resource/action
```

### JSON Web Tokens (JWT)

#### JWT Structure

```
A JWT consists of three parts separated by dots:
header.payload.signature

Example token:
eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.
eyJzdWIiOiJ1c2VyXzEyMyIsInJvbGUiOiJhZG1pbiIsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoxNzAwMDAzNjAwfQ.
SflKxwRJSMeKKF2QT4fwpMeJf36POk6yJV_adQssw5c

Decoded:

Header (algorithm and token type):
{
  "alg": "HS256",    // Signing algorithm
  "typ": "JWT"       // Token type
}

Payload (claims):
{
  "sub": "user_123",        // Subject (user ID)
  "role": "admin",          // Custom claim
  "iat": 1700000000,        // Issued at (Unix timestamp)
  "exp": 1700003600,        // Expiration (1 hour later)
  "iss": "myapp.com",       // Issuer
  "aud": "api.myapp.com"    // Audience
}

Signature:
  HMACSHA256(
    base64UrlEncode(header) + "." + base64UrlEncode(payload),
    secret
  )
```

#### Signing Algorithms

```
Symmetric (shared secret):
├── HS256 (HMAC-SHA256)
│   - Same secret for signing and verification
│   - Simple to implement
│   - Secret must be shared between services
│   - Good for: Single service or trusted internal services
└── Key: A random string (at least 256 bits / 32 bytes)

Asymmetric (public/private key pair):
├── RS256 (RSA-SHA256)
│   - Private key signs, public key verifies
│   - Verification possible without the signing secret
│   - Good for: Microservices (only auth service has private key)
│   - Key size: 2048+ bits
├── ES256 (ECDSA-SHA256)
│   - Same concept as RS256 but with elliptic curves
│   - Smaller keys, faster verification
│   - Recommended for new applications
└── Key pair: Generated with openssl or similar tool

Recommendation:
- HS256 for simple apps with a single backend
- RS256 or ES256 for distributed systems
- NEVER use "none" algorithm (no signature)
- ALWAYS validate the algorithm in verification (prevent alg switching attack)
```

#### Access Tokens and Refresh Tokens

```
Access Token:
├── Short-lived (15 minutes to 1 hour)
├── Sent with every API request (Authorization header)
├── Contains user identity and permissions
├── Stateless - no database lookup needed
├── If stolen, exposure is time-limited
└── Format: JWT

Refresh Token:
├── Long-lived (7-30 days)
├── Used only to get new access tokens
├── Stored securely (httpOnly cookie or secure storage)
├── Can be revoked (stored in database)
├── Should be rotated on each use
└── Format: Opaque string (not JWT) stored in database

Flow:
1. User logs in with credentials
2. Server returns access_token + refresh_token
3. Client uses access_token for API calls
4. When access_token expires, client calls /auth/refresh
5. Server validates refresh_token, returns new token pair
6. Old refresh_token is invalidated (rotation)
```

#### Token Rotation

```html preview title="Token Rotation"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Token Rotation</title>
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
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>Token Rotation</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 596" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-authentication-authorization-0-0-title 03-authentication-authorization-0-0-desc">
        <title id="03-authentication-authorization-0-0-title">Token Rotation</title>
        <desc id="03-authentication-authorization-0-0-desc">Architecture diagram for Token Rotation illustrating relationships across Client presents Refresh Token, Is token already marked used = true in refresh_tokens?, 1. Mark token 2 as used = true 2. Issue token 3 in family f</desc>
        <defs>
          <pattern id="03-authentication-authorization-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-authentication-authorization-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-authentication-authorization-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-authentication-authorization-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-authentication-authorization-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-authentication-authorization-0-0-dots)" opacity="0.55"/>
        <rect class="dd-zone" x="216" y="48" width="532" height="480" rx="8" fill="rgba(45,49,66,0.02)" stroke="rgba(45,49,66,0.12)" stroke-width="0.8" stroke-dasharray="5,4"/>
        <rect class="dd-mask" x="228" y="52" width="132" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="294" y="61" fill="#5a6580" font-size="7" font-weight="500" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">REFRESH TOKEN ROTATIO…</text>
        <path class="dd-line-accent" d="M 478,132 V 168 H 482 V 236" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-authentication-authorization-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 446,304 V 332 Q 446,340 438,340 H 356 Q 348,340 348,348 V 424" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-authentication-authorization-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 510,304 V 348 Q 510,356 518,356 H 616 Q 624,356 624,364 V 432" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-authentication-authorization-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 478,132 V 168 H 482 V 236"/>
        <rect class="dd-mask" x="347" y="321" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="397" y="330" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO (VALID UNUSE…</text>
        <rect class="dd-mask" x="517" y="337" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="567" y="346" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES (REUSE OF T…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Client presents Refresh Token">
          <rect class="dd-mask" x="376" y="76" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="376" y="76" width="204" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="478" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client presents Refresh</text>
          <text class="dd-txt-ink" x="478" y="116" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Token</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Is token already marked">
          <rect class="dd-mask" x="376" y="236" width="204" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="376" y="236" width="204" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="384" y="242" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="404" y="251" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="478" y="273" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Is token already marked</text>
          <text class="dd-txt-muted" x="478" y="291" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">used = true in refresh_tokens?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 1. Mark token 2 as used = true, 1. Revoke ALL tokens in family fam_1">
          <rect class="dd-mask" x="232" y="424" width="232" height="88" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="232" y="424" width="232" height="88" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="348" y="450" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. Mark token 2 as used =</text>
          <text class="dd-txt-ink" x="348" y="465" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">true</text>
          <text class="dd-txt-muted" x="348" y="483" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">2. Issue token 3 in family fam_1 · 3.</text>
          <text class="dd-txt-muted" x="348" y="496" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Return new access_token + token 3</text>
          <rect class="dd-mask" x="516" y="432" width="216" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="516" y="432" width="216" height="76" rx="20" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <text class="dd-txt-ink" x="624" y="459" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">1. Revoke ALL tokens in</text>
          <text class="dd-txt-ink" x="624" y="474" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">family fam_1</text>
          <text class="dd-txt-muted" x="624" y="492" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">2. Force user to re-authenticate</text>
        </g>
        <line class="dd-rule" x1="40" y1="544" x2="920" y2="544" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="560" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="572" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="580" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="572" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="580" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="572" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="580" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-security" x="385" y="572" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="405" y="580" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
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

### OAuth 2.0

#### Authorization Code Flow (Web Applications)

```
Best for: Server-side web applications

1. User clicks "Login with Google"
2. App redirects to Google's authorization endpoint:
   GET https://accounts.google.com/o/oauth2/v2/auth
     ?client_id=YOUR_CLIENT_ID
     &redirect_uri=https://yourapp.com/callback
     &response_type=code
     &scope=openid email profile
     &state=random_csrf_token

3. User logs in at Google and grants permission
4. Google redirects to your callback with authorization code:
   GET https://yourapp.com/callback
     ?code=AUTHORIZATION_CODE
     &state=random_csrf_token

5. Your server exchanges code for tokens (server-to-server):
   POST https://oauth2.googleapis.com/token
   {
     "code": "AUTHORIZATION_CODE",
     "client_id": "YOUR_CLIENT_ID",
     "client_secret": "YOUR_CLIENT_SECRET",
     "redirect_uri": "https://yourapp.com/callback",
     "grant_type": "authorization_code"
   }

6. Google returns:
   {
     "access_token": "ya29...",
     "refresh_token": "1//...",
     "id_token": "eyJ...",        // JWT with user info
     "expires_in": 3600,
     "token_type": "Bearer"
   }

7. Your server uses access_token to call Google APIs
8. Your server creates a session for the user

Key security properties:
- Client secret never exposed to the browser
- Authorization code is short-lived (typically 10 minutes)
- Authorization code can only be used once
- State parameter prevents CSRF attacks
```

#### Authorization Code Flow with PKCE (Mobile/SPA)

```
Best for: Single-page applications and mobile apps
(Cannot securely store a client_secret)

PKCE (Proof Key for Code Exchange):

1. Client generates a random code_verifier (43-128 chars)
   code_verifier = "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"

2. Client creates code_challenge from code_verifier
   code_challenge = BASE64URL(SHA256(code_verifier))
   code_challenge = "E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM"

3. Client redirects to authorization endpoint with challenge:
   GET https://auth.example.com/authorize
     ?client_id=YOUR_CLIENT_ID
     &redirect_uri=https://yourapp.com/callback
     &response_type=code
     &scope=openid email
     &state=random_csrf_token
     &code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM
     &code_challenge_method=S256

4. User authenticates and is redirected back with code

5. Client exchanges code for tokens, including the verifier:
   POST https://auth.example.com/token
   {
     "code": "AUTHORIZATION_CODE",
     "client_id": "YOUR_CLIENT_ID",
     "redirect_uri": "https://yourapp.com/callback",
     "grant_type": "authorization_code",
     "code_verifier": "dBjftJeZ4CVP-mB92K27uhbUJU1p1r_wW1gFWFOEjXk"
   }

6. Server verifies: SHA256(code_verifier) === code_challenge
   If match → issue tokens
   If no match → reject (someone intercepted the code)

Why PKCE matters:
- Even if an attacker intercepts the authorization code,
  they cannot exchange it without the code_verifier
- The code_verifier is never sent over the redirect URL
- Prevents authorization code interception attacks
```

#### OAuth 2.0 Grant Types Summary

```
Authorization Code (+ PKCE):
  Use for: Web apps, mobile apps, SPAs
  Security: Highest (code exchange happens server-side)

Client Credentials:
  Use for: Service-to-service (no user involved)
  Flow: Client sends client_id + client_secret, gets access_token
  Example: Backend service calling another backend service

Device Code:
  Use for: Smart TVs, CLI tools, IoT devices (no browser)
  Flow: Device shows code, user enters it on another device

Implicit (DEPRECATED):
  Was for: SPAs before PKCE existed
  Problem: Token in URL fragment (exposed in browser history)
  Use instead: Authorization Code + PKCE

Resource Owner Password (DEPRECATED):
  Was for: Trusted first-party apps
  Problem: App sees user's password directly
  Use instead: Authorization Code + PKCE
```

### Session-Based Authentication

```
How session auth works:

1. User sends credentials (username + password)
2. Server validates credentials
3. Server creates a session record in storage (database/Redis)
4. Server sends session ID as httpOnly cookie
5. Browser automatically includes cookie in subsequent requests
6. Server looks up session by ID to identify user
7. On logout, server deletes the session record

Session storage options:
├── In-memory (development only, lost on restart)
├── Database (PostgreSQL, MySQL)
│   - Durable, queryable
│   - Slightly slower than Redis
├── Redis (production recommended)
│   - Fast, supports TTL natively
│   - Built-in expiration for session cleanup
└── File system (not recommended for production)

Session vs JWT comparison:

Session-based:
├── Stateful (server stores session data)
├── Easy to revoke (delete from storage)
├── Cookie-based (browser handles it)
├── Works well with server-rendered apps
├── Requires session storage (database/Redis)
└── Not ideal for mobile apps or microservices

JWT-based:
├── Stateless (no server-side storage needed)
├── Hard to revoke (must use blocklist)
├── Header-based (client manages token)
├── Works well with SPAs and mobile apps
├── Scales easily (no shared session store)
└── Token size can be large with many claims
```

### Password Hashing

```
NEVER store passwords in plain text.
NEVER use MD5 or SHA-256 for passwords (too fast to brute force).
ALWAYS use a password-specific hashing algorithm.

Recommended algorithms (in order of preference):

1. Argon2id (best choice for new applications)
   - Memory-hard (resistant to GPU/ASIC attacks)
   - Winner of the Password Hashing Competition (2015)
   - Configurable: memory, iterations, parallelism
   - Parameters: memory=64MB, iterations=3, parallelism=4

2. bcrypt (widely supported, proven)
   - CPU-hard (configurable cost factor)
   - Built-in salt
   - Cost factor 12 is standard (adjust based on hardware)
   - Maximum password length: 72 bytes

3. scrypt (memory-hard alternative)
   - Memory-hard like Argon2
   - Older, less configurable
   - Still secure if properly configured

Key properties:
├── Salt: Random bytes prepended to password before hashing
│   - Prevents rainbow table attacks
│   - Each password gets a unique salt
│   - Salt is stored alongside the hash
├── Work factor: Adjustable computation cost
│   - Increase as hardware gets faster
│   - Target: ~250ms to hash on your server
│   - Too fast → brute force is easy
│   - Too slow → DoS by repeated login attempts
└── Hash comparison: Use constant-time comparison
    - Prevents timing attacks
```

### Role-Based Access Control (RBAC) vs Attribute-Based Access Control (ABAC)

```html preview title="Role-Based Access Control (RBAC) vs Attribute-Based Access"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Role-Based Access Control (RBAC) vs Attribute-Based Access</title>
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
    svg { width: 100%; min-width: 988px; display: block; }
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
    <p class="eyebrow">Data Model · Backend Cloud</p>
    <h1>Role-Based Access Control (RBAC) vs Attribute-Based Access</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 988 472" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-authentication-authorization-1-1-title 03-authentication-authorization-1-1-desc">
        <title id="03-authentication-authorization-1-1-title">Role-Based Access Control (RBAC) vs Attribute-Based Access</title>
        <desc id="03-authentication-authorization-1-1-desc">Data Model diagram for Role-Based Access Control (RBAC) vs Attribute-Based Access illustrating relationships across users, user_roles, roles, role_perms and 1 related components.</desc>
        <defs>
          <pattern id="03-authentication-authorization-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-authentication-authorization-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-authentication-authorization-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-authentication-authorization-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-authentication-authorization-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-authentication-authorization-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 160,160 V 192 Q 160,200 168,200 H 338 Q 346,200 346,208 V 292" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#03-authentication-authorization-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 398,160 V 212 Q 398,216 402,216 H 402 Q 406,216 406,220 V 292" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#03-authentication-authorization-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 494,160 V 224 Q 494,232 502,232 H 570 Q 578,232 578,240 V 292" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#03-authentication-authorization-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 780,180 V 240 Q 780,248 772,248 H 646 Q 638,248 638,256 V 292" fill="none" stroke="#4f5d75" stroke-width="1.1" marker-end="url(#03-authentication-authorization-1-1-arrow)"/>
        <rect class="dd-mask" x="233" y="181" width="40" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="253" y="190" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· HAS</text>
        <rect class="dd-mask" x="414" y="248" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="456" y="257" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· ASSIGNED_TO</text>
        <rect class="dd-mask" x="508" y="213" width="56" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="536" y="222" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· GRANTS</text>
        <rect class="dd-mask" x="667" y="229" width="84" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-muted" x="709" y="238" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">· INCLUDED_IN</text>
        <rect class="dd-mask" x="64" y="64" width="192" height="96" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="64" y="64" width="192" height="96" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="64" y1="108" x2="256" y2="108" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="76" y="79" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="76" y="98" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">users</text>
        <text class="dd-txt-ink" x="76" y="124" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID id PK</text>
        <text class="dd-txt-ink" x="76" y="142" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <rect class="dd-mask" x="280" y="292" width="192" height="96" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="280" y="292" width="192" height="96" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <line class="dd-rule" x1="280" y1="336" x2="472" y2="336" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-accent" x="292" y="307" fill="#bf4520" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY · ROOT</text>
        <text class="dd-txt-ink" x="292" y="326" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">user_roles</text>
        <text class="dd-txt-ink" x="292" y="352" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID user_id FK</text>
        <text class="dd-txt-ink" x="292" y="370" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID role_id FK</text>
        <rect class="dd-mask" x="296" y="64" width="300" height="96" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="296" y="64" width="300" height="96" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="296" y1="108" x2="596" y2="108" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="308" y="79" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="308" y="98" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">roles</text>
        <text class="dd-txt-ink" x="308" y="124" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID id PK</text>
        <text class="dd-txt-ink" x="308" y="142" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name &quot;super_admin &gt; admin &gt; editor &gt; vie…</text>
        <rect class="dd-mask" x="512" y="292" width="192" height="96" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="512" y="292" width="192" height="96" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="512" y1="336" x2="704" y2="336" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="524" y="307" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="524" y="326" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">role_perms</text>
        <text class="dd-txt-ink" x="524" y="352" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID role_id FK</text>
        <text class="dd-txt-ink" x="524" y="370" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID perm_id FK</text>
        <rect class="dd-mask" x="636" y="48" width="288" height="132" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="636" y="48" width="288" height="132" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <line class="dd-rule" x1="636" y1="92" x2="924" y2="92" stroke="rgba(45,49,66,0.12)" stroke-width="1"/>
        <text class="dd-txt-muted" x="648" y="63" fill="#4f5d75" font-size="7.5" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.12em">ENTITY</text>
        <text class="dd-txt-ink" x="648" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif">permissions</text>
        <text class="dd-txt-ink" x="648" y="108" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">UUID id PK</text>
        <text class="dd-txt-ink" x="648" y="126" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR name</text>
        <text class="dd-txt-ink" x="648" y="144" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR resource</text>
        <text class="dd-txt-ink" x="648" y="162" fill="#2d3142" font-size="9" font-family="'Geist Mono', ui-monospace, monospace">VARCHAR action &quot;create, read, update, delete&quot;</text>
        <line class="dd-rule" x1="40" y1="420" x2="948" y2="420" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="436" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="446" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="454" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Aggregate root</text>
        <rect class="dd-box-backend" x="196" y="446" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="216" y="454" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Related entity</text>
      </svg>
    </div>
  </div>
</body>
</html>
```

```html preview title="Role-Based Access Control (RBAC) vs Attribute-Based Access"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Role-Based Access Control (RBAC) vs Attribute-Based Access</title>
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
    <h1>Role-Based Access Control (RBAC) vs Attribute-Based Access</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-authentication-authorization-2-2-title 03-authentication-authorization-2-2-desc">
        <title id="03-authentication-authorization-2-2-title">Role-Based Access Control (RBAC) vs Attribute-Based Access</title>
        <desc id="03-authentication-authorization-2-2-desc">Architecture diagram for Role-Based Access Control (RBAC) vs Attribute-Based Access illustrating relationships across RBAC (Role-Based Access Control) - Users -&gt; Roles -&gt; Permissions - Hierarchical: super_admin -&gt; admin </desc>
        <defs>
          <pattern id="03-authentication-authorization-2-2-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-authentication-authorization-2-2-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-authentication-authorization-2-2-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-authentication-authorization-2-2-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-authentication-authorization-2-2-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-authentication-authorization-2-2-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 280,146 H 300 V 150 H 372" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-authentication-authorization-2-2-arrow-accent)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 280,146 H 300 V 150 H 372"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: RBAC (Role-Based Access Control)">
          <rect class="dd-mask" x="48" y="96" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="48" y="96" width="232" height="100" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="56" y="102" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="72" y="111" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="164" y="135" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">RBAC (Role-Based Access</text>
          <text class="dd-txt-ink" x="164" y="150" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Control)</text>
          <text class="dd-txt-muted" x="164" y="168" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Users -&gt; Roles -&gt; Permissions · -</text>
          <text class="dd-txt-muted" x="164" y="181" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Hierarchical: super_admin -&gt; admin…</text>
          <text class="dd-wm-accent" x="272" y="190" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: ABAC (Attribute-Based Access Control)">
          <rect class="dd-mask" x="372" y="96" width="232" height="100" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="372" y="96" width="232" height="100" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="380" y="102" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="396" y="111" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="488" y="135" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ABAC (Attribute-Based Access</text>
          <text class="dd-txt-ink" x="488" y="150" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Control)</text>
          <text class="dd-txt-muted" x="488" y="168" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">- Evaluates user, resource, action,</text>
          <text class="dd-txt-muted" x="488" y="181" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">environment attributes · - Engines…</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="920" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-input" x="160" y="340" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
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

### Multi-Factor Authentication (MFA)

```
Factor types:
├── Something you know: Password, PIN
├── Something you have: Phone (TOTP), hardware key (WebAuthn/FIDO2)
└── Something you are: Fingerprint, face recognition

TOTP (Time-based One-Time Password):
  1. User enables MFA
  2. Server generates a secret key
  3. Secret is shared via QR code (scanned by authenticator app)
  4. App generates 6-digit codes that change every 30 seconds
  5. On login, user enters code from app
  6. Server generates the expected code and compares

  Code generation:
  TOTP = TRUNCATE(HMAC-SHA1(secret, floor(time / 30)))
  - Same algorithm in both server and authenticator app
  - Time must be approximately synchronized
  - Allow ±1 time step for clock drift

WebAuthn / FIDO2 (phishing-resistant):
  1. User registers a hardware key or platform authenticator
  2. Device generates a public/private key pair
  3. Public key stored on server, private key stays on device
  4. On login, server sends a challenge
  5. Device signs challenge with private key
  6. Server verifies signature with stored public key

  Why it is phishing-resistant:
  - Key is bound to the domain (origin)
  - A phishing site on a different domain cannot trigger the key
  - No shared secret that can be intercepted

Recovery codes:
  - Generate 8-10 one-time use codes when MFA is enabled
  - Store hashed (like passwords)
  - User stores these safely as backup
  - Each code can only be used once
```

### API Key Authentication

```
Use cases:
├── Service-to-service communication
├── Public APIs (with rate limiting)
├── CI/CD pipelines
├── Third-party integrations
└── NOT for user authentication (no identity context)

Implementation:

Key generation:
  - Use cryptographically random bytes (32+ bytes)
  - Prefix with a type identifier: sk_live_abc123... (secret key)
  - Store the hash of the key, not the key itself
  - Only show the full key once (at creation time)
  - Provide a key prefix for identification: sk_live_abc1****

Storage:
  CREATE TABLE api_keys (
      id UUID PRIMARY KEY,
      name VARCHAR(255) NOT NULL,       -- Human-readable label
      key_prefix VARCHAR(10) NOT NULL,  -- First 8 chars for lookup
      key_hash VARCHAR(255) NOT NULL,   -- SHA-256 of full key
      user_id UUID REFERENCES users(id),
      scopes TEXT[],                    -- Allowed permissions
      last_used_at TIMESTAMPTZ,
      expires_at TIMESTAMPTZ,
      created_at TIMESTAMPTZ DEFAULT NOW()
  );

Validation middleware:
  1. Extract key from Authorization header (Bearer) or X-API-Key header
  2. Extract prefix from key
  3. Look up key_hash by prefix
  4. Compare SHA-256(provided_key) with stored key_hash
  5. Check expiration
  6. Check scopes against requested action
  7. Update last_used_at

Security practices:
  - Rotate keys periodically
  - Support multiple active keys (for zero-downtime rotation)
  - Log key usage for auditing
  - Set expiration dates
  - Scope keys to minimum required permissions
  - Never send keys in URLs (use headers)
```

---

## Practical Scenarios

### Scenario 1: Implementing Authentication for a New Application

```
Stack: React SPA + Node.js API + PostgreSQL

Step 1: Registration
  POST /api/auth/register
  {
    "email": "user@example.com",
    "password": "SecureP@ss123",
    "name": "John Doe"
  }

  Server:
  1. Validate input (email format, password strength)
  2. Check if email already exists
  3. Hash password with Argon2id
  4. Create user in database
  5. Send verification email (optional)
  6. Return success (do NOT auto-login)

Step 2: Login
  POST /api/auth/login
  {
    "email": "user@example.com",
    "password": "SecureP@ss123"
  }

  Server:
  1. Find user by email
  2. Compare password hash
  3. Generate access token (JWT, 15 min)
  4. Generate refresh token (opaque, 7 days)
  5. Store refresh token hash in database
  6. Return tokens

Step 3: Token storage (frontend)
  Access token:  In-memory variable (not localStorage)
  Refresh token: httpOnly, secure, sameSite cookie

  Why not localStorage for access tokens:
  - Accessible to any JavaScript on the page
  - Vulnerable to XSS attacks
  - If attacker injects script, they can steal the token

  Why httpOnly cookie for refresh token:
  - Not accessible to JavaScript
  - Automatically sent with requests
  - Protected from XSS
  - sameSite=strict prevents CSRF

Step 4: Authenticated requests
  Client sends: Authorization: Bearer <access_token>
  Server middleware validates JWT and extracts user

Step 5: Token refresh
  POST /api/auth/refresh
  Cookie: refresh_token=<token>

  Server:
  1. Extract refresh token from cookie
  2. Look up token hash in database
  3. Verify token is valid and not expired
  4. Generate new access + refresh token pair
  5. Invalidate old refresh token
  6. Return new tokens

Step 6: Logout
  POST /api/auth/logout
  Server: Delete refresh token from database
  Client: Clear in-memory access token
```

### Scenario 2: Adding OAuth Social Login

```
Adding "Login with GitHub" to an existing email/password system:

Database changes:
  CREATE TABLE oauth_accounts (
      id UUID PRIMARY KEY,
      user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      provider VARCHAR(50) NOT NULL,       -- 'github', 'google'
      provider_user_id VARCHAR(255) NOT NULL,
      access_token TEXT,
      refresh_token TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW(),
      UNIQUE(provider, provider_user_id)
  );

Login flow:
  1. User clicks "Login with GitHub"
  2. Redirect to GitHub authorization URL
  3. User authorizes your app on GitHub
  4. GitHub redirects to callback with code
  5. Server exchanges code for GitHub access token
  6. Server fetches user profile from GitHub API
  7. Server checks: Does an oauth_account exist for this GitHub user?

  If YES (returning user):
    - Load the linked user account
    - Generate access + refresh tokens
    - Return tokens

  If NO (new user via OAuth):
    - Check if email matches an existing user
      If YES:
        - Link OAuth account to existing user
        - Generate tokens
      If NO:
        - Create new user account
        - Create linked OAuth account
        - Generate tokens

Account linking edge case:
  User registered with email, later tries "Login with GitHub"
  using the same email:
  - Do NOT auto-link (security risk: email could be unverified)
  - Prompt user to log in with password first, then link GitHub
  - Or: Send a verification email to confirm ownership
```

### Scenario 3: Implementing RBAC Middleware

```typescript
// Database schema
// roles: id, name (admin, manager, member)
// permissions: id, resource, action (posts:create, posts:read, etc.)
// role_permissions: role_id, permission_id
// user_roles: user_id, role_id, organization_id

// Middleware pattern
import { Request, Response, NextFunction } from 'express';

interface AuthenticatedRequest extends Request {
  user: {
    id: string;
    roles: string[];
    permissions: string[];
  };
}

// Load user permissions once per request
async function loadPermissions(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
) {
  try {
    const permissions = await db.query(
      `
      SELECT DISTINCT p.resource, p.action
      FROM permissions p
      JOIN role_permissions rp ON p.id = rp.permission_id
      JOIN user_roles ur ON rp.role_id = ur.role_id
      WHERE ur.user_id = $1
    `,
      [req.user.id]
    );

    req.user.permissions = permissions.rows.map(
      (p: { resource: string; action: string }) => `${p.resource}:${p.action}`
    );

    next();
  } catch (error) {
    next(error);
  }
}

// Authorization middleware factory
function requirePermission(resource: string, action: string) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    const required = `${resource}:${action}`;
    const hasPermission = req.user.permissions.includes(required);

    if (!hasPermission) {
      return res.status(403).json({
        success: false,
        error: {
          code: 'FORBIDDEN',
          message: `You do not have permission to ${action} ${resource}`,
        },
      });
    }

    next();
  };
}

// Resource ownership check
function requireOwnership(
  getResourceUserId: (req: Request) => Promise<string | null>
) {
  return async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
  ) => {
    try {
      // Admins bypass ownership check
      if (req.user.permissions.includes('admin:all')) {
        return next();
      }

      const resourceUserId = await getResourceUserId(req);

      if (resourceUserId !== req.user.id) {
        return res.status(403).json({
          success: false,
          error: {
            code: 'FORBIDDEN',
            message: 'You can only modify your own resources',
          },
        });
      }

      next();
    } catch (error) {
      next(error);
    }
  };
}

// Usage in routes
router.get(
  '/posts',
  authenticate,
  loadPermissions,
  requirePermission('posts', 'read'),
  listPosts
);

router.post(
  '/posts',
  authenticate,
  loadPermissions,
  requirePermission('posts', 'create'),
  createPost
);

router.patch(
  '/posts/:id',
  authenticate,
  loadPermissions,
  requirePermission('posts', 'update'),
  requireOwnership(async (req) => {
    const post = await db.query('SELECT user_id FROM posts WHERE id = $1', [
      req.params.id,
    ]);
    return post.rows[0]?.user_id || null;
  }),
  updatePost
);

router.delete(
  '/posts/:id',
  authenticate,
  loadPermissions,
  requirePermission('posts', 'delete'),
  deletePost
);
```

---

## Interview Questions

### Q1: "Explain how JWT authentication works and its trade-offs."

```
How it works:
1. User provides credentials (email + password)
2. Server verifies credentials against database
3. Server creates a JWT with user claims (id, role, exp)
4. Server signs the JWT with a secret key
5. Server returns the JWT to the client
6. Client includes JWT in Authorization header for subsequent requests
7. Server verifies the signature and extracts claims
8. No database lookup needed for authentication

Trade-offs:

Advantages:
├── Stateless: No server-side session storage needed
├── Scalable: Any server can verify the token (no shared state)
├── Cross-domain: Works easily across different origins
├── Mobile-friendly: No cookie dependency
├── Self-contained: Carries its own user data
└── Microservice-friendly: Services can verify independently

Disadvantages:
├── Cannot be revoked easily
│   - Once issued, valid until expiration
│   - Must use a blocklist (negates stateless benefit)
│   - Mitigation: Short expiration + refresh tokens
├── Token size
│   - Larger than session ID (~1KB vs ~32 bytes)
│   - Sent with every request (bandwidth overhead)
├── Sensitive data exposure
│   - Payload is base64-encoded, NOT encrypted
│   - Anyone can decode and read the claims
│   - Never store secrets in JWT payload
├── Clock synchronization
│   - Expiration depends on server time
│   - Clock skew can cause premature rejection
└── Complexity
    - Refresh token rotation adds implementation complexity
    - Need to handle token storage securely on client

When I would choose JWT:
- SPAs and mobile apps
- Microservice architectures
- APIs consumed by third parties

When I would choose sessions:
- Server-rendered applications (Next.js, Rails)
- When instant revocation is required
- Simple monolithic applications
```

### Q2: "How do you securely store passwords?"

```
Answer structure:

1. Use a purpose-built hashing algorithm
   - Argon2id (recommended) or bcrypt (widely supported)
   - NOT MD5, SHA-256, or any general-purpose hash

2. Why these specific algorithms?
   - They are intentionally slow (configurable work factor)
   - They include a random salt automatically
   - They are resistant to GPU/ASIC acceleration (Argon2)

3. Implementation example (Node.js with Argon2):
   import { hash, verify } from 'argon2';

   // Registration
   const passwordHash = await hash(password, {
     type: 2,          // argon2id
     memoryCost: 65536, // 64MB
     timeCost: 3,       // 3 iterations
     parallelism: 4,    // 4 threads
   });
   // Store passwordHash in database

   // Login
   const isValid = await verify(storedHash, providedPassword);

4. Additional security measures:
   - Enforce minimum password length (8+ characters)
   - Check against known breached passwords (Have I Been Pwned API)
   - Rate limit login attempts (5 per minute per IP/account)
   - Lock account after repeated failures (with unlock mechanism)
   - Do not reveal whether email or password is wrong
     ("Invalid credentials" instead of "User not found")

5. Password reset flow:
   - Generate a cryptographically random token
   - Store the hash of the token (not the token itself)
   - Send token via email (HTTPS link)
   - Token expires in 1 hour
   - Invalidate all sessions on password change
```

### Q3: "What is the difference between OAuth and OpenID Connect?"

```
OAuth 2.0:
  Purpose: Authorization (delegated access to resources)
  Question it answers: "Can this app access my Google Drive files?"

  - Designed for granting limited access to resources
  - Returns an access_token for API calls
  - Does NOT provide user identity information
  - The access_token is opaque to the client

OpenID Connect (OIDC):
  Purpose: Authentication (verify user identity)
  Question it answers: "Who is this user?"

  - Built ON TOP of OAuth 2.0
  - Adds an id_token (JWT with user info)
  - Defines standard claims (sub, name, email, picture)
  - Provides a /userinfo endpoint
  - Standardizes the login flow

Relationship:
  OIDC = OAuth 2.0 + Identity Layer

  OAuth 2.0 alone:
    → "Here is an access token to call my API"
    → You do not know WHO the user is

  OIDC:
    → "Here is an id_token proving this is john@example.com"
    → AND an access_token to call APIs on their behalf

In practice:
  When you implement "Login with Google":
  - You are using OIDC (getting user identity)
  - You are also using OAuth 2.0 (getting access to Google APIs)
  - The scope "openid email profile" triggers OIDC
  - Without "openid" scope, you only get OAuth 2.0
```

### Q4: "How would you implement authorization for a multi-tenant application?"

```
Requirements:
- Users belong to organizations (tenants)
- Users have different roles in different organizations
- Users must only see data from their organization
- Some users are members of multiple organizations

Database design:
  users: id, email, name
  organizations: id, name, slug
  memberships: user_id, org_id, role (owner, admin, member, viewer)

Authorization layers:

Layer 1: Authentication middleware
  - Verify JWT, extract user ID

Layer 2: Organization context
  - Determine current organization from:
    - Subdomain: acme.app.com → org = "acme"
    - Header: X-Organization-Id
    - URL parameter: /orgs/acme/...
  - Verify user is a member of this organization

Layer 3: Role-based checks
  - Check user's role within the current organization
  - Apply permission rules based on role

Layer 4: Database-level enforcement (defense in depth)
  - Row-Level Security in PostgreSQL
  - All queries automatically scoped to current org

Implementation:

  async function orgMiddleware(req, res, next) {
    const orgSlug = req.headers['x-organization'] || req.subdomains[0];

    const membership = await db.query(
      `SELECT m.role, o.id as org_id
       FROM memberships m
       JOIN organizations o ON m.org_id = o.id
       WHERE m.user_id = $1 AND o.slug = $2`,
      [req.user.id, orgSlug]
    );

    if (membership.rows.length === 0) {
      return res.status(403).json({
        success: false,
        error: { code: 'NOT_A_MEMBER', message: 'Not a member of this organization' },
      });
    }

    req.org = {
      id: membership.rows[0].org_id,
      role: membership.rows[0].role,
    };

    next();
  }

  // Run tenant-scoped queries inside an explicit transaction on a single pooled
  // client so `set_config(..., true)` (transaction-local) applies to every query
  // and cannot leak across pooled connections or vanish in auto-commit mode:
  async function withOrgRls<T>(
    orgId: string,
    fn: (client: PoolClient) => Promise<T>
  ): Promise<T> {
    const client = await db.connect();
    try {
      await client.query('BEGIN');
      await client.query("SELECT set_config('app.org_id', $1, true)", [orgId]);
      const result = await fn(client);
      await client.query('COMMIT');
      return result;
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }
```

### Q5: "Explain CSRF attacks and how to prevent them."

```
CSRF (Cross-Site Request Forgery):
  Attacker tricks a user's browser into making an unwanted request
  to a site where the user is authenticated.

How it works:
  1. User is logged into bank.com (has session cookie)
  2. User visits evil.com
  3. evil.com contains:
     <form action="https://bank.com/transfer" method="POST">
       <input type="hidden" name="to" value="attacker" />
       <input type="hidden" name="amount" value="10000" />
     </form>
     <script>document.forms[0].submit();</script>
  4. Browser sends the form to bank.com WITH the session cookie
  5. Bank processes the transfer because the cookie is valid

Prevention methods:

1. CSRF tokens (traditional server-rendered apps):
   - Server generates a random token per session/request
   - Token embedded in forms as hidden field
   - Server validates token on submission
   - Attacker cannot read the token from another origin

2. SameSite cookies (modern approach):
   Set-Cookie: session=abc123; SameSite=Strict; Secure; HttpOnly
   - Strict: Cookie not sent on ANY cross-site request
   - Lax: Cookie sent on top-level navigations (GET) but not POST
   - None: Cookie always sent (requires Secure flag)
   Recommendation: Use SameSite=Lax as minimum

3. Custom request headers (for APIs):
   - Require a custom header (X-Requested-With: XMLHttpRequest)
   - Browsers do not add custom headers to form submissions
   - CORS prevents other origins from adding custom headers
   - Simple but effective for API-only backends

4. Double-submit cookie pattern:
   - Set a random value in both a cookie AND a header/body
   - Server compares the two values
   - Attacker can trigger the cookie but cannot read it
     (same-origin policy) so cannot include it in the header

Recommendation for SPAs:
  - Use SameSite=Strict cookies for auth
  - Send a CSRF token in a custom header
  - Validate Origin and Referer headers on the server
```

### Q6: "How do you handle authentication in a microservices architecture?"

```html preview title="Q6: 'How do you handle authentication in a microservices a"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Q6: &#x27;How do you handle authentication in a microservices a</title>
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
      max-width: 1032px;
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
    svg { display: block; width: 100%; min-width: 1032px; }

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
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>Q6: &#x27;How do you handle authentication in a microservices a</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1032 512" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="03-authentication-authorization-3-3-title 03-authentication-authorization-3-3-desc">
        <title id="03-authentication-authorization-3-3-title">Q6: &#x27;How do you handle authentication in a microservices a</title>
        <desc id="03-authentication-authorization-3-3-desc">Architecture diagram for Q6: &quot;How do you handle authentication in a microservices a illustrating relationships across Client, API Gateway (Verifies JWT &amp; attaches X-User-Id), Service A (trusts gateway), Service B (trusts</desc>
        <defs>
          <pattern id="03-authentication-authorization-3-3-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="03-authentication-authorization-3-3-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="03-authentication-authorization-3-3-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="03-authentication-authorization-3-3-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="03-authentication-authorization-3-3-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#03-authentication-authorization-3-3-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 224,160 H 257 Q 260,160 260,163 V 163 Q 260,166 263,166 H 364" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#03-authentication-authorization-3-3-arrow-accent)"/>
        <path class="dd-line-muted" d="M 596,155 H 624 Q 632,155 632,147 V 120 Q 632,112 640,112 H 752" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-authentication-authorization-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 596,177 H 640 Q 648,177 648,185 V 204 Q 648,212 656,212 H 752" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-authentication-authorization-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 224,255 H 268 Q 276,255 276,263 V 266 Q 276,274 284,274 H 380" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-authentication-authorization-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 224,277 H 284 Q 292,277 292,285 V 368 Q 292,376 300,376 H 656 Q 664,376 664,368 V 337 Q 664,329 672,329 H 764" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-authentication-authorization-3-3-arrow)"/>
        <path class="dd-line-muted" d="M 580,270 H 672 Q 680,270 680,278 V 299 Q 680,307 688,307 H 764" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#03-authentication-authorization-3-3-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 224,160 H 257 Q 260,160 260,163 V 163 Q 260,166 263,166 H 364"/>
        <rect class="dd-mask" x="592" y="251" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="642" y="260" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">3. MTLS / SERVI…</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Client, Client">
          <rect class="dd-mask" x="72" y="128" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="72" y="128" width="152" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="80" y="134" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="96" y="143" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="148" y="171" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client</text>
          <rect class="dd-mask" x="72" y="228" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="72" y="228" width="152" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="80" y="234" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="96" y="243" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="148" y="277" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Client</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: API Gateway, Service A">
          <rect class="dd-mask" x="364" y="128" width="232" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="364" y="128" width="232" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="372" y="134" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="388" y="143" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="480" y="169" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Gateway</text>
          <text class="dd-txt-muted" x="480" y="187" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Verifies JWT &amp; attaches X-User-Id)</text>
          <text class="dd-wm-accent" x="588" y="198" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="380" y="240" width="200" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="380" y="240" width="200" height="68" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="388" y="246" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="404" y="255" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="480" y="277" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Service A</text>
          <text class="dd-txt-muted" x="480" y="295" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Verifies JWT via public key)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Service A (trusts gateway), Service B (trusts gateway), Service B">
          <rect class="dd-mask" x="752" y="80" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="752" y="80" width="224" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="760" y="86" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="776" y="95" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="864" y="123" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Service A (trusts gateway)</text>
          <rect class="dd-mask" x="752" y="180" width="224" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="752" y="180" width="224" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="760" y="186" width="32" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="776" y="195" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EDGE</text>
          <text class="dd-txt-ink" x="864" y="223" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Service B (trusts gateway)</text>
          <rect class="dd-mask" x="764" y="280" width="200" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-security" x="764" y="280" width="200" height="76" rx="6" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
          <rect class="dd-tag-focal" x="772" y="286" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="788" y="295" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
          <text class="dd-txt-ink" x="864" y="321" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Service B</text>
          <text class="dd-txt-muted" x="864" y="339" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Verifies JWT via public key)</text>
        </g>
        <line class="dd-rule" x1="40" y1="460" x2="992" y2="460" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="476" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="488" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="496" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="488" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="496" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-security" x="270" y="488" width="14" height="10" rx="2" fill="rgba(191,69,32,0.05)" stroke="rgba(191,69,32,0.50)" stroke-width="1" stroke-dasharray="4,4"/>
        <text class="dd-txt-muted" x="290" y="496" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Security / policy</text>
        <rect class="dd-box-backend" x="400" y="488" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="420" y="496" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

### Q7: "What security headers should every web application set?"

```
Essential security headers:

1. Content-Security-Policy (CSP):
   Content-Security-Policy: default-src 'self'; script-src 'self';
     style-src 'self' 'unsafe-inline'; img-src 'self' https:;
     connect-src 'self' https://api.example.com;
   - Prevents XSS by controlling which resources can load
   - Start with report-only mode, then enforce

2. Strict-Transport-Security (HSTS):
   Strict-Transport-Security: max-age=31536000; includeSubDomains; preload
   - Forces HTTPS for all future requests
   - Prevents SSL stripping attacks

3. X-Content-Type-Options:
   X-Content-Type-Options: nosniff
   - Prevents MIME type sniffing
   - Browser respects declared Content-Type

4. X-Frame-Options:
   X-Frame-Options: DENY
   - Prevents clickjacking (page cannot be embedded in iframe)
   - Modern alternative: frame-ancestors in CSP

5. Referrer-Policy:
   Referrer-Policy: strict-origin-when-cross-origin
   - Controls how much referrer info is sent
   - Prevents leaking URLs with sensitive data

6. Permissions-Policy:
   Permissions-Policy: camera=(), microphone=(), geolocation=()
   - Disables browser features you do not use
   - Reduces attack surface

7. X-XSS-Protection (legacy, but still set it):
   X-XSS-Protection: 0
   - Disabled because it can introduce vulnerabilities
   - CSP is the modern replacement

Implementation with Helmet.js (Express):
  import helmet from 'helmet';
  app.use(helmet());
  // Sets all recommended headers with sane defaults
```

### Q8: "How would you implement a password reset flow securely?"

```
Secure password reset flow:

1. User requests reset:
   POST /api/auth/forgot-password
   { "email": "user@example.com" }

   Server:
   a. Find user by email (do NOT reveal if email exists)
   b. Generate a cryptographically random token (32 bytes)
   c. Hash the token and store it with expiration:
      INSERT INTO password_resets (user_id, token_hash, expires_at)
      VALUES ($1, $2, NOW() + INTERVAL '1 hour')
   d. Send email with reset link:
      https://app.com/reset-password?token=<raw_token>
   e. ALWAYS return success (even if email not found)
      "If an account exists with that email, we sent a reset link."

2. User clicks reset link:
   GET /reset-password?token=<raw_token>
   Frontend shows a new password form

3. User submits new password:
   POST /api/auth/reset-password
   { "token": "<raw_token>", "password": "NewSecureP@ss" }

   Server:
   a. Hash the provided token
   b. Look up the hash in password_resets table
   c. Check if expired
   d. Validate new password (length, complexity)
   e. Hash new password with Argon2id
   f. Update user's password
   g. Delete the reset token
   h. Invalidate all existing sessions for this user
   i. Send confirmation email
   j. Return success

Security considerations:
├── Token is single-use (deleted after use)
├── Token expires (1 hour maximum)
├── Store hash of token (if database is compromised, tokens are safe)
├── Rate limit the request endpoint (prevent email bombing)
├── Do not reveal if email exists (prevents user enumeration)
├── Invalidate all sessions after password change
├── Log password reset events for security auditing
└── Notify user of password change via email
```

---

## Code Examples

### Complete Authentication System (Node.js + Express)

```typescript
// auth/service.ts
import { hash, verify } from 'argon2';
import { SignJWT, jwtVerify } from 'jose';
import crypto from 'crypto';

const JWT_SECRET = new TextEncoder().encode(process.env.JWT_SECRET);
const ACCESS_TOKEN_TTL = '15m';
const REFRESH_TOKEN_TTL_DAYS = 7;

interface TokenPayload {
  sub: string;
  role: string;
  type: 'access' | 'refresh';
}

async function hashPassword(password: string): Promise<string> {
  return hash(password, {
    type: 2, // argon2id
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 4,
  });
}

async function verifyPassword(
  storedHash: string,
  password: string
): Promise<boolean> {
  try {
    return await verify(storedHash, password);
  } catch {
    return false;
  }
}

async function generateAccessToken(
  userId: string,
  role: string
): Promise<string> {
  return new SignJWT({ sub: userId, role, type: 'access' })
    .setProtectedHeader({ alg: 'HS256' })
    .setIssuedAt()
    .setExpirationTime(ACCESS_TOKEN_TTL)
    .setIssuer('myapp')
    .sign(JWT_SECRET);
}

function generateRefreshToken(): string {
  return crypto.randomBytes(32).toString('hex');
}

async function verifyAccessToken(token: string): Promise<TokenPayload> {
  const { payload } = await jwtVerify(token, JWT_SECRET, {
    issuer: 'myapp',
  });

  return payload as unknown as TokenPayload;
}

// auth/routes.ts
import { Router } from 'express';
import { z } from 'zod';

const router = Router();

const RegisterSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8).max(128),
  name: z.string().min(1).max(255),
});

const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string(),
});

router.post('/register', async (req, res, next) => {
  try {
    const input = RegisterSchema.parse(req.body);

    // Check if user exists
    const existing = await db.query('SELECT id FROM users WHERE email = $1', [
      input.email,
    ]);
    if (existing.rows.length > 0) {
      return res.status(409).json({
        success: false,
        error: {
          code: 'EMAIL_EXISTS',
          message: 'An account with this email already exists',
        },
      });
    }

    // Hash password and create user
    const passwordHash = await hashPassword(input.password);
    const result = await db.query(
      'INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3) RETURNING id, email, name',
      [input.email, passwordHash, input.name]
    );

    return res.status(201).json({
      success: true,
      data: { user: result.rows[0] },
    });
  } catch (error) {
    next(error);
  }
});

// Precomputed Argon2id hash with identical cost parameters (64MB, t=3, p=4)
// so login attempts for non-existent emails still pay full hashing latency.
const DUMMY_PASSWORD_HASH_PROMISE = hashPassword(
  'dummy-timing-defense-secret-do-not-use'
);

router.post('/login', async (req, res, next) => {
  try {
    const input = LoginSchema.parse(req.body);

    // Find user
    const result = await db.query('SELECT * FROM users WHERE email = $1', [
      input.email,
    ]);
    const user = result.rows[0];

    // Always run Argon2id verification (against dummy hash if user is missing)
    // to prevent short-circuit timing user-enumeration attacks
    const candidateHash = user
      ? user.password_hash
      : await DUMMY_PASSWORD_HASH_PROMISE;
    const isPasswordValid = await verifyPassword(candidateHash, input.password);

    if (!user || !isPasswordValid) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_CREDENTIALS',
          message: 'Invalid email or password',
        },
      });
    }

    // Generate tokens
    const accessToken = await generateAccessToken(user.id, user.role);
    const refreshToken = generateRefreshToken();

    // Store refresh token hash
    const refreshTokenHash = crypto
      .createHash('sha256')
      .update(refreshToken)
      .digest('hex');
    await db.query(
      `INSERT INTO refresh_tokens (token_hash, user_id, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '${REFRESH_TOKEN_TTL_DAYS} days')`,
      [refreshTokenHash, user.id]
    );

    // Set refresh token as httpOnly cookie
    res.cookie('refresh_token', refreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
      path: '/api/auth',
    });

    return res.json({
      success: true,
      data: {
        accessToken,
        user: {
          id: user.id,
          email: user.email,
          name: user.name,
          role: user.role,
        },
      },
    });
  } catch (error) {
    next(error);
  }
});

router.post('/refresh', async (req, res, next) => {
  try {
    const refreshToken = req.cookies.refresh_token;

    if (!refreshToken) {
      return res.status(401).json({
        success: false,
        error: { code: 'NO_REFRESH_TOKEN', message: 'Refresh token required' },
      });
    }

    const tokenHash = crypto
      .createHash('sha256')
      .update(refreshToken)
      .digest('hex');

    // Find and validate the refresh token
    const result = await db.query(
      `SELECT rt.*, u.role FROM refresh_tokens rt
       JOIN users u ON rt.user_id = u.id
       WHERE rt.token_hash = $1 AND rt.expires_at > NOW() AND rt.revoked = false`,
      [tokenHash]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({
        success: false,
        error: {
          code: 'INVALID_REFRESH_TOKEN',
          message: 'Invalid or expired refresh token',
        },
      });
    }

    const tokenRecord = result.rows[0];

    // Rotate: revoke old token, create new one
    await db.query('UPDATE refresh_tokens SET revoked = true WHERE id = $1', [
      tokenRecord.id,
    ]);

    const newRefreshToken = generateRefreshToken();
    const newRefreshTokenHash = crypto
      .createHash('sha256')
      .update(newRefreshToken)
      .digest('hex');

    await db.query(
      `INSERT INTO refresh_tokens (token_hash, user_id, family_id, expires_at)
       VALUES ($1, $2, $3, NOW() + INTERVAL '${REFRESH_TOKEN_TTL_DAYS} days')`,
      [newRefreshTokenHash, tokenRecord.user_id, tokenRecord.family_id]
    );

    const accessToken = await generateAccessToken(
      tokenRecord.user_id,
      tokenRecord.role
    );

    res.cookie('refresh_token', newRefreshToken, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000,
      path: '/api/auth',
    });

    return res.json({
      success: true,
      data: { accessToken },
    });
  } catch (error) {
    next(error);
  }
});

router.post('/logout', authenticate, async (req, res, next) => {
  try {
    const refreshToken = req.cookies.refresh_token;

    if (refreshToken) {
      const tokenHash = crypto
        .createHash('sha256')
        .update(refreshToken)
        .digest('hex');
      await db.query(
        'UPDATE refresh_tokens SET revoked = true WHERE token_hash = $1',
        [tokenHash]
      );
    }

    res.clearCookie('refresh_token', { path: '/api/auth' });

    return res.json({ success: true });
  } catch (error) {
    next(error);
  }
});

export default router;
```

### Frontend Auth Hook (React)

```typescript
// hooks/useAuth.ts
import { createContext, useContext, useState, useCallback, useEffect, ReactNode } from 'react';

interface User {
  id: string;
  email: string;
  name: string;
  role: string;
}

interface AuthContextType {
  user: User | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  getAccessToken: () => Promise<string | null>;
}

const AuthContext = createContext<AuthContextType | null>(null);

// Store access token in memory (NOT localStorage)
let accessToken: string | null = null;
let tokenExpiresAt: number = 0;

// Decode a Base64URL-encoded JWT payload segment safely before calling atob()
function decodeJwtPayload(token: string): { exp: number; [key: string]: unknown } {
  const segment = token.split('.')[1];
  if (!segment) {
    throw new Error('Malformed JWT');
  }
  const base64 = segment
    .replace(/-/g, '+')
    .replace(/_/g, '/')
    .padEnd(Math.ceil(segment.length / 4) * 4, '=');
  const bytes = Uint8Array.from(atob(base64), (c) => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}

async function refreshAccessToken(): Promise<string | null> {
  try {
    const response = await fetch('/api/auth/refresh', {
      method: 'POST',
      credentials: 'include', // Include httpOnly cookie
    });

    if (!response.ok) {
      accessToken = null;
      tokenExpiresAt = 0;
      return null;
    }

    const data = await response.json();
    accessToken = data.data.accessToken;

    // Parse Base64URL JWT payload to get expiration (verification stays on the server)
    const payload = decodeJwtPayload(accessToken!);
    tokenExpiresAt = payload.exp * 1000;

    return accessToken;
  } catch {
    accessToken = null;
    tokenExpiresAt = 0;
    return null;
  }
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Try to restore session on mount
  useEffect(() => {
    async function init() {
      const token = await refreshAccessToken();
      if (token) {
        const response = await fetch('/api/auth/me', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (response.ok) {
          const data = await response.json();
          setUser(data.data.user);
        }
      }
      setIsLoading(false);
    }
    init();
  }, []);

  const getAccessToken = useCallback(async (): Promise<string | null> => {
    // If token is still valid (with 60s buffer), return it
    if (accessToken && Date.now() < tokenExpiresAt - 60000) {
      return accessToken;
    }
    // Otherwise refresh
    return refreshAccessToken();
  }, []);

  const login = useCallback(async (email: string, password: string) => {
    const response = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      credentials: 'include',
      body: JSON.stringify({ email, password }),
    });

    if (!response.ok) {
      const error = await response.json();
      throw new Error(error.error?.message || 'Login failed');
    }

    const data = await response.json();
    accessToken = data.data.accessToken;

    const payload = decodeJwtPayload(accessToken!);
    tokenExpiresAt = payload.exp * 1000;

    setUser(data.data.user);
  }, []);

  const logout = useCallback(async () => {
    await fetch('/api/auth/logout', {
      method: 'POST',
      credentials: 'include',
      headers: accessToken ? { Authorization: `Bearer ${accessToken}` } : {},
    });

    accessToken = null;
    tokenExpiresAt = 0;
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        isAuthenticated: !!user,
        isLoading,
        login,
        logout,
        getAccessToken,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextType {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

// Authenticated fetch wrapper
export function useAuthFetch() {
  const { getAccessToken, logout } = useAuth();

  return useCallback(async (url: string, options: RequestInit = {}) => {
    const token = await getAccessToken();

    if (!token) {
      await logout();
      throw new Error('Not authenticated');
    }

    const response = await fetch(url, {
      ...options,
      headers: {
        ...options.headers,
        Authorization: `Bearer ${token}`,
        'Content-Type': 'application/json',
      },
    });

    // If 401, try refreshing once
    if (response.status === 401) {
      const newToken = await refreshAccessToken();
      if (!newToken) {
        await logout();
        throw new Error('Session expired');
      }

      return fetch(url, {
        ...options,
        headers: {
          ...options.headers,
          Authorization: `Bearer ${newToken}`,
          'Content-Type': 'application/json',
        },
      });
    }

    return response;
  }, [getAccessToken, logout]);
}
```

---

## Quick Reference

### Authentication Method Selection

```
Method              | Best For                   | Revocable | Stateless
--------------------|----------------------------|-----------|----------
Session + Cookie    | Server-rendered apps       | Yes       | No
JWT Access Token    | SPAs, mobile, APIs         | No*       | Yes
JWT + Refresh Token | SPAs, mobile (recommended) | Yes**     | Partial
OAuth 2.0           | Third-party login          | Yes       | N/A
API Keys            | Service-to-service         | Yes       | No
mTLS                | Internal microservices     | Yes       | Yes

* Can use blocklist, but loses stateless benefit
** Refresh tokens are revocable; access tokens expire quickly
```

### Token Storage Security

```
Storage Location    | XSS Safe | CSRF Safe | Recommended
--------------------|----------|-----------|------------
localStorage        | No       | Yes       | No
sessionStorage      | No       | Yes       | No
httpOnly Cookie     | Yes      | No*       | For refresh tokens
In-memory variable  | Yes      | Yes       | For access tokens
Secure Cookie + SameSite | Yes | Yes       | Best option

* Mitigate with SameSite=Strict and CSRF tokens
```

### Password Requirements Checklist

```
Hashing:
├── [ ] Use Argon2id or bcrypt (never MD5/SHA)
├── [ ] Work factor targets ~250ms hash time
├── [ ] Salt is unique per password (built into Argon2/bcrypt)
└── [ ] Use constant-time comparison for verification

Policy:
├── [ ] Minimum 8 characters (NIST recommends no max under 64)
├── [ ] Check against breached password lists
├── [ ] Do not require arbitrary complexity rules
├── [ ] Allow paste in password fields
└── [ ] Show password strength meter

Protection:
├── [ ] Rate limit login attempts (5/minute per account)
├── [ ] Account lockout after 10 failures (with unlock)
├── [ ] Generic error messages (no user enumeration)
├── [ ] Log authentication events
└── [ ] Notify user of login from new device/location
```

### OAuth 2.0 Flow Decision

```
Flow                        | Use When
----------------------------|----------------------------------
Authorization Code + PKCE   | Web apps, mobile apps, SPAs
Client Credentials          | Service-to-service (no user)
Device Code                 | TVs, CLI tools, IoT devices
Authorization Code (no PKCE)| Confidential server-side clients
```

### Security Headers Cheat Sheet

```
Header                        | Value
------------------------------|-----------------------------------
Content-Security-Policy       | default-src 'self'; script-src 'self'
Strict-Transport-Security     | max-age=31536000; includeSubDomains
X-Content-Type-Options        | nosniff
X-Frame-Options               | DENY
Referrer-Policy               | strict-origin-when-cross-origin
Permissions-Policy            | camera=(), microphone=()
X-XSS-Protection              | 0
```

### RBAC Implementation Checklist

```
Database:
├── [ ] Users table with no direct permission columns
├── [ ] Roles table (admin, editor, viewer)
├── [ ] Permissions table (resource + action pairs)
├── [ ] Role-permission mapping table
├── [ ] User-role mapping table (with optional org scope)
└── [ ] Index on user_id in user_roles table

API:
├── [ ] Authentication middleware runs first
├── [ ] Permission loading middleware (cache per request)
├── [ ] Authorization middleware per route
├── [ ] Resource ownership checks where applicable
├── [ ] Admin bypass for ownership checks
└── [ ] Clear 403 error messages (not 404 to hide resources)

Frontend:
├── [ ] Hide UI elements user cannot access
├── [ ] But ALWAYS enforce on backend (UI hiding is cosmetic)
├── [ ] Role-aware navigation menus
├── [ ] Graceful handling of 403 responses
└── [ ] Redirect to appropriate page on permission denied
```
