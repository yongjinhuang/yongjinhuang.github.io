# Authentication & Authorization

## What Is It?

Authentication is proving who you are. Authorization is determining what you're allowed to do. Almost every web app needs both. When you log in, that's authentication. When the app decides you can view admin pages but your colleague can't, that's authorization.

## Why Should You Care?

Auth is the front door to your application. Get it wrong and you've got unauthorized access, data breaches, and angry users. As a developer, you'll touch auth code in nearly every project — whether it's building login pages, protecting API endpoints, or integrating with third-party identity providers. If you don't understand the business logic, you'll build something that either locks everyone out or lets everyone in.

## How It Works (The Business Flow)

### Registration

1. User fills out a signup form (email, password, maybe name)
2. System validates the input (is the email already taken? Is the password strong enough?)
3. System creates a user record and hashes the password (never store plain text)
4. System sends a verification email with a one-time link
5. User clicks the link → account is verified and active

### Login

1. User enters email + password
2. System checks credentials against the stored hash
3. If valid, system creates a session or issues a token (JWT)
4. Token/session is sent back to the client and stored (cookie, localStorage)
5. Every subsequent request includes this token for identification

### Authorization Check

1. User tries to access a resource (e.g., `/admin/dashboard`)
2. System reads the token, identifies the user
3. System checks: does this user have the required role/permission?
4. If yes → allow. If no → return 403 Forbidden.

### Logout

1. User clicks "Sign Out"
2. Client-side: token/cookie is deleted
3. Server-side: session is invalidated (if using sessions) or token is added to a blocklist (if using JWTs)

## Key Terms You'll Hear

| Term                                      | What It Means                                                                                                     |
| ----------------------------------------- | ----------------------------------------------------------------------------------------------------------------- |
| **Authentication (AuthN)**                | Verifying identity — "who are you?"                                                                               |
| **Authorization (AuthZ)**                 | Checking permissions — "what can you do?"                                                                         |
| **OAuth 2.0**                             | A protocol that lets users log in via Google, GitHub, etc. without sharing their password with your app           |
| **OpenID Connect (OIDC)**                 | A layer on top of OAuth 2.0 that adds identity information (who the user is, not just what they can access)       |
| **SSO (Single Sign-On)**                  | Log in once, access multiple apps. Common in enterprise (e.g., Okta, Azure AD)                                    |
| **MFA / 2FA**                             | Multi-factor authentication — requiring a second proof (SMS code, authenticator app, hardware key)                |
| **JWT (JSON Web Token)**                  | A self-contained token that carries user info and permissions, signed so it can't be tampered with                |
| **Session**                               | Server-side storage of user state. The client holds a session ID (usually in a cookie), the server holds the data |
| **RBAC (Role-Based Access Control)**      | Assign users roles (admin, editor, viewer), each role has specific permissions                                    |
| **ABAC (Attribute-Based Access Control)** | Permissions based on attributes (department, location, time of day). More flexible than RBAC, more complex        |
| **Refresh Token**                         | A long-lived token used to get new access tokens without re-entering credentials                                  |
| **SAML**                                  | Security Assertion Markup Language — an older SSO protocol, still widely used in enterprise                       |
| **API Key**                               | A simple string identifying a client application (not a user). Used for server-to-server communication            |
| **Pre-Account Takeover (Pre-ATO)**        | An attack where an adversary registers an unverified password account using a victim's email before the victim signs up via OAuth/SSO |
| **Domain Capture**                        | An enterprise feature where an organization claims ownership of an email domain (e.g., `@acme.com`) via DNS verification to enforce SSO |
| **Refresh Token Rotation (RTR)**          | Issuing a new refresh token every time an access token is refreshed, immediately invalidating the previous refresh token |
| **Token Family**                          | All refresh tokens descended from a single initial login grant, tracked together so replay of any ancestor revokes the entire chain |
| **Step-Up Authentication**                | Requiring a logged-in user to re-authenticate (often with MFA or passkey) within a short window before executing a high-risk action |
| **`amr` / `acr` Claims**                  | OIDC token claims recording Authentication Methods References (`pwd`, `mfa`, `hwk`) and Authentication Context Class Reference |

## Common Patterns

### Pattern 1: Session-Based Auth (Traditional)

User logs in → server creates a session → stores session ID in a cookie → every request sends the cookie → server looks up the session.

**When it's used:** Traditional web apps, server-rendered pages, apps where you need easy session invalidation.

**Trade-off:** Requires server-side storage (memory, Redis, database). Harder to scale horizontally because sessions are stateful.

### Pattern 2: Token-Based Auth (JWT)

User logs in → server generates a JWT → sends it to client → client sends it with every request in the `Authorization` header → server validates the token's signature without looking anything up.

**When it's used:** SPAs, mobile apps, microservices. The token is self-contained.

**Trade-off:** You can't easily revoke a JWT before it expires (no server-side session to delete). Workaround: short expiry + refresh tokens.

### Pattern 3: OAuth 2.0 / Social Login

User clicks "Sign in with Google" → redirected to Google's login page → user authorizes your app → Google redirects back with an authorization code → your server exchanges it for tokens → you now have user info from Google.

**When it's used:** "Sign in with Google/GitHub/Apple," integrating with third-party APIs on behalf of the user.

**Trade-off:** Complex flow (multiple redirects). You depend on a third party for availability.

### Pattern 4: SSO (Enterprise)

Employee visits your app → redirected to their company's identity provider (Okta, Azure AD) → authenticates there → redirected back to your app with a SAML assertion or OIDC token → your app trusts the identity provider.

**When it's used:** B2B SaaS apps where enterprise customers want their employees to use their company credentials.

**Trade-off:** Integration complexity. Each customer might use a different identity provider.

## Gotchas & Edge Cases

- **Password reset flow**: Don't reveal whether an email exists in your system. Say "If this email is registered, you'll receive a reset link" — otherwise attackers can enumerate users.
- **Token storage**: Don't store JWTs in localStorage if your app is vulnerable to XSS. HttpOnly cookies are safer.
- **Session fixation**: Always regenerate the session ID after login. Otherwise an attacker can pre-set a session ID and hijack the user's session.
- **OAuth state parameter**: Always use the `state` parameter to prevent CSRF attacks during OAuth flows. Without it, attackers can trick users into linking their account to the attacker's identity.
- **Role explosion**: Start with a few roles. Companies that create dozens of fine-grained roles end up with an unmaintainable mess.
- **Forgot to protect the API**: You added auth to the frontend but your API endpoints are wide open. Always enforce auth server-side.
- **Hardcoded secrets**: Never put API keys or secrets in frontend code. They're visible to anyone who opens DevTools.

## Industry War Stories & Non-Obvious Best Practices

### 1. Pre-Account Takeover ("Unverified Email Pre-Hijack") When Linking OAuth/SSO

A classic vulnerability occurs when a developer naively "auto-merges" accounts that share the same email address across authentication providers:

1. **The Attack**: An attacker learns `victim@company.com` will soon use your SaaS product. The attacker signs up for a password account using `victim@company.com` and their own password. Because they don't own the inbox, the account sits in `email_verified = false` (or your app lets unverified users log in with a banner).
2. **The Trigger**: Two weeks later, the real victim visits your app and clicks **"Continue with Google"** using `victim@company.com`. Google returns an OIDC token with `email: "victim@company.com"` and `email_verified: true`.
3. **The Fatal Mistake**: Your backend sees an existing row for `victim@company.com`, links the Google identity to that row, and flips `email_verified = true`.
4. **The Takeover**: The attacker's original password (or active session created before the link) **still works** on the merged account. The attacker now has full access to every workspace, API key, and document the victim creates.

| Existing Account State | Incoming OAuth/SSO Claim | Safe Production Resolution |
| ---------------------- | ------------------------ | -------------------------- |
| `email_verified: true` | `email_verified: true`   | Safe to auto-link **only** if the IdP is authoritative, or prompt user to enter existing password once |
| `email_verified: false`| `email_verified: true`   | **Overwrite / Quarantine**: Wipe the unverified password hash, revoke all prior sessions, and let the verified OAuth login claim the account cleanly |
| Any state              | `email_verified: false`  | **Never auto-link**. Reject or force an inbox verification loop before linking |

### 2. Enterprise SSO "Domain Capture" vs. Pre-Existing Shadow-IT Accounts

In B2B SaaS, employees almost always adopt a tool individually ("Shadow IT") using personal passwords or Google login with their `@acme.com` work email long before Acme Corp's IT department buys an Enterprise plan and enables SAML/OIDC SSO.

When Acme's IT admin verifies ownership of `acme.com` via a DNS `TXT` record and turns on **"Enforce SAML SSO for `@acme.com`"**, naive systems crash into three production disasters:

- **Personal Data Leak to Employer**: An engineer used `alice@acme.com` for personal side-project workspaces before Domain Capture. If you silently hand ownership of her account to the Enterprise org, Acme's admin can read her private workspaces.
- **Billing Orphans**: 40 employees had individual $20/mo Pro credit card subscriptions under `@acme.com` emails. Enforcing SSO without cancelling or migrating those Stripe subscriptions causes double-billing chargebacks.
- **IdP Outage Lockout**: If Okta goes down or the SAML certificate expires, the IT admin cannot log in via SSO to upload the new SAML certificate.

**Production Best Practices:**
1. **Account Claim Migration Flow**: When a domain is captured, prompt existing `@acme.com` users on next login to choose: *(a) Migrate account into Acme Enterprise*, or *(b) Change email address to a personal `@gmail.com` to keep personal workspaces private*.
2. **Emergency Break-Glass Admin Bypass**: Always maintain a cryptographically gated bypass URL or recovery code (with mandatory hardware WebAuthn MFA) for designated Org Owners so they can fix broken SAML certificates when the IdP itself is unreachable.

### 3. Refresh Token Rotation (RTR) with Reuse Detection & Token Family Revocation

Because stateless JWT access tokens cannot be easily revoked before expiry, modern SPAs and mobile apps keep access token TTLs short (5–15 minutes) and use a Refresh Token to mint new ones. But if an attacker steals a long-lived refresh token via XSS or device malware, they have persistent access.

**The Solution — Refresh Token Rotation with Family Tracking (RFC 6819 / OAuth 2.1):**
Every initial login creates a `token_family_id`. Every time `RT_1` is exchanged for a new access token, the server marks `RT_1` as `status = used` (never delete it immediately!) and issues `RT_2` in the same family.

```html preview title="Refresh Token Rotation (RTR) with Reuse Detection & Tok"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Refresh Token Rotation (RTR) with Reuse Detection &amp; Tok</title>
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
      --motion-total: 3920ms;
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="7" data-step-current="7" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Product Growth</p>
    <h1>Refresh Token Rotation (RTR) with Reuse Detection &amp; Tok</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 572" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="01-authentication-0-0-title 01-authentication-0-0-desc">
        <title id="01-authentication-0-0-title">Refresh Token Rotation (RTR) with Reuse Detection &amp; Tok</title>
        <desc id="01-authentication-0-0-desc">Sequence diagram for 3. Refresh Token Rotation (RTR) with Reuse Detection &amp; Tok illustrating relationships across Legitimate Client, Attacker (Stolen RT_1), Auth Server (Token Store).</desc>
        <defs>
          <pattern id="01-authentication-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="01-authentication-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="01-authentication-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="01-authentication-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="01-authentication-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#01-authentication-0-0-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="204" y1="108" x2="204" y2="496" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="406" y1="108" x2="406" y2="496" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="602" y1="108" x2="602" y2="496" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Legitimate Client to Auth Server">
          <line class="dd-line-link" x1="204" y1="152" x2="602" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#01-authentication-0-0-arrow-link)"/>
          <rect class="dd-mask" x="243" y="133" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="305" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POST /OAUTH/TOKEN (…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Auth Server to Legitimate Client">
          <line class="dd-line-muted" x1="602" y1="200" x2="204" y2="200" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#01-authentication-0-0-arrow)"/>
          <rect class="dd-mask" x="243" y="181" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="305" y="190" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">MARK RT_1 = USED, I…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Attacker to Auth Server">
          <line class="dd-line-muted" x1="406" y1="248" x2="602" y2="248" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-authentication-0-0-arrow)"/>
          <rect class="dd-mask" x="442" y="229" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="504" y="238" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POST /OAUTH/TOKEN (…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: Auth Server to Auth Server">
          <path class="dd-line-muted" d="M 602 296 H 638 V 320 H 604" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#01-authentication-0-0-arrow)"/>
          <rect class="dd-mask" x="646" y="302" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="708" y="311" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">REVOKE ALL TOKENS I…</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Step 5: Auth Server to Attacker">
          <line class="dd-line-muted" x1="602" y1="352" x2="406" y2="352" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#01-authentication-0-0-arrow)"/>
          <rect class="dd-mask" x="450" y="333" width="108" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="504" y="342" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">401 INVALID GRANT</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Step 6: Legitimate Client to Auth Server">
          <line class="dd-line-link" x1="204" y1="400" x2="602" y2="400" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#01-authentication-0-0-arrow-link)"/>
          <rect class="dd-mask" x="243" y="381" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="305" y="390" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POST /OAUTH/TOKEN (…</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Step 7: Auth Server to Legitimate Client">
          <line class="dd-line-accent" x1="602" y1="448" x2="204" y2="448" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-authentication-0-0-arrow-accent)"/>
          <rect class="dd-mask" x="243" y="429" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="305" y="438" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">401 SESSION REVOKED…</text>
        </g>
        <rect class="dd-mask" x="128" y="32" width="152" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="128" y="32" width="152" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="136" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="154" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="204" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Legitimate Client</text>
        <rect class="dd-mask" x="336" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="336" y="32" width="140" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="344" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="358" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="406" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Attacker</text>
        <text class="dd-txt-muted" x="406" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Stolen RT_1</text>
        <rect class="dd-mask" x="532" y="32" width="140" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="532" y="32" width="140" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="540" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="556" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">AUTH</text>
        <text class="dd-txt-ink" x="602" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Auth Server</text>
        <text class="dd-txt-muted" x="602" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Token Store</text>
        <line class="dd-rule" x1="40" y1="520" x2="920" y2="520" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="536" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="552" x2="68" y2="552" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#01-authentication-0-0-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="555" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="552" x2="212" y2="552" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#01-authentication-0-0-arrow)"/>
        <text class="dd-txt-muted" x="220" y="555" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="552" x2="352" y2="552" stroke="#bf4520" stroke-width="1.4" marker-end="url(#01-authentication-0-0-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="555" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
      </svg>
    </div>
    <div data-motion-controls role="group" aria-label="Diagram playback controls">
      <button type="button" data-motion-action="prev">Previous</button>
      <button type="button" data-motion-action="play" aria-pressed="false">Play</button>
      <button type="button" data-motion-action="pause" aria-pressed="true">Pause</button>
      <button type="button" data-motion-action="next">Next</button>
      <button type="button" data-motion-action="replay">Replay</button>
      <span class="keyboard-help">←/→ step · Space play/pause · R replay</span>
      <span data-motion-status-visible aria-hidden="true">Step <span data-motion-step-label>7</span> of 7</span>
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

- **Why keep used tokens instead of deleting them?** If you `DELETE` `RT_1` upon rotation, when the attacker replays `RT_1` you only see "token not found" — you can't tell whether it's a harmless expired token or an active theft. Keeping `RT_1` marked as `used` with its `family_id` acts as a tripwire that immediately invalidates `RT_2` as well.
- **Network Grace Window**: Mobile clients on flaky cellular networks sometimes send duplicate refresh requests when a response drops. Allow a tiny 5–10 second idempotency grace window for the exact same `RT_n` from the same IP/TLS fingerprint before triggering a full family nuclear revocation.

### 4. Step-Up Authentication for High-Risk Mutations

A valid session cookie proves the user authenticated *at some point in the past* (perhaps 14 days ago via "Remember Me"), not that the human sitting at the unlocked laptop right now is the account owner, nor that the session wasn't hijacked ten minutes ago.

High-risk operations — **generating production API keys, exporting customer PII, changing payout bank details, disabling MFA, or transferring organization ownership** — must enforce **Step-Up Authentication**:

1. **Embed Auth Context in the Session/JWT**: Track `auth_time` (Unix timestamp of last interactive verification) and `amr` (Authentication Methods Reference, e.g., `["pwd", "mfa", "hwk"]`).
2. **Middleware Policy Check**: When the user calls `POST /api/v1/payout-bank`, the middleware checks:
   - Is `"mfa"` or `"hwk"` (WebAuthn passkey) present in `amr`?
   - Is `now() - auth_time < 300` (authenticated within the last 5 minutes)?
3. **Challenge-Response Upgrade**: If either check fails, the API does **not** log the user out. It returns `403 Forbidden` with `{ "error": "step_up_required", "required_acr": "aal2", "max_age": 300 }`. The frontend opens an inline modal prompting for a Passkey touch or TOTP code, which issues an upgraded token with a fresh `auth_time` so the client can replay the mutation.

## Quick Reference

| Scenario                         | Recommended Approach                                                                 |
| -------------------------------- | ------------------------------------------------------------------------------------ |
| Traditional web app              | Session-based auth with cookies                                                      |
| SPA / Mobile app                 | Short-lived JWT (5–15m) + Refresh Token Rotation with family reuse detection         |
| "Sign in with Google"            | OAuth 2.0 + OpenID Connect (wipe unverified password state on verified email match)  |
| Enterprise B2B                   | SSO via SAML/OIDC + DNS Domain Capture migration wizard + break-glass owner login    |
| API-to-API                       | API keys or OAuth 2.0 Client Credentials grant / mTLS                                |
| Need extra security              | Add MFA (TOTP, WebAuthn Passkeys)                                                    |
| High-risk mutations (payout/key) | Step-Up Auth checking `amr` includes MFA and `now - auth_time < 300s`                |
| Microservices                    | JWT passed between services, validated at each gateway                               |

