# Subscription & Billing

## What Is It?

Subscription billing is recurring revenue — customers pay on a regular schedule (monthly, yearly) for ongoing access to your product or service. Think Netflix, Spotify, SaaS tools like Slack or Notion. As a developer, you're building the plan selection, payment collection, and the logic that decides what happens when a payment fails, a customer upgrades, or a trial expires.

## Why Should You Care?

Subscriptions are the dominant business model for modern SaaS. Most of the web apps you'll build for companies will have some form of recurring billing. The business logic is deceptively complex — proration, dunning, plan changes mid-cycle, tax calculations, and free trials all have subtle edge cases that can cost real money if you get them wrong.

## How It Works (The Business Flow)

### Signing Up

1. User picks a plan (Free, Pro, Enterprise)
2. User enters payment method (credit card, usually)
3. System creates a subscription with the payment gateway (Stripe, etc.)
4. First payment is charged immediately (or after trial period)
5. User gets access to the features included in their plan

### The Billing Cycle

1. On each billing date, the gateway automatically charges the customer
2. If successful → invoice generated → receipt emailed → subscription stays active
3. If failed → retry logic kicks in (see "Dunning" below)
4. Gateway sends a webhook to your server for every event (payment succeeded, failed, etc.)

### Plan Changes (Upgrades / Downgrades)

**Upgrading mid-cycle (e.g., Basic → Pro):**

1. Customer clicks "Upgrade"
2. System calculates proration: "You've used 15 days of your Basic plan. Here's the credit. The Pro plan costs X more."
3. Customer is charged the prorated difference immediately (or on next invoice)
4. Access to Pro features is granted right away

**Downgrading:**

1. Customer clicks "Downgrade"
2. Usually takes effect at the end of the current billing period (so they keep access until they've paid for)
3. Next invoice reflects the lower plan price

### Free Trials

1. User signs up for a trial (7 days, 14 days, 30 days)
2. Some trials require a credit card upfront, some don't
3. During trial, user has full (or limited) access
4. When trial ends: if card is on file → auto-charge and start subscription. If no card → account is downgraded or locked
5. Send reminder emails before trial expires (3 days out, 1 day out)

### Cancellation

1. Customer clicks "Cancel"
2. Two options:
   - **Cancel at period end**: Keep access until the current period expires, then stop billing
   - **Cancel immediately**: Stop access and billing now, possibly with a prorated refund
3. Most SaaS companies use "cancel at period end" — it's less jarring and sometimes customers come back before the period ends

### Dunning (Failed Payment Recovery)

1. Payment fails (expired card, insufficient funds)
2. System retries automatically (typically: retry after 3 days, 5 days, 7 days)
3. Send email to customer: "Your payment failed, please update your card"
4. If all retries fail → subscription is paused or cancelled
5. Good dunning can recover 20-40% of failed payments

## Key Terms You'll Hear

| Term                    | What It Means                                                                                            |
| ----------------------- | -------------------------------------------------------------------------------------------------------- |
| **MRR**                 | Monthly Recurring Revenue — the holy metric for subscription businesses                                  |
| **ARR**                 | Annual Recurring Revenue — MRR × 12                                                                      |
| **Churn**               | Percentage of customers who cancel per period. 5% monthly churn = you lose half your customers in a year |
| **Proration**           | Adjusting charges when a customer changes plans mid-cycle                                                |
| **Dunning**             | The process of recovering failed payments through retries and emails                                     |
| **Seat-Based Pricing**  | Charging per user (e.g., $10/user/month). Common in B2B SaaS                                             |
| **Usage-Based Pricing** | Charging based on consumption (API calls, storage, compute hours)                                        |
| **Tiered Pricing**      | Different price per unit at different volume levels                                                      |
| **Flat-Rate Pricing**   | One price for everything. Simple but less flexible                                                       |
| **Freemium**            | Free tier with limited features + paid tiers with more. Not the same as a free trial                     |
| **Invoice**             | A formal billing document sent to the customer for each charge                                           |
| **Billing Period**      | The time between charges (monthly, quarterly, annually)                                                  |
| **Grace Period**        | Extra time given after a failed payment before cutting off access                                        |
| **Entitlements**        | What features/resources a plan includes (e.g., Pro plan gets 100GB storage)                              |
| **Coupon / Discount**   | A reduction applied to the subscription price (percentage or fixed amount, limited or ongoing)           |
| **Entitlements Engine** | An internal service decoupled from Stripe/PSP billing state that resolves feature flags and quotas from plans, trials, grace periods, and enterprise contract overrides |
| **Hard vs. Soft Decline** | Permanent card failures (`stolen_card`, `invalid_account` — never retry) vs. temporary failures (`insufficient_funds`, `issuer_unavailable` — eligible for smart dunning) |
| **Billing-Cycle Anchor** | The fixed reference day-of-month (e.g., the 31st) from which all future recurring billing dates are calculated |
| **Metering Watermark**  | The timestamp cut-off boundary separating usage events included in the current closing invoice from late-arriving telemetry rolled into the next period |
| **Credit Note**         | An accounting document that reduces or reverses the amount owed on an already-finalized invoice without mutating historical invoice records |

## Common Patterns

### Pattern 1: Plan-Based (Most Common)

Fixed plans with fixed prices. Free → Pro → Enterprise. Each plan has a defined set of features.

**When it's used:** Most SaaS products. Simple for customers to understand.

**Trade-off:** Hard to capture value from heavy users. Light users might feel overpaying.

### Pattern 2: Seat-Based

Charge per user. The more team members, the higher the bill.

**When it's used:** Collaboration tools (Slack, Notion, Jira).

**Trade-off:** Customers game the system (sharing accounts). You need to decide: what counts as a "seat"?

### Pattern 3: Usage-Based

Charge for what you use. Like a utility bill.

**When it's used:** Infrastructure (AWS), API services (Twilio), AI APIs (OpenAI).

**Trade-off:** Revenue is unpredictable. Customers may fear surprise bills. You need metering infrastructure.

### Pattern 4: Hybrid

Base plan + usage overage. "Pro plan includes 10,000 API calls. After that, $0.01 per call."

**When it's used:** The best-of-both-worlds approach. Increasingly popular.

**Trade-off:** Billing logic is the most complex. Clear communication is essential so customers understand what they'll pay.

## Gotchas & Edge Cases

- **Proration math is tricky**: If a customer upgrades from $10/month to $20/month on day 15 of a 30-day cycle, how much do you charge? ($5 credit + $10 charge = $5 net). Let your payment gateway handle this.
- **Timezone issues**: When does a billing cycle start? Midnight in which timezone? Be consistent.
- **Annual vs monthly switching**: Customer on annual plan wants to switch to monthly mid-year. Do you refund the remaining annual balance? What if they got a discount for annual?
- **Grandfathering**: When you raise prices, existing customers usually keep their old price. Your billing system needs to support this.
- **Multiple subscriptions**: Can a user have more than one active subscription? (e.g., a personal plan and a team plan). This adds complexity.
- **Tax on subscriptions**: Subscription tax rules differ by jurisdiction. Digital services are taxed differently than physical goods in many places.
- **Free trial abuse**: Users sign up for a trial, cancel, create a new account, repeat. You need device fingerprinting or card uniqueness checks.
- **Webhook reliability**: Your webhook handler must be idempotent. Stripe may send the same event multiple times.

## Industry War Stories & Non-Obvious Best Practices

### 1. Decoupling Billing State from an Internal Entitlements Engine

The single most expensive architectural mistake in SaaS is scattering `if (user.stripe_subscription_status === 'active' && user.stripe_plan === 'pro')` across 50 API endpoints.

Within six months of launch, business reality breaks that `if` statement:
- **Enterprise Wire Transfers (Net-60)**: Your biggest $120K/year customer doesn't use Stripe credit cards — they pay via quarterly ACH/wire after signing a DocuSign MSA.
- **Sales-Negotiated Custom Overrides**: An Enterprise customer buys the standard `Pro` plan ($99/mo for 10 seats) plus a custom addendum granting `max_api_keys = 50` and `sso_enabled = true`.
- **Payment Webhook Lags & Dunning Grace Periods**: When a renewal card charge fails on Friday night, `stripe_subscription_status` flips to `past_due`. If your app immediately locks out a 200-person company because the CFO's corporate card expired, you will lose the customer on Monday morning.
- **Goodwill / Comp Extensions**: Customer Support needs to grant 14 days of free Pro access to apologize for an outage without touching Stripe's billing ledger.

```html preview title="Decoupling Billing State from an Internal Entitlements"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Decoupling Billing State from an Internal Entitlements</title>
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
      max-width: 1132px;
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
    svg { display: block; width: 100%; min-width: 1132px; }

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
    <h1>Decoupling Billing State from an Internal Entitlements</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1132 460" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-subscription-billing-0-0-title 04-subscription-billing-0-0-desc">
        <title id="04-subscription-billing-0-0-title">Decoupling Billing State from an Internal Entitlements</title>
        <desc id="04-subscription-billing-0-0-desc">Architecture diagram for 1. Decoupling Billing State from an Internal Entitlements illustrating relationships across Stripe Webhooks (Self-Serve Card), Billing Adapter, CRM / NetSuite (Enterprise Net-60 Contract), CS Adm</desc>
        <defs>
          <pattern id="04-subscription-billing-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-subscription-billing-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-subscription-billing-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-subscription-billing-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-subscription-billing-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-subscription-billing-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 224,82 H 256 Q 264,82 264,90 V 167 Q 264,175 272,175 H 344" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-subscription-billing-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 244,186 H 275 Q 280,186 280,191 V 192 Q 280,197 285,197 H 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 224,290 H 288 Q 296,290 296,298 V 336 Q 296,344 304,344 H 508 Q 516,344 516,336 V 209 Q 516,201 524,201 H 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 496,190 H 527 Q 532,190 532,185 V 184 Q 532,179 537,179 H 588" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-subscription-billing-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 788,182 H 802 Q 808,182 808,188 V 188 Q 808,194 814,194 H 880" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-subscription-billing-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 224,82 H 256 Q 264,82 264,90 V 167 Q 264,175 272,175 H 344"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: Stripe Webhooks, CRM / NetSuite, CS Admin Override">
          <rect class="dd-mask" x="72" y="48" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-external" x="72" y="48" width="152" height="68" rx="6" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
          <rect class="dd-tag-soft" x="80" y="54" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.25)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="94" y="63" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">EXT</text>
          <text class="dd-txt-ink" x="148" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Stripe Webhooks</text>
          <text class="dd-txt-muted" x="148" y="103" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Self-Serve Card)</text>
          <rect class="dd-mask" x="48" y="152" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="152" width="196" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="158" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="167" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="146" y="189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CRM / NetSuite</text>
          <text class="dd-txt-muted" x="146" y="207" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Enterprise Net-60 Contract)</text>
          <rect class="dd-mask" x="64" y="256" width="160" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="256" width="160" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="72" y="262" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="86" y="271" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="144" y="293" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">CS Admin Override</text>
          <text class="dd-txt-muted" x="144" y="311" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Comp / Custom Quota)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Billing Adapter">
          <rect class="dd-mask" x="344" y="148" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="344" y="148" width="152" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="352" y="154" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="368" y="163" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="420" y="197" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Billing Adapter</text>
          <text class="dd-wm-accent" x="488" y="218" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: Entitlements Store">
          <rect class="dd-mask" x="588" y="148" width="200" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="588" y="148" width="200" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <rect class="dd-tag-muted" x="596" y="154" width="28" height="12" rx="2" fill="transparent" stroke="rgba(79,93,117,0.45)" stroke-width="0.8"/>
          <text class="dd-txt-muted" x="610" y="163" fill="#4f5d75" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DB</text>
          <text class="dd-txt-ink" x="688" y="189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Entitlements Store</text>
          <text class="dd-txt-muted" x="688" y="207" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">features, limits, grace_until</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Product API Middleware">
          <rect class="dd-mask" x="880" y="152" width="196" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="880" y="152" width="196" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="888" y="158" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="902" y="167" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="978" y="189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Product API Middleware</text>
          <text class="dd-txt-muted" x="978" y="207" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">canAccess(org, &#x27;sso&#x27;)</text>
        </g>
        <line class="dd-rule" x1="40" y1="408" x2="1092" y2="408" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="424" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-external" x="40" y="436" width="14" height="10" rx="2" fill="rgba(45,49,66,0.03)" stroke="rgba(45,49,66,0.30)" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="444" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">External / edge</text>
        <rect class="dd-box-backend" x="160" y="436" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="444" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="275" y="436" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="444" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-store" x="395" y="436" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="415" y="444" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

**Production Pattern**: Product code **never** queries billing tables or PSP concepts. Product code calls an internal **Entitlements Engine** (`entitlements.check(org_id, 'max_seats')`), which evaluates an effective snapshot combining:
1. Base Plan Catalog (`plan_id = 'pro'`)
2. Per-Org Overrides (`override_json = {"sso": true, "max_seats": 25}`)
3. Access Window (`active_until` or `grace_period_until > now()`, giving `past_due` accounts a 7–14 day bannered grace window before hard-locking features).

### 2. Smart Dunning: Hard vs. Soft Decline Classification & Card-Network Retry Fines

Naive dunning cron jobs retry every failed subscription invoice on a fixed schedule (Day +1, +3, +5, +7, +14). **Doing this blindly violates Visa and Mastercard network rules and gets your merchant account fined.**

Card networks classify decline codes (ISO 8583 / PSP decline codes) into two strict categories:

| Decline Category | Example Codes | Card Network Rule & Retry Strategy |
| ---------------- | ------------- | ---------------------------------- |
| **Hard Decline (Permanent)** | `stolen_card`, `lost_card`, `invalid_account_number`, `pickup_card`, `transaction_not_permitted` | **0 Retries Allowed.** Immediately halt automatic billing, mark payment method invalid, and email user to add a new card. Retrying hard declines triggers Visa/MC **"Misuse of Authorization System"** fines ($0.10–$1.00+ per retry after limit). |
| **Soft Decline (Temporary)** | `insufficient_funds`, `exceeds_withdrawal_limit`, `do_not_honor` (generic), `issuer_unavailable` | **Smart Dunning Eligible** (max **15 retries over 30 days** under Visa rules). Schedule retries aligned with payday cycles (1st and 15th of the month, or Friday mornings in the cardholder's local timezone). |

### 3. Billing-Cycle Anchor Drift & Mid-Cycle Upgrade/Downgrade Proration Exploits

Two calendar and proration bugs routinely corrupt SaaS revenue:

1. **The `Jan 31 -> Feb 28 -> Mar 28` Anchor Drift Bug**:
   - Customer subscribes to a monthly plan on **January 31**.
   - February only has 28 days, so the second invoice correctly fires on **February 28**.
   - If your scheduler calculates the next billing date as `last_billed_at + 1 month` (`Feb 28 + 1 month`), the third invoice fires on **March 28** — permanently drifting the customer's billing day from the 31st to the 28th (costing them 3 days/month and breaking contract terms).
   - **Fix**: Store an immutable `billing_cycle_anchor_day = 31` (or anchor timestamp). Always compute the $N$-th period end as $\min(\text{anchor\_day}, \text{days\_in\_month}(Y, M))$ so billing snaps back to **March 31**.
2. **The Weekend Upgrade / Downgrade Proration Exploit**:
   - A user on the $10/mo Basic plan upgrades to the $500/mo Enterprise plan on Friday at 5:00 PM, exports 100,000 leads using Enterprise bulk-export, and downgrades back to the $10/mo Basic plan on Sunday at 6:00 PM.
   - If your system applies **both** upgrades and downgrades immediately with daily proration credits, the attacker just got full Enterprise bulk-export for $\frac{2}{30} \times \$500 \approx \$33$.
   - **Fix**: Apply **Upgrades immediately** (charging the prorated positive delta upfront), but schedule **Downgrades to take effect at `current_period_end`** (no mid-cycle credit refunds), OR enforce non-prorated minimum consumption commitments on bursty features like bulk exports.

### 4. Usage-Based Metering Watermarks & Late-Arriving Telemetry After Invoice Finalization

In usage-based or hybrid SaaS (charging per API call, GB-hour, or AI token), raw telemetry volume is too high to hit your billing database synchronously. Instead, events flow through Kafka/Kinesis into an aggregation pipeline that periodically pushes usage summaries to the billing engine.

What happens when a customer's monthly billing period closes at **`2026-03-31 23:59:59 UTC`**, and how do you handle telemetry that arrives 2 hours late due to a regional worker queue backlog?

```html preview title="Usage-Based Metering Watermarks & Late-Arriving Telemet"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Usage-Based Metering Watermarks &amp; Late-Arriving Telemet</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="4" data-step-current="4" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Sequence · Product Growth</p>
    <h1>Usage-Based Metering Watermarks &amp; Late-Arriving Telemet</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 428" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="04-subscription-billing-1-1-title 04-subscription-billing-1-1-desc">
        <title id="04-subscription-billing-1-1-title">Usage-Based Metering Watermarks &amp; Late-Arriving Telemet</title>
        <desc id="04-subscription-billing-1-1-desc">Sequence diagram for 4. Usage-Based Metering Watermarks &amp; Late-Arriving Telemet illustrating relationships across API Worker Nodes, Metering Aggregator (Idempotent), Billing / Invoice Engine.</desc>
        <defs>
          <pattern id="04-subscription-billing-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="04-subscription-billing-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="04-subscription-billing-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="04-subscription-billing-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="04-subscription-billing-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#04-subscription-billing-1-1-dots)" opacity="0.55"/>
        <line class="dd-line-soft" x1="184" y1="108" x2="184" y2="352" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="396" y1="108" x2="396" y2="352" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <line class="dd-line-soft" x1="612" y1="108" x2="612" y2="352" stroke="rgba(45,49,66,0.22)" stroke-width="1" stroke-dasharray="3,3"/>
        <g data-motion-item data-step="1" aria-label="Step 1: API Worker Nodes to Metering Aggregator">
          <line class="dd-line-link" x1="184" y1="152" x2="396" y2="152" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#04-subscription-billing-1-1-arrow-link)"/>
          <rect class="dd-mask" x="232" y="133" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-link" x="290" y="142" fill="#2e5aa8" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">USAGE BATCH (EVENT…</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Metering Aggregator to Billing / Invoice Engine">
          <line class="dd-line-muted" x1="396" y1="200" x2="612" y2="200" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-subscription-billing-1-1-arrow)"/>
          <rect class="dd-mask" x="442" y="181" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="504" y="190" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PUSH FINAL ROLLUP F…</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Billing / Invoice Engine to Billing / Invoice Engine">
          <path class="dd-line-muted" d="M 612 248 H 648 V 272 H 614" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#04-subscription-billing-1-1-arrow)"/>
          <rect class="dd-mask" x="656" y="254" width="116" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-muted" x="714" y="263" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">FINALIZE INVOICE &amp;…</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Step 4: API Worker Nodes to Metering Aggregator">
          <line class="dd-line-accent" x1="184" y1="304" x2="396" y2="304" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-subscription-billing-1-1-arrow-accent)"/>
          <rect class="dd-mask" x="228" y="285" width="124" height="12" rx="2" fill="#f5f5f5"/>
          <text class="dd-txt-accent" x="290" y="294" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">STRAGGLER BATCH (EV…</text>
        </g>
        <rect class="dd-mask" x="112" y="32" width="144" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-input" x="112" y="32" width="144" height="76" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <rect class="dd-tag-soft" x="120" y="38" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
        <text class="dd-txt-soft" x="138" y="47" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">ACTOR</text>
        <text class="dd-txt-ink" x="184" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">API Worker Nodes</text>
        <rect class="dd-mask" x="312" y="32" width="168" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-focal" x="312" y="32" width="168" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <rect class="dd-tag-focal" x="320" y="38" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
        <text class="dd-txt-accent" x="336" y="47" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
        <text class="dd-txt-ink" x="396" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Metering Aggregator</text>
        <text class="dd-txt-muted" x="396" y="84" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Idempotent</text>
        <rect class="dd-mask" x="536" y="32" width="152" height="76" rx="6" fill="#f5f5f5"/>
        <rect class="dd-box-backend" x="536" y="32" width="152" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <rect class="dd-tag-ink" x="544" y="38" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
        <text class="dd-txt-ink" x="558" y="47" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
        <text class="dd-txt-ink" x="612" y="68" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Billing / Invoice</text>
        <text class="dd-txt-ink" x="612" y="83" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Engine</text>
        <line class="dd-rule" x1="40" y1="376" x2="920" y2="376" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="392" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <line class="dd-line-link" x1="40" y1="408" x2="68" y2="408" stroke="#2e5aa8" stroke-width="1.2" marker-end="url(#04-subscription-billing-1-1-arrow-link)"/>
        <text class="dd-txt-muted" x="76" y="411" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Request / call</text>
        <line class="dd-line-muted" x1="184" y1="408" x2="212" y2="408" stroke="#4f5d75" stroke-width="1.2" stroke-dasharray="5,4" marker-end="url(#04-subscription-billing-1-1-arrow)"/>
        <text class="dd-txt-muted" x="220" y="411" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Reply / async</text>
        <line class="dd-line-accent" x1="324" y1="408" x2="352" y2="408" stroke="#bf4520" stroke-width="1.4" marker-end="url(#04-subscription-billing-1-1-arrow-accent)"/>
        <text class="dd-txt-muted" x="360" y="411" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Headline outcome</text>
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

1. **Idempotent Event Ingestion (`idempotency_key` + `event_timestamp`)**: Every metered event must carry a deterministic UUID (`request_id`) and the actual `event_timestamp` when the work occurred (not when the queue processed it). Deduplicate in a sliding window store or ClickHouse/Postgres `ON CONFLICT DO NOTHING`.
2. **Invoice Finalization Grace Window (Watermark Delay)**: Never finalize and charge a usage-based invoice at `00:00:01` on the 1st of the month. Keep the closed period's invoice in **`draft`** status for a **1-to-4 hour grace watermark** so in-flight queue partitions can drain all events with `event_timestamp <= period_end`.
3. **Never Mutate Finalized Invoices**: Once an invoice transitions from `draft` to `finalized`/`paid`, it is an immutable legal tax document. Any straggler usage events arriving after the 4-hour watermark must either be written to a rollover adjustment ledger item on the **next month's invoice** or absorbed if below a de minimis threshold (or, for overcharges, corrected via a formal **Credit Note**).

## Quick Reference

| Scenario                      | Recommended Approach                                                                         |
| ----------------------------- | -------------------------------------------------------------------------------------------- |
| Starting out                  | Simple plan-based pricing (2-3 tiers)                                                        |
| B2B SaaS                      | Seat-based + plan tiers backed by a decoupled internal Entitlements Engine                   |
| API / Infrastructure          | Usage-based or hybrid with idempotent event keys + 2–4h invoice finalization watermark       |
| Free trial                    | 14 days with card required → higher conversion + card fingerprint deduplication              |
| Failed payments (Dunning)     | Classify Hard vs. Soft declines; never retry hard declines; retry soft declines ≤15x/30d     |
| Plan changes                  | Upgrades immediate with upfront proration; Downgrades scheduled at `current_period_end`      |
| Monthly billing dates         | Pin to immutable `billing_cycle_anchor_day` so Jan 31 -> Feb 28 snaps back to Mar 31         |
| Cancellation & Accounting     | Cancel at period end + use immutable Credit Notes (never edit finalized tax invoices)        |
| Revenue tracking              | Track MRR, ARR, voluntary vs. involuntary churn rate, LTV, CAC                               |

