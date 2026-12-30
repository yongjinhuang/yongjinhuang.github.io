# Feature Flags & Rollouts

## What Is It?

Feature flags (also called feature toggles) are switches in your code that let you turn features on or off without deploying new code. Instead of deploying a feature to everyone at once, you deploy the code with the feature behind a flag, then gradually enable it — first for internal testers, then beta users, then 10% of all users, then everyone. It separates "deploying code" from "releasing a feature," and that separation is powerful.

## Why Should You Care?

Without feature flags, releasing a new feature means deploying code and hoping nothing breaks. If it does break, you have to roll back the entire deployment. With feature flags, you can instantly disable a broken feature without touching the deployment. You can test in production with real users, run A/B experiments, and give enterprise customers early access. It's how companies like Facebook, Netflix, and Google ship features to billions of users safely.

## How It Works (The Business Flow)

### Basic Feature Flag

```javascript
if (featureFlags.isEnabled('new-checkout-flow', user)) {
  renderNewCheckout();
} else {
  renderOldCheckout();
}
```

The flag evaluation happens at runtime. The flag's state can be changed without redeploying code.

### Flag Lifecycle

1. **Create**: Developer creates a flag for a new feature (default: OFF)
2. **Development**: Code is written behind the flag. Only developers see it (flag is ON for dev environment)
3. **Internal Testing**: Flag is enabled for internal users / QA team
4. **Beta / Early Access**: Flag is enabled for a group of beta users
5. **Gradual Rollout**: Flag is enabled for 5% → 25% → 50% → 100% of users
6. **Full Release**: Flag is ON for everyone. The feature is fully released
7. **Cleanup**: Remove the flag from code. This step is often forgotten (see Gotchas)

### Targeting Rules

Flags aren't just ON or OFF. They can target specific users or groups:

- **User ID**: Enable for user "abc123" (QA testing)
- **Email domain**: Enable for `@yourcompany.com` (internal testing)
- **Country**: Enable for users in Canada first (regional rollout)
- **Plan tier**: Enable for Enterprise customers only
- **Percentage**: Enable for 10% of all users (random, consistent per user)
- **Custom attributes**: Enable for users who signed up after January 2026

### A/B Testing with Flags

1. Create a flag with multiple variants (not just on/off)
2. Variant A: current design. Variant B: new design
3. Users are randomly assigned to a variant (and stay in that variant — "sticky bucketing")
4. Track the metric you care about (conversion rate, engagement, revenue)
5. After reaching statistical significance, pick the winner and roll it out to 100%

### Kill Switch

The most basic use of a feature flag — an emergency OFF switch for a feature that's causing problems.

1. Feature is live and working
2. Something goes wrong (performance issue, bug, third-party dependency failure)
3. On-call engineer toggles the flag OFF in the feature flag dashboard
4. Feature is instantly disabled for all users
5. No deployment needed. Incident resolved in seconds.

## Key Terms You'll Hear

| Term                        | What It Means                                                                                            |
| --------------------------- | -------------------------------------------------------------------------------------------------------- |
| **Feature Flag / Toggle**   | A conditional switch that controls feature visibility                                                    |
| **Flag Evaluation**         | The process of determining if a flag is on or off for a specific user/request                            |
| **Targeting Rule**          | Conditions that determine who sees the feature (user ID, percentage, attribute)                          |
| **Rollout**                 | Gradually increasing the percentage of users who see a feature                                           |
| **Canary Release**          | Releasing to a tiny percentage first, monitoring, then expanding                                         |
| **Kill Switch**             | Instantly disabling a feature in production without deploying                                            |
| **Variant**                 | One of multiple options in a flag (control, variant A, variant B)                                        |
| **Sticky Bucketing**        | Ensuring a user always sees the same variant once assigned                                               |
| **Flag Debt**               | Old, unused flags still in the code. Technical debt that must be cleaned up                              |
| **Trunk-Based Development** | Committing to main branch frequently, using flags to hide incomplete features                            |
| **Dark Launch**             | Deploying a feature to production but not showing it to users (backend processing happens, UI is hidden) |
| **Percentage Rollout**      | Enabling a feature for X% of users, gradually increasing                                                 |
| **Feature Gate**            | A flag that controls access to a feature (usually tied to a plan or permission)                          |
| **Local Evaluation SDK**    | Server SDK that caches the full flag ruleset in memory and evaluates flags locally in `< 1 µs`           |
| **Consistent Hashing**      | Deterministic hash (`MurmurHash3(flag_key + salt + bucketing_id) % 100`) ensuring sticky rollout buckets |
| **Bucketing Key**           | The identifier hashed for rollouts (`user_id` for B2C vs `organization_id` / `tenant_id` for B2B)        |
| **Relay Proxy**             | An internal infrastructure daemon that caches flag rulesets in Redis/memory if the external SaaS goes down |
| **Zombie Flag**             | A stale 100%-rolled-out or abandoned flag left in code, multiplying test combinations and outage risks   |

## Common Patterns

### Pattern 1: Boolean Flag (Simple On/Off)

The simplest flag. Feature is either enabled or disabled.

**When it's used:** Kill switches, feature launches, hiding incomplete features.

**Trade-off:** No nuance. Can't target specific users or run experiments.

### Pattern 2: Percentage Rollout

Enable for X% of users. Increase gradually.

```
Day 1: 5% (monitor metrics)
Day 3: 25% (still good)
Day 5: 50%
Day 7: 100% (full release)
```

**When it's used:** Any risky feature launch. Reduces blast radius of bugs.

**Trade-off:** Need consistent hashing so users don't flip between seeing and not seeing the feature.

### Pattern 3: User Segment Targeting

Enable based on user attributes (plan, country, role, signup date).

**When it's used:** Beta programs, enterprise-only features, regional launches.

**Trade-off:** More complex targeting rules. Need up-to-date user attributes available at evaluation time.

### Pattern 4: Multivariate Flag (A/B/C Testing)

Flag has multiple variants, not just on/off. Used for experiments.

**When it's used:** Testing different designs, pricing, copy, algorithms.

**Trade-off:** Requires experiment tracking infrastructure and statistical analysis.

## Gotchas & Edge Cases

- **Flag cleanup is essential**: Every flag you add is technical debt. Set a reminder to remove the flag after full rollout. Companies accumulate hundreds of dead flags that make code harder to read and maintain.
- **Testing all paths**: With 5 active flags, you have 32 possible combinations. Testing becomes exponential. Minimize active flags and test the most important combinations.
- **Server vs client evaluation**: Evaluating flags on the server is more secure (users can't see/modify flag values). Client-side evaluation is faster (no server round-trip) but exposes flag configuration.
- **Flag dependency chains**: Flag A enables a feature that depends on Flag B being ON. Document dependencies and test them.
- **Database migrations behind flags**: You can flag-gate code, but you can't easily flag-gate a database schema change. Plan database changes to be compatible with both flag states.
- **Consistent experience**: If a user sees the new checkout on Monday (flag ON for them) and the old checkout on Tuesday (flag turned OFF for maintenance), it's confusing. Changes to flag state should be deliberate.
- **Flag service outage**: What happens if your feature flag service (LaunchDarkly, Split) goes down? Your app must have sensible defaults. Most SDKs cache flag values locally.
- **Permissions vs flags**: Don't use feature flags as a permanent authorization system. Flags are temporary. Use proper RBAC for long-term access control.

## Industry War Stories & Non-Obvious Best Practices

### 1. Local Flag Evaluation SDKs (Zero-Network-Hop Architecture)

A common misconception is that calling `featureFlags.isEnabled('new-checkout', user)` makes an HTTP request to LaunchDarkly, Unleash, or your database on every API call. If a single request evaluates 15 feature flags and each took a 20ms network hop, your API latency would balloon by 300ms—and if the feature flag vendor suffered an outage, your entire application would go down.

**How Production Server SDKs Actually Work:**
1. **Streaming Ruleset Sync**: On startup, your backend server SDK downloads the **entire JSON ruleset** of all active flags (e.g., `"enable if user.plan == 'enterprise' OR murmurhash3(user.id) < 25%"`) into in-process memory, and keeps it updated in real time via a persistent **Server-Sent Events (SSE)** stream.
2. **Sub-Microsecond Local Evaluation**: When a request arrives, `isEnabled('new-checkout', userContext)` runs a pure CPU evaluation against the in-memory ruleset AST in **`< 1 microsecond`** with **zero network I/O**.
3. **Relay Proxy + Persistent Bootstrap**: For cold-starting serverless functions (AWS Lambda / Edge Workers) or air-gapped resilience, companies deploy an internal **Relay Proxy** backed by Redis. Even if LaunchDarkly's cloud is completely unreachable during a new Kubernetes pod autoscaling event, new pods bootstrap their ruleset from internal Redis and fall back to safe code-defined defaults.

```html preview title="Local Flag Evaluation SDKs"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Local Flag Evaluation SDKs</title>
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
      max-width: 1172px;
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
    svg { display: block; width: 100%; min-width: 1172px; }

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
    <h1>Local Flag Evaluation SDKs</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1172 384" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="19-feature-flags-0-0-title 19-feature-flags-0-0-desc">
        <title id="19-feature-flags-0-0-title">Local Flag Evaluation SDKs</title>
        <desc id="19-feature-flags-0-0-desc">Architecture diagram for 1. Local Flag Evaluation SDKs (Zero-Network-Hop Architectu illustrating relationships across Flag Control Plane (LaunchDarkly / Unleash), Internal Relay Proxy / Redis, App Server In-Memory SDK, I</desc>
        <defs>
          <pattern id="19-feature-flags-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="19-feature-flags-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="19-feature-flags-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="19-feature-flags-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="19-feature-flags-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#19-feature-flags-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 228,98 H 248 Q 256,98 256,106 V 138 Q 256,146 264,146 H 328" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#19-feature-flags-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 524,150 H 539 Q 544,150 544,145 V 144 Q 544,139 549,139 H 616" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#19-feature-flags-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 236,200 H 264 Q 272,200 272,208 V 244 Q 272,252 280,252 H 552 Q 560,252 560,244 V 169 Q 560,161 568,161 H 616" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-feature-flags-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 828,154 H 842 Q 848,154 848,148 V 148 Q 848,142 854,142 H 920" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#19-feature-flags-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 524,150 H 539 Q 544,150 544,145 V 144 Q 544,139 549,139 H 616"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Flag Control Plane, Incoming User Request">
          <rect class="dd-mask" x="56" y="64" width="172" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="56" y="64" width="172" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="64" y="70" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="78" y="79" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="142" y="101" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Flag Control Plane</text>
          <text class="dd-txt-muted" x="142" y="119" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(LaunchDarkly / Unleash)</text>
          <rect class="dd-mask" x="48" y="168" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="48" y="168" width="188" height="64" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="56" y="174" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="72" y="183" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="142" y="211" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Incoming User Request</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Internal Relay Proxy / Redis">
          <rect class="dd-mask" x="328" y="112" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="328" y="112" width="196" height="68" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="336" y="118" width="36" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="354" y="127" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CACHE</text>
          <text class="dd-txt-ink" x="426" y="150" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Internal Relay Proxy /</text>
          <text class="dd-txt-ink" x="426" y="165" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Redis</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: App Server In-Memory SDK">
          <rect class="dd-mask" x="616" y="112" width="212" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="616" y="112" width="212" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="624" y="118" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="640" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="722" y="161" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">App Server In-Memory SDK</text>
          <text class="dd-wm-accent" x="820" y="182" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Execute Feature Branch">
          <rect class="dd-mask" x="920" y="116" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="920" y="116" width="196" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="928" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="942" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1018" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Execute Feature Branch</text>
        </g>
        <line class="dd-rule" x1="40" y1="332" x2="1132" y2="332" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="348" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="360" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="155" y="360" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-store" x="265" y="360" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="375" y="360" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="395" y="368" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

*(Note: Client-side browser/mobile SDKs work differently—they send the user context to the flag server once on session start and receive only the pre-evaluated boolean results for that specific user, so secret targeting rules like unreleased customer emails aren't leaked in browser DevTools!)*

### 2. B2B Tenant-Level Consistent Bucketing (`organization_id` vs. `user_id`)

In consumer (B2C) apps, percentage rollouts hash the `user_id`:
$$\text{bucket} = \text{MurmurHash3}(\text{flag\_key} + \text{salt} + \text{user\_id}) \bmod 10000$$

If you blindly copy this pattern into a **B2B SaaS application** (like Slack, Notion, Jira, or Figma) during a 20% rollout of a new collaborative workflow or billing UI, disaster strikes:
- Inside the same customer company (`Acme Corp`), **Alice** (`bucket = 1400`, `< 20%`) gets the **New Workflow v2** and creates v2 records.
- Her teammate **Bob** sitting next to her (`bucket = 8200`, `>= 20%`) gets the **Old Workflow v1**, cannot open Alice's v2 documents, sees a completely different navigation bar on screen-share calls, and corrupts shared workspace state when saving!

**Best Practice:**
- For any feature that affects shared data models, team workflows, or company-wide UI in a multi-tenant B2B product, always set the **bucketing key (`by` attribute)** to `organization_id` / `tenant_id` / `workspace_id`—**never** `user_id`.
- Include a per-flag random `salt` in the hash input so that the "lucky 5% of tenants" who get `flag_A` are not the exact same 5% of tenants who get `flag_B` (avoiding sample bias across concurrent experiments).

### 3. Flag Technical Debt, "Zombie Flag" Outages & AST Dead-Branch Cleanup

In 2012, **Knight Capital Group** lost **$460 million in 45 minutes** (and went bankrupt) because a deployment reused an old, forgotten feature flag from 8 years earlier (`Power Peg`), inadvertently waking up dead order-routing code on one server that had never been deleted.

Leaving 100%-rolled-out or abandoned **Zombie Flags** in your codebase creates two severe risks:
1. **Combinatorial Testing Explosion**: $N$ boolean flags in a module create $2^N$ possible execution paths. Just 10 flags produce $1,024$ states. Unit and E2E tests typically only run with all flags `ON` or all flags `OFF`, leaving mixed-flag interactions completely untested until an on-call engineer flips one flag during an incident and triggers a crash.
2. **Accidental Reactivation**: If the flag control plane resets, a fallback default is stale (`default = false` for a flag that has been `true` in production for 2 years), or a config is misapplied, your app suddenly reverts to a 2-year-old code path that is incompatible with your current database schema!

**Production Hygiene Rules:**
- **Categorize Flags by Lifespan**:
  - **Release / Experiment Flags (Temporary, TTL: 14–30 days)**: Must have an assigned owner and an expiration date at creation time. Once rolled out to 100% for 7 days, CI/Slack bots automatically open a PR or alert the owner to delete the flag.
  - **Operational Circuit Breakers / Kill Switches (Permanent)**: Explicitly marked as permanent ops toggles; their fallback default in code **must** match normal healthy operation, and both `ON` and `OFF` branches must be covered by automated integration tests on every CI run.
- **Automated AST Cleanup**: Modern teams use AST refactoring tools (like `ts-morph`, Babel codemods, or Piranha by Uber) to automatically strip `if (flags.isEnabled('rolled-out-flag'))` and keep only the winning branch once a flag hits 100%.

## Quick Reference

| Use Case                      | Flag Type & Bucketing Key                  | Example                                                   |
| ----------------------------- | ------------------------------------------ | --------------------------------------------------------- |
| Hide incomplete code on trunk | Temporary Release Flag (Boolean OFF)       | `new-dashboard: false` (TTL: 30 days)                     |
| B2C gradual feature launch    | Percentage rollout (`by: user_id`)         | `new-player: 5% → 25% → 100%`                             |
| B2B SaaS workflow launch      | Percentage rollout (`by: organization_id`) | `team-approval-v2: 10% of workspaces`                     |
| Beta program                  | Segment targeting                          | `ai-copilot: org.plan == 'enterprise' OR org.beta`        |
| A/B experiment                | Multivariate (`by: user_id` + flag salt)   | `checkout-cta: [control: 50%, var-a: 25%, var-b: 25%]`    |
| Subsystem circuit breaker     | Permanent Ops Kill Switch                  | `enable-recommendations-widget: true → false` on DB spike |

| Tool                     | Type               | Notes                                                          |
| ------------------------ | ------------------ | -------------------------------------------------------------- |
| LaunchDarkly             | SaaS               | Industry standard, streaming SSE + Relay Proxy, expensive      |
| OpenFeature              | CNCF Standard SDK  | Vendor-neutral API spec so you can swap flag providers cleanly |
| Unleash / Flagsmith      | Open source / SaaS | Self-hostable, supports local evaluation in server SDKs        |
| PostHog                  | SaaS + self-hosted | Combines feature flags, session replay, and product analytics  |
| Custom (Redis + SSE)     | DIY                | Great for simple kill switches and tenant gates                |
