# Every SaaS & Marketplace Is Built from Six Irreducible Bricks

> [!IMPORTANT]
> **Mental Model Thesis**: Peel back the UI chrome of ten thousand B2B SaaS products, fintech rails, and two-sided marketplaces, and their messy domain rules boil down to **six irreducible primitives**. Master the invariants of these six bricks once, and no unfamiliar industry vertical—from ride-hailing dispatch to metered AI inference—can ever mystify you again.

## Why Domain Nouns Deceive Engineers

Product requirements arrive disguised in industry-specific nouns: *Trips, Surge Fares, Escrows, Seats, Flash-Sale Vouchers, Prompt Credits*. When engineers model those nouns directly as naive CRUD tables, every edge case spawns ad-hoc boolean flags (`is_paid`, `is_refunded_partially`, `has_override`) until combinatorial explosion brings velocity to a halt.

Senior architects run an instant mental X-ray. Under the hood, a loyalty wallet, a warehouse SKU count, and a prepaid LLM credit balance are **isomorphic**: all three reify a conserved quantity governed by an append-only ledger. Once you separate ephemeral domain skin from canonical domain physics, ninety percent of business bugs disappear before a single migration runs.

<figure>
  <svg viewBox="0 0 760 206" width="100%" height="206" role="img" aria-label="Domain X-Ray separating thin UI domain skin from the six irreducible business primitives underneath">
    <rect x="16" y="14" width="728" height="54" rx="10" fill="rgba(244,63,94,0.10)" stroke="#f43f5e" stroke-width="1.5" />
    <text x="36" y="37" font-size="12" font-weight="700" fill="#f43f5e">SURFACE DOMAIN SKIN (10% VENEER — EPHEMERAL NOUNS)</text>
    <text x="36" y="55" font-size="12" fill="currentColor">"Request Ride"  |  "Checkout Cart"  |  "Share Workspace Doc"  |  "Claim Flash Deal"  |  "Stream Completion Tokens"</text>
    <line x1="140" y1="70" x2="140" y2="100" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 3" />
    <line x1="380" y1="70" x2="380" y2="100" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 3" />
    <line x1="620" y1="70" x2="620" y2="100" stroke="currentColor" stroke-width="1.5" stroke-dasharray="3 3" />
    <rect x="16" y="102" width="728" height="90" rx="12" fill="rgba(14,165,233,0.10)" stroke="#0ea5e9" stroke-width="1.8" />
    <text x="36" y="126" font-size="12" font-weight="700" fill="#0ea5e9">CANONICAL DOMAIN PHYSICS (90% INVARIANTS — SIX IRREDUCIBLE BRICKS)</text>
    <rect x="34" y="138" width="108" height="38" rx="7" fill="rgba(139,92,246,0.16)" stroke="#8b5cf6" stroke-width="1.2" />
    <text x="88" y="161" font-size="11" font-weight="700" text-anchor="middle" fill="currentColor">1. Identity</text>
    <rect x="151" y="138" width="108" height="38" rx="7" fill="rgba(14,165,233,0.16)" stroke="#0ea5e9" stroke-width="1.2" />
    <text x="205" y="161" font-size="11" font-weight="700" text-anchor="middle" fill="currentColor">2. Lifecycle FSM</text>
    <rect x="268" y="138" width="108" height="38" rx="7" fill="rgba(16,185,129,0.16)" stroke="#10b981" stroke-width="1.2" />
    <text x="322" y="161" font-size="11" font-weight="700" text-anchor="middle" fill="currentColor">3. Ledger</text>
    <rect x="385" y="138" width="108" height="38" rx="7" fill="rgba(245,158,11,0.16)" stroke="#f59e0b" stroke-width="1.2" />
    <text x="439" y="161" font-size="11" font-weight="700" text-anchor="middle" fill="currentColor">4. Async Saga</text>
    <rect x="502" y="138" width="108" height="38" rx="7" fill="rgba(244,63,94,0.16)" stroke="#f43f5e" stroke-width="1.2" />
    <text x="556" y="161" font-size="11" font-weight="700" text-anchor="middle" fill="currentColor">5. Policy Gate</text>
    <rect x="619" y="138" width="108" height="38" rx="7" fill="rgba(99,102,241,0.16)" stroke="#6366f1" stroke-width="1.2" />
    <text x="673" y="161" font-size="11" font-weight="700" text-anchor="middle" fill="currentColor">6. Audit Log</text>
  </svg>
  <figcaption>Surface features masquerade as bespoke inventions, yet every production flow compiles down to the same six orthogonal engines.</figcaption>
</figure>

---

## Interactive Blueprint: Deconstruct Any Product into Six Bricks

Click any real-world product below to fire an architectural X-ray. Watch how seemingly unrelated apps light up exact combinations of the **Six Universal Business Primitives**—and click any brick card to inspect its core invariant and naive failure mode.

```html preview title="Product Deconstructor: Click Any App to Reveal Its 6 Underlying Bricks"
<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<style>
  :root {
    --bg: #f8fafc;
    --panel: #ffffff;
    --panel-alt: #f1f5f9;
    --ink: #0f172a;
    --muted: #475569;
    --border: rgba(15, 23, 42, 0.12);
    --accent: var(--docs-accent, #0284c7);
    --trace-idle: rgba(100, 116, 139, 0.22);
    --c-id: #8b5cf6;
    --c-fsm: #0ea5e9;
    --c-ldg: #10b981;
    --c-sag: #f59e0b;
    --c-pol: #f43f5e;
    --c-aud: #6366f1;
  }
  @media (prefers-color-scheme: dark) {
    :root:not([data-theme="light"]) {
      --bg: #0c1017;
      --panel: #151b26;
      --panel-alt: #1d2533;
      --ink: #e2e8f0;
      --muted: #94a3b8;
      --border: rgba(255, 255, 255, 0.11);
      --trace-idle: rgba(148, 163, 184, 0.18);
    }
  }
  :root[data-theme="dark"], .dark {
    --bg: #0c1017;
    --panel: #151b26;
    --panel-alt: #1d2533;
    --ink: #e2e8f0;
    --muted: #94a3b8;
    --border: rgba(255, 255, 255, 0.11);
    --trace-idle: rgba(148, 163, 184, 0.18);
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0;
    padding: 0;
    height: auto;
    background: var(--bg);
    color: var(--ink);
    font-family: -apple-system, BlinkMacSystemFont, "Inter", "Segoe UI", sans-serif;
    font-size: 13px;
    line-height: 1.45;
  }
  .shell {
    padding: 16px 18px;
    max-width: 960px;
    margin: 0 auto;
  }
  .app-bar {
    display: flex;
    flex-wrap: wrap;
    gap: 7px;
    margin-bottom: 14px;
  }
  .app-btn {
    display: inline-flex;
    align-items: center;
    gap: 7px;
    padding: 7px 12px;
    border-radius: 9px;
    border: 1px solid var(--border);
    background: var(--panel);
    color: var(--ink);
    font-size: 12.5px;
    font-weight: 650;
    cursor: pointer;
    transition: all 0.18s ease;
  }
  .app-btn:hover {
    border-color: var(--accent);
    transform: translateY(-1px);
  }
  .app-btn.active {
    background: var(--ink);
    color: var(--bg);
    border-color: var(--ink);
    box-shadow: 0 4px 14px rgba(0, 0, 0, 0.16);
  }
  .app-dot {
    width: 8px;
    height: 8px;
    border-radius: 999px;
    background: var(--accent);
  }
  .app-btn.active .app-dot {
    background: #38bdf8;
    box-shadow: 0 0 8px #38bdf8;
  }
  .stage {
    display: grid;
    grid-template-columns: 235px 54px 1fr;
    align-items: stretch;
    gap: 0;
  }
  @media (max-width: 720px) {
    .stage {
      grid-template-columns: 1fr;
      gap: 10px;
    }
    .conduit-svg { display: none; }
  }
  .hub-card {
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 12px;
    padding: 14px;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    position: relative;
    overflow: hidden;
  }
  .hub-tag {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10.5px;
    font-weight: 700;
    letter-spacing: 0.05em;
    text-transform: uppercase;
    color: var(--accent);
    margin-bottom: 4px;
  }
  .hub-title {
    font-size: 16px;
    font-weight: 800;
    margin: 0 0 6px 0;
    letter-spacing: -0.01em;
  }
  .hub-surface {
    background: var(--panel-alt);
    border-radius: 8px;
    padding: 8px 10px;
    margin-bottom: 10px;
    border-left: 3px solid var(--accent);
  }
  .hub-label {
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    color: var(--muted);
    letter-spacing: 0.04em;
  }
  .hub-action {
    font-size: 12px;
    font-weight: 600;
    margin-top: 2px;
  }
  .hub-xray {
    font-size: 12px;
    color: var(--muted);
    line-height: 1.45;
  }
  .conduit-svg {
    width: 54px;
    height: 100%;
    min-height: 290px;
    overflow: visible;
  }
  .trace-bg {
    fill: none;
    stroke: var(--trace-idle);
    stroke-width: 1.6;
  }
  .trace-glow {
    fill: none;
    stroke-width: 2.4;
    stroke-linecap: round;
    stroke-dasharray: 8 10;
    animation: flowPulse 1.15s linear infinite;
    opacity: 0;
    transition: opacity 0.25s ease;
  }
  .trace-glow.lit { opacity: 0.95; }
  @keyframes flowPulse {
    from { stroke-dashoffset: 36; }
    to { stroke-dashoffset: 0; }
  }
  .bricks-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 9px;
  }
  @media (max-width: 520px) {
    .bricks-grid { grid-template-columns: 1fr; }
  }
  .brick {
    background: var(--panel);
    border: 1.5px solid var(--border);
    border-radius: 11px;
    padding: 10px 12px;
    cursor: pointer;
    transition: transform 0.18s ease, border-color 0.2s ease, box-shadow 0.2s ease;
    position: relative;
  }
  .brick:hover {
    transform: translateY(-1px);
  }
  .brick.lit {
    border-color: var(--brick-color);
    box-shadow: 0 0 0 1px color-mix(in srgb, var(--brick-color) 32%, transparent),
                0 6px 18px -8px color-mix(in srgb, var(--brick-color) 45%, transparent);
  }
  .brick.selected {
    background: color-mix(in srgb, var(--brick-color) 9%, var(--panel));
  }
  .brick-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 6px;
    margin-bottom: 4px;
  }
  .brick-name {
    font-size: 12.5px;
    font-weight: 750;
    display: flex;
    align-items: center;
    gap: 6px;
  }
  .brick-code {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10px;
    font-weight: 700;
    padding: 1px 5px;
    border-radius: 4px;
    background: color-mix(in srgb, var(--brick-color) 16%, transparent);
    color: var(--brick-color);
  }
  .role-pill {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 9.5px;
    font-weight: 700;
    padding: 2px 6px;
    border-radius: 999px;
    background: color-mix(in srgb, var(--brick-color) 15%, transparent);
    color: var(--brick-color);
    text-transform: uppercase;
  }
  .brick-mapping {
    font-size: 11.5px;
    color: var(--muted);
    line-height: 1.38;
  }
  .inspector {
    margin-top: 12px;
    background: var(--panel);
    border: 1px solid var(--border);
    border-radius: 10px;
    padding: 10px 14px;
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
  }
  @media (max-width: 640px) {
    .inspector { grid-template-columns: 1fr; gap: 8px; }
  }
  .insp-col-label {
    font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    font-size: 10px;
    font-weight: 700;
    text-transform: uppercase;
    letter-spacing: 0.04em;
    margin-bottom: 2px;
  }
  .insp-good { color: #10b981; }
  .insp-bad { color: #f43f5e; }
  .insp-text {
    font-size: 12px;
    color: var(--ink);
  }
</style>
</head>
<body>
<div class="shell">
  <div class="app-bar" id="appBar" role="tablist" aria-label="Select a product to X-ray"></div>

  <div class="stage">
    <div class="hub-card" id="hubCard"></div>

    <svg class="conduit-svg" viewBox="0 0 54 300" preserveAspectRatio="none" aria-hidden="true">
      <path id="bg-0" class="trace-bg" d="M 0 150 C 26 150, 22 45, 54 45" />
      <path id="bg-1" class="trace-bg" d="M 0 150 C 28 150, 24 62, 54 62" />
      <path id="bg-2" class="trace-bg" d="M 0 150 C 24 150, 26 142, 54 142" />
      <path id="bg-3" class="trace-bg" d="M 0 150 C 26 150, 28 158, 54 158" />
      <path id="bg-4" class="trace-bg" d="M 0 150 C 26 150, 22 242, 54 242" />
      <path id="bg-5" class="trace-bg" d="M 0 150 C 28 150, 24 258, 54 258" />

      <path id="gl-0" class="trace-glow" stroke="var(--c-id)" d="M 0 150 C 26 150, 22 45, 54 45" />
      <path id="gl-1" class="trace-glow" stroke="var(--c-fsm)" d="M 0 150 C 28 150, 24 62, 54 62" />
      <path id="gl-2" class="trace-glow" stroke="var(--c-ldg)" d="M 0 150 C 24 150, 26 142, 54 142" />
      <path id="gl-3" class="trace-glow" stroke="var(--c-sag)" d="M 0 150 C 26 150, 28 158, 54 158" />
      <path id="gl-4" class="trace-glow" stroke="var(--c-pol)" d="M 0 150 C 26 150, 22 242, 54 242" />
      <path id="gl-5" class="trace-glow" stroke="var(--c-aud)" d="M 0 150 C 28 150, 24 258, 54 258" />
    </svg>

    <div class="bricks-grid" id="bricksGrid"></div>
  </div>

  <div class="inspector" id="inspector"></div>
</div>

<script>
(function () {
  var BRICKS = [
    {
      id: 'identity',
      code: 'B1',
      name: 'Identity & Capabilities',
      color: 'var(--c-id)',
      invariant: 'Every mutation resolves (Principal, Capability, Resource) before domain execution.',
      antipattern: 'Scattered if (user.isAdmin) checks hardcoded inside controller routes.'
    },
    {
      id: 'fsm',
      code: 'B2',
      name: 'State Lifecycle',
      color: 'var(--c-fsm)',
      invariant: 'Illegal state transitions are unrepresentable; state advances only via guarded events.',
      antipattern: 'Six independent nullable booleans creating 64 mostly-impossible row combinations.'
    },
    {
      id: 'ledger',
      code: 'B3',
      name: 'Double-Entry Ledger',
      color: 'var(--c-ldg)',
      invariant: 'Sum of all signed postings equals zero; balances are never overwritten in place.',
      antipattern: 'UPDATE accounts SET balance = balance - 50 losing money on timeout or retry.'
    },
    {
      id: 'saga',
      code: 'B4',
      name: 'Async Saga Workflow',
      color: 'var(--c-sag)',
      invariant: 'Every external step is idempotent and paired with a deterministic compensating action.',
      antipattern: 'Synchronous 4-service HTTP chain with dual-writes and zero rollback path.'
    },
    {
      id: 'policy',
      code: 'B5',
      name: 'Policy & Quota Gate',
      color: 'var(--c-pol)',
      invariant: 'Admission checks (rate, risk, entitlement) shed excess load before touching hot state.',
      antipattern: 'Letting flash-sale bots stampede PostgreSQL row locks before checking limits.'
    },
    {
      id: 'audit',
      code: 'B6',
      name: 'Bitemporal Audit Log',
      color: 'var(--c-aud)',
      invariant: 'Separates Event Time from Recorded Time so "state as-of Tuesday" is always replayable.',
      antipattern: 'Overwriting updated_at and mutating rows until billing disputes become unprovable.'
    }
  ];

  var APPS = [
    {
      id: 'uber',
      name: 'Uber Trip',
      domain: 'Two-Sided Dispatch',
      surface: 'Rider taps "Request Comfort ($24.80)"',
      xray: 'Coordinates ephemeral rider-driver matching with a card pre-auth hold, trip state machine, and split payout settlement.',
      roles: ['SCOPED', 'CORE ENGINE', 'ESCROW SPLIT', 'CORE ENGINE', 'SURGE GATE', 'GPS + FARE LOG'],
      mappings: [
        'Rider OAuth token + verified driver regional operating capability.',
        'REQUESTED -> DRIVER_ASSIGNED -> ARRIVED -> IN_PROGRESS -> COMPLETED.',
        'Pre-auth $24.80 hold -> split $19.10 Driver Payable + $5.70 Platform Take.',
        'Match driver -> lock card hold -> dispatch push -> compensate on cancel.',
        'Fraud velocity check + geo-fenced airport pickup eligibility.',
        'Immutable fare recalculation & toll dispute trail.'
      ]
    },
    {
      id: 'stripe',
      name: 'Stripe Checkout',
      domain: 'Fintech Payment Rails',
      surface: 'Merchant calls POST /v1/payment_intents',
      xray: 'Turns flaky card-network messages and duplicate webhooks into balanced, penny-exact merchant settlements.',
      roles: ['RESTRICTED KEY', 'INTENT FSM', 'CORE ENGINE', 'WEBHOOK SAGA', 'RADAR RISK', 'CORE ENGINE'],
      mappings: [
        'Scoped rk_live secret key + Connect account on_behalf_of delegation.',
        'requires_payment_method -> processing -> requires_capture -> succeeded.',
        'Clearing Receivable -> Merchant Pending -> Payout Transit -> Fee Revenue.',
        'Card network auth -> Outbox webhook delivery -> Chargeback reversal saga.',
        'Radar ML fraud score + card-testing velocity circuit breaker.',
        'Bitemporal settlement cutoff ledger for T+2 bank reconciliation.'
      ]
    },
    {
      id: 'notion',
      name: 'Notion Workspace',
      domain: 'Collaborative B2B SaaS',
      surface: 'Guest clicks "Share Block + Upgrade Team"',
      xray: 'Reifies recursive graph permissions (ReBAC), seat-prorated subscription billing, and enterprise compliance logs.',
      roles: ['CORE ENGINE', 'SUBSCRIPTION', 'SEAT PRORATION', 'PROVISIONING', 'CORE ENGINE', 'SOC2 TRAIL'],
      mappings: [
        'Relationship-Based Access Control inheriting Workspace -> Teamspace -> Block.',
        'Trialing -> Active -> Past_Due -> Grace_Period -> Read_Only_Locked.',
        'Prorated seat credit memo when members join or leave mid-cycle.',
        'Invoice charge -> unlock AI add-on -> sync SCIM directory groups.',
        'Plan entitlement gate (guest cap, file upload size, API RPS).',
        'Enterprise audit log of external link shares and permission grants.'
      ]
    },
    {
      id: 'shopee',
      name: 'Shopee Flash Sale',
      domain: 'High-Contention Commerce',
      surface: '500k users tap "Buy Now" on 1,000 AirPods',
      xray: 'Absorbs a thundering herd at the edge, reserves scarce SKU inventory without overselling, and unwinds unpaid carts.',
      roles: ['DEVICE + UID', 'ORDER + TTL', 'SKU LEDGER', 'CORE ENGINE', 'CORE ENGINE', 'PROMO LEDGER'],
      mappings: [
        'Authenticated buyer UID bound to anti-bot device attestation.',
        'RESERVED_CART (10m TTL) -> PAID -> PACKED -> SHIPPED -> ESCROW_RELEASED.',
        'SKU On-Hand -> Reserved Hold (-1) + Voucher Pool debit; zero oversell.',
        'Reserve SKU -> deduct voucher -> await payment -> auto-release on TTL expiry.',
        'Edge token-bucket admission + max-1-per-buyer campaign quota gate.',
        'Append-only campaign subsidy trace for merchant settlement audits.'
      ]
    },
    {
      id: 'aigateway',
      name: 'AI Token Gateway',
      domain: 'Metered Inference API',
      surface: 'Agent streams POST /v1/messages (max_tokens=16k)',
      xray: 'Pre-authorizes worst-case token spend before GPU dispatch, meters streaming chunks, and settles exact micro-cents.',
      roles: ['ORG API KEY', 'STREAM LIFECYCLE', 'CORE ENGINE', 'FALLBACK SAGA', 'CORE ENGINE', 'USAGE LEDGER'],
      mappings: [
        'Org workspace API key scoped to allowed model IDs and spend ceiling.',
        'QUEUED -> PRE_HELD -> STREAMING -> SETTLED (or ABORTED_PARTIAL).',
        'Pre-hold max_tokens budget; release unused delta on [DONE] frame.',
        'Primary region 529 overloaded -> failover provider -> idempotent usage post.',
        'Dual RPM + TPM token-bucket backpressure & prompt-size guardrail.',
        'Per-request prompt/cached/completion token ledger for FinOps chargeback.'
      ]
    }
  ];

  var activeAppIdx = 0;
  var selectedBrickIdx = 2; // Default inspect Double-Entry Ledger

  var appBar = document.getElementById('appBar');
  var hubCard = document.getElementById('hubCard');
  var bricksGrid = document.getElementById('bricksGrid');
  var inspector = document.getElementById('inspector');

  function render() {
    var app = APPS[activeAppIdx];

    appBar.innerHTML = APPS.map(function (a, i) {
      return '<button type="button" class="app-btn ' + (i === activeAppIdx ? 'active' : '') + '" data-app="' + i + '">' +
        '<span class="app-dot"></span>' + a.name + '</button>';
    }).join('');

    hubCard.innerHTML =
      '<div>' +
        '<div class="hub-tag">' + app.domain + '</div>' +
        '<h3 class="hub-title">' + app.name + '</h3>' +
        '<div class="hub-surface">' +
          '<div class="hub-label">User Surface Action</div>' +
          '<div class="hub-action">' + app.surface + '</div>' +
        '</div>' +
        '<div class="hub-xray">' + app.xray + '</div>' +
      '</div>' +
      '<div style="margin-top:10px;font-size:11px;color:var(--muted);font-family:ui-monospace,monospace;">6/6 PRIMITIVES ENGAGED</div>';

    bricksGrid.innerHTML = BRICKS.map(function (b, i) {
      var isSelected = i === selectedBrickIdx;
      return '<div class="brick lit ' + (isSelected ? 'selected' : '') + '" style="--brick-color:' + b.color + '" data-brick="' + i + '">' +
        '<div class="brick-top">' +
          '<span class="brick-name"><span class="brick-code">' + b.code + '</span>' + b.name + '</span>' +
          '<span class="role-pill">' + app.roles[i] + '</span>' +
        '</div>' +
        '<div class="brick-mapping">' + app.mappings[i] + '</div>' +
      '</div>';
    }).join('');

    for (var k = 0; k < 6; k++) {
      var gl = document.getElementById('gl-' + k);
      if (gl) {
        gl.classList.remove('lit');
        void gl.offsetWidth;
        gl.classList.add('lit');
      }
    }

    var sb = BRICKS[selectedBrickIdx];
    inspector.innerHTML =
      '<div>' +
        '<div class="insp-col-label insp-good">' + sb.code + ' ' + sb.name + ' — Invariant Law</div>' +
        '<div class="insp-text">' + sb.invariant + '</div>' +
      '</div>' +
      '<div>' +
        '<div class="insp-col-label insp-bad">Naive CRUD Failure Mode</div>' +
        '<div class="insp-text">' + sb.antipattern + '</div>' +
      '</div>';
  }

  appBar.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-app]');
    if (!btn) return;
    activeAppIdx = Number(btn.getAttribute('data-app'));
    render();
  });

  bricksGrid.addEventListener('click', function (e) {
    var card = e.target.closest('[data-brick]');
    if (!card) return;
    selectedBrickIdx = Number(card.getAttribute('data-brick'));
    render();
  });

  render();
})();
</script>
</body>
</html>
```

---

## Taxonomy of the Six Universal Primitives

Every feature ticket your product manager writes maps onto one or more branches of this canonical mindmap:

```mermaid
mindmap
  root((Six Business Primitives))
    Identity and Capabilities
      Workspace RBAC and ReBAC
      Scoped API Keys and OAuth
      Delegated Support Impersonation
    State Lifecycle
      Order and Ride Status FSM
      Subscription Dunning and Grace
      Approval Gate Transitions
    Double Entry Ledger
      Fintech Wallets and Escrow
      Loyalty Points and Credits
      SKU Inventory Reservations
    Async Saga Workflow
      Transactional Outbox Relay
      Forward and Compensating Steps
      Idempotent Webhook Ingestion
    Policy and Quota Gate
      SaaS Plan Entitlements
      Token Bucket Backpressure
      Fraud Velocity Admission
    Bitemporal Audit Log
      SOC2 Compliance Trail
      Retroactive Fee Adjustments
      Point in Time Dispute Replay
```

---

## Naive CRUD Thinking vs. Staff Primitive Thinking

When AI coding agents generate business logic without domain constraints, they default to **stateful row mutation**—papering over distributed race conditions until balances drift out of lockstep.

| Business Brick | Naive CRUD Trap (Leaky Abstraction) | Mature Primitive Invariant (Single Source of Truth) |
| :--- | :--- | :--- |
| **1. Identity & Capabilities** | Scattering `if (user.role === 'admin')` across 40 handlers | Policy decision point evaluating `(Principal, Capability, Resource)` |
| **2. State Lifecycle** | Five nullable booleans (`is_paid`, `is_canceled`, `is_shipped`) | Explicit finite state machine where illegal states cannot be represented |
| **3. Double-Entry Ledger** | `UPDATE wallets SET balance = balance - 100` in place | Append-only balanced postings ($\sum \Delta = 0$) plus two-phase holds |
| **4. Async Saga Workflow** | `await chargeStripe(); await sendEmail()` with dual-write gaps | Transactional outbox + idempotency keys + compensating rollbacks |
| **5. Policy & Quota Gate** | Querying `COUNT(*)` on primary Postgres tables per request | Atomic token-bucket admission and declarative entitlement matrices |
| **6. Bitemporal Audit Log** | Overwriting rows with `updated_at = NOW()` | Dual timelines (`valid_at` vs `recorded_at`) preserving historical truth |

---

## Deep-Dive Field Guides in This Folder

Explore how to engineer these bricks so partial failures, duplicate retries, and concurrent requests never corrupt domain state:

<cards cols="2">
  <card title="Double-Entry Ledgers, Holds & Conservation Laws" icon="chart" badge="Brick 03" href="./01-DOUBLE-ENTRY-LEDGERS-WALLETS-POINTS-AND-INVENTORY.md">

  Why `UPDATE balance` is a ticking time bomb—and how wallets, escrow holds, SKU inventory, and AI token quotas obey identical zero-sum accounting laws.

  </card>
  <card title="Workflows, Sagas, Outbox & Webhook Idempotency" icon="bolt" badge="Brick 04" href="./02-WORKFLOWS-SAGAS-OUTBOX-AND-WEBHOOK-IDEMPOTENCY.md">

  How to orchestrate multi-service checkouts, survive network timeouts with compensating transactions, eliminate dual-writes, and deflect duplicate webhooks.

  </card>
  <card title="Identity, Capabilities, RBAC/ReBAC & Tenant Walls" icon="shield" badge="Brick 01" href="./03-IDENTITY-CAPABILITIES-RBAC-REBAC-AND-TENANT-WALLS.md">

  How authentication, relationship-based access graphs, scoped capabilities, and row-level tenant boundaries isolate blast radius across multi-tenant SaaS.

  </card>
  <card title="Business Clocks, Bitemporal Ledgers & Entitlement Quotas" icon="clock" badge="Bricks 05 & 06" href="./04-TIME-ZONES-BILLING-PRORATION-AND-ENTITLEMENT-GATES.md">

  Why `updated_at` loses pennies across DST shifts—and how UTC instants, IANA wall clocks, 2D bitemporal planes, and grace leases govern SaaS billing.

  </card>
</cards>

> [!TIP]
> **The Design Litmus Test**: Before reviewing or prompting any new backend service, ask two questions: *Which of the six bricks is this code silently re-inventing?* and *What invariant breaks if the process crashes halfway through line 12 or receives the same request twice?*
