# Food Delivery & On-Demand Services

## What Is It?

A food delivery platform connects three parties: customers who want meals, restaurants that prepare them, and drivers who transport them. Unlike traditional e-commerce where you have hours or days to fulfill an order, food delivery operates on a 30-to-45-minute clock. The food is perishable, the customer is hungry, and every minute of delay degrades the product. You're building a real-time logistics system that coordinates menu availability, order preparation, driver routing, and payment — all under extreme time pressure and with three distinct user experiences to maintain simultaneously.

## Why Should You Care?

Food delivery is one of the most complex consumer applications you can build. It combines marketplace dynamics (two-sided supply and demand), real-time logistics (GPS tracking, dispatch algorithms), dynamic pricing (surge during peak hours), payments (splitting money between platform, restaurant, and driver), and operational complexity (handling a product that literally gets worse with every passing minute). If you've worked on e-commerce, imagine the same problems but where every order has a countdown timer. The patterns you learn here — dispatch matching, real-time state machines, geofencing, ETA estimation — apply directly to ride-hailing, grocery delivery, and any on-demand service.

## How It Works (The Business Flow)

### Restaurant Onboarding

Before a restaurant appears on the platform, it goes through onboarding:

1. **Application**: Restaurant submits business details — name, address, cuisine type, operating hours, business license, food safety certification
2. **Verification**: Platform verifies the business license, inspects food safety documents, and may conduct an in-person visit
3. **Menu Digitization**: The restaurant's menu gets entered into the system. This is often done by an onboarding team using photos of the physical menu, or via a self-serve portal. Each item needs a name, description, price, photo, category, preparation time estimate, and modifier options (size, toppings, spice level)
4. **Integration Setup**: For high-volume restaurants, the platform may integrate directly with the restaurant's POS system so orders flow automatically. Smaller restaurants get a tablet with the platform's restaurant app
5. **Commission Agreement**: The platform and restaurant agree on a commission rate (typically 15-30% per order) and payout terms
6. **Trial Period**: New restaurants may run with limited visibility or a probation period to ensure quality

### Menu Management and Availability

Menus in food delivery are not static. They change constantly:

- **Dayparting**: Different menus for breakfast, lunch, and dinner. A restaurant might serve eggs at 8 AM and burgers at noon
- **Item availability**: The kitchen runs out of an ingredient, so specific items must be marked unavailable in real-time. The restaurant app or tablet lets staff toggle items on and off instantly
- **Modifiers and customization**: Each item can have required modifiers (choose your size) and optional modifiers (add bacon, extra cheese). These affect pricing and preparation time
- **Special menus**: Holiday menus, weekend-only items, limited-time promotions
- **Photos and descriptions**: High-quality food photos significantly increase order rates. Some platforms provide professional photography as part of onboarding

The menu data model is deceptively complex: items belong to categories, have multiple modifier groups, each modifier has its own price delta, and availability can vary by time of day and day of week.

### Order Placement and Validation

When a customer places an order:

1. **Cart validation**: Before checkout, verify every item is still available, the restaurant is still open, and the delivery address is within the restaurant's delivery zone
2. **Price calculation**: Sum item prices, apply modifier price deltas, calculate subtotal, apply promotions or coupons, add delivery fee, add service fee, calculate tax, and compute the final total
3. **Payment authorization**: Place a hold on the customer's payment method for the estimated total (final amount may change if the restaurant modifies the order)
4. **Order creation**: Create the order record with status `placed` and notify the restaurant
5. **Restaurant acceptance**: The restaurant sees the order on their tablet and has a short window (60-90 seconds) to accept or reject it. If they reject it (too busy, item unavailable), the customer is notified and the payment hold is released

### Driver/Rider Dispatch and Matching

Dispatch is the core algorithmic challenge. When a restaurant accepts an order, the system needs to assign a driver:

- **Proximity matching**: Find available drivers near the restaurant, not near the customer. The driver needs to arrive at the restaurant when the food is ready
- **Batching**: If two orders are going to the same area from the same restaurant (or nearby restaurants), assign both to one driver. This improves economics but increases delivery time for one of the orders
- **ETA-aware dispatch**: Don't dispatch a driver immediately if the food takes 20 minutes to prepare. Time the dispatch so the driver arrives just as the food is ready — minimizing driver idle time at the restaurant
- **Driver scoring**: Consider the driver's acceptance rate, ratings, vehicle type (bicycle vs. car), and current workload
- **Broadcast vs. direct assignment**: Some platforms broadcast the order to nearby drivers and let them claim it (first-come-first-served). Others assign directly to the best-matched driver. Direct assignment is more efficient; broadcast gives drivers more autonomy
- **Fallback logic**: If no driver accepts within a timeout, widen the search radius, increase the driver incentive, or notify the customer of a delay

### Real-Time GPS Tracking

Once a driver is assigned, both the customer and the platform track the driver's location:

- **Driver app sends location**: GPS pings every 3-10 seconds via the driver's mobile app. These are pushed to the server via WebSockets or a lightweight protocol
- **Location processing**: Server receives location updates, smooths noisy GPS data, snaps coordinates to roads (map matching), and stores the trajectory
- **Customer-facing map**: The customer sees the driver's position on a map, updated in near real-time. This is typically powered by WebSockets or server-sent events pushing updates to the customer app
- **ETA recalculation**: As the driver moves, the estimated arrival time updates continuously based on actual position, traffic conditions, and remaining route
- **Geofence triggers**: When the driver enters a geofence around the restaurant ("arrived at restaurant") or the customer's address ("arrived at destination"), the system automatically updates the order status

### Surge / Dynamic Pricing

When demand exceeds driver supply, prices go up:

- **Demand signals**: High order volume in a zone, low driver availability, bad weather, major events, peak meal times
- **Surge multiplier**: The delivery fee or service fee increases by a multiplier (1.5x, 2x). Some platforms apply surge to the entire order; others only to the delivery fee
- **Supply incentive**: Higher surge means higher driver earnings, which pulls more drivers into the busy zone
- **Customer transparency**: Show the customer the surge factor before they order. Hiding surge pricing destroys trust and may violate regulations
- **Zone-based calculation**: The city is divided into hexagonal or rectangular zones. Surge is calculated per zone based on local supply-demand balance
- **Cooldown and caps**: Surge multipliers typically have a maximum cap and gradually decrease as supply responds

### Order Lifecycle States

A food delivery order moves through a well-defined state machine:

```html preview title="Order Lifecycle States"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Order Lifecycle States</title>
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
  <main data-motion-root data-motion-mode="reveal" data-step-count="8" data-step-current="8" data-frame="static" data-static-frame="complete">
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>Order Lifecycle States</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 1420" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="33-food-delivery-0-0-title 33-food-delivery-0-0-desc">
        <title id="33-food-delivery-0-0-title">Order Lifecycle States</title>
        <desc id="33-food-delivery-0-0-desc">Architecture diagram for Order Lifecycle States illustrating relationships across placed, accepted, preparing, ready_for_pickup and 8 related components.</desc>
        <defs>
          <pattern id="33-food-delivery-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="33-food-delivery-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="33-food-delivery-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="33-food-delivery-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="33-food-delivery-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#33-food-delivery-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 437,112 V 124 Q 437,132 429,132 H 380 Q 372,132 372,140 V 208" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#33-food-delivery-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 349,272 V 288 Q 349,296 357,296 H 368 Q 376,296 376,304 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 380,436 V 452 Q 380,460 388,460 H 468 Q 476,460 476,468 V 504" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 468,568 V 582 Q 468,588 474,588 H 474 Q 480,588 480,594 V 632" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 464,696 V 716 H 460 V 760" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 470,824 V 837 Q 470,844 477,844 H 477 Q 484,844 484,851 V 888" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 472,952 V 1016" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 472,1080 V 1144" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 472,1208 V 1272" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 472,112 V 140 Q 472,148 480,148 H 558 Q 566,148 566,156 V 208" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 507,112 V 156 Q 507,164 515,164 H 560 a 6,6 0 0,1 12,0 H 656 Q 664,164 664,172 V 304 Q 664,312 656,312 H 599 Q 591,312 591,320 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-food-delivery-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 395,272 V 320 Q 395,328 403,328 H 537 Q 545,328 545,336 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#33-food-delivery-0-0-arrow)"/>
        <path data-motion-item data-step="1" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 437,112 V 124 Q 437,132 429,132 H 380 Q 372,132 372,140 V 208"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: placed, accepted, rejected">
          <rect class="dd-mask" x="396" y="48" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="396" y="48" width="152" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="404" y="54" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="420" y="63" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="472" y="91" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">placed</text>
          <text class="dd-wm-accent" x="540" y="106" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
          <rect class="dd-mask" x="296" y="208" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="296" y="208" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="304" y="214" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="318" y="223" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="372" y="251" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">accepted</text>
          <rect class="dd-mask" x="488" y="208" width="156" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="488" y="208" width="156" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="496" y="214" width="32" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="512" y="223" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">USER</text>
          <text class="dd-txt-ink" x="566" y="245" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">rejected</text>
          <text class="dd-txt-muted" x="566" y="263" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(restaurant declines)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: preparing, cancelled">
          <rect class="dd-mask" x="300" y="372" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="300" y="372" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="308" y="378" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="322" y="387" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="376" y="415" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">preparing</text>
          <rect class="dd-mask" x="492" y="372" width="152" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="492" y="372" width="152" height="68" rx="6" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <rect class="dd-tag-soft" x="500" y="378" width="36" height="12" rx="2" fill="transparent" stroke="rgba(90,101,128,0.40)" stroke-width="0.8"/>
          <text class="dd-txt-soft" x="518" y="387" fill="#5a6580" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">INPUT</text>
          <text class="dd-txt-ink" x="568" y="409" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">cancelled</text>
          <text class="dd-txt-muted" x="568" y="427" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(customer cancels)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: ready_for_pickup">
          <rect class="dd-mask" x="396" y="504" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="504" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="510" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="418" y="519" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="547" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ready_for_pickup</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: driver_assigned">
          <rect class="dd-mask" x="396" y="632" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="632" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="638" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="418" y="647" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="675" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">driver_assigned</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: driver_at_restaurant, picked_up">
          <rect class="dd-mask" x="380" y="760" width="180" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="380" y="760" width="180" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="388" y="766" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="402" y="775" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">API</text>
          <text class="dd-txt-ink" x="470" y="803" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">driver_at_restaurant</text>
          <rect class="dd-mask" x="396" y="888" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="888" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="894" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="418" y="903" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="931" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">picked_up</text>
        </g>
        <g data-motion-item data-step="6" aria-label="Stage 6: in_transit">
          <rect class="dd-mask" x="396" y="1016" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="1016" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="1022" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="418" y="1031" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="1059" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">in_transit</text>
        </g>
        <g data-motion-item data-step="7" aria-label="Stage 7: arrived">
          <rect class="dd-mask" x="396" y="1144" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="1144" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="1150" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="418" y="1159" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="1187" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">arrived</text>
        </g>
        <g data-motion-item data-step="8" aria-label="Stage 8: delivered">
          <rect class="dd-mask" x="396" y="1272" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="396" y="1272" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="404" y="1278" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="418" y="1287" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="472" y="1315" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">delivered</text>
        </g>
        <line class="dd-rule" x1="40" y1="1368" x2="920" y2="1368" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="1384" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-focal" x="40" y="1396" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="1404" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="160" y="1396" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="180" y="1404" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-input" x="275" y="1396" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="295" y="1404" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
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

Each state transition triggers side effects: `accepted` starts the preparation timer, `driver_assigned` sends the driver details to the customer, `picked_up` starts the delivery ETA countdown, `delivered` triggers payment capture and prompts for ratings.

### Estimated Delivery Time (EDT) Calculation

The delivery time estimate shown to the customer is a composite of three predictions:

1. **Preparation time**: How long the restaurant takes to make the food. Based on historical data for that restaurant, adjusted for current order volume and time of day
2. **Driver arrival at restaurant**: Time for the assigned (or nearest available) driver to reach the restaurant. Based on distance and real-time traffic
3. **Delivery time**: Time from restaurant to customer address. Based on route distance, traffic, and driver's vehicle type

EDT = max(preparation_time, driver_arrival_time) + delivery_time + buffer

The buffer accounts for parking, finding the apartment, elevator wait, and other last-mile friction. Getting EDT wrong in either direction is bad: underestimates frustrate customers; overestimates reduce order conversion.

### Ratings and Reviews

Both drivers and restaurants receive ratings:

- **Restaurant ratings**: Customer rates food quality (1-5 stars) after delivery. Can also leave text reviews. These affect the restaurant's search ranking and visibility on the platform
- **Driver ratings**: Customer rates the delivery experience. Factors: speed, food condition on arrival, communication. Drivers below a rating threshold (e.g., 4.2) may be deactivated
- **Customer ratings**: Drivers can rate customers too. Low-rated customers may face deprioritized dispatch or additional fees
- **Photo reviews**: Some platforms allow customers to upload photos comparing what they received versus what was advertised
- **Rating freshness**: Recent ratings are weighted more heavily than old ones. A restaurant that improved shouldn't be penalized forever for early mistakes

### Delivery Zones and Geofencing

Not every restaurant delivers everywhere:

- **Delivery radius**: Each restaurant has a maximum delivery distance (typically 3-8 km). Orders outside this radius are not offered
- **Zone-based operations**: The platform divides the city into operational zones. Each zone has its own driver supply pool, surge pricing, and operational parameters
- **Geofencing**: Virtual boundaries around restaurants, customer clusters, and city limits. Used for driver dispatch, surge calculation, and determining which restaurants are available to a given customer address
- **Expansion**: New zones are launched carefully — ensuring enough restaurant supply and driver coverage before going live
- **Restricted areas**: Some locations (airports, gated communities, military bases) have special delivery instructions or are excluded entirely

### Kitchen Display Systems (KDS)

For integrated restaurants, orders appear on a kitchen display:

- **Order queue**: Shows incoming orders sorted by time, with preparation countdown timers
- **Item-level status**: Kitchen staff mark individual items as "preparing" and "ready." When all items are ready, the order status updates to `ready_for_pickup`
- **Prep time feedback**: If a restaurant consistently marks orders ready in 12 minutes but was estimated at 20, the system learns and adjusts future EDT predictions
- **Busy mode**: Restaurants can signal they're overwhelmed, which temporarily increases estimated prep time or pauses new orders

### Multi-Restaurant Orders

Some platforms allow customers to order from multiple restaurants in a single checkout:

- **Split fulfillment**: Each restaurant portion is treated as a sub-order with its own preparation timeline
- **Driver coordination**: One driver picks up from both restaurants (if they're close) or two drivers are dispatched. The logistics complexity increases significantly
- **Partial delivery**: What happens if one restaurant cancels but the other doesn't? The customer gets a partial order and a partial refund
- **Most platforms avoid this** because of the complexity. The delivery time for the second restaurant's food degrades while the driver picks up the first order

### Tipping

Tips are a significant part of driver compensation:

- **Pre-delivery tip**: Customer sets a tip amount at checkout. This is shown to drivers during dispatch and influences acceptance rates
- **Post-delivery tip adjustment**: After delivery, the customer can increase, decrease, or remove the tip based on the experience
- **Platform policy**: Tips should go 100% to the driver. Platforms that skim tips face backlash and regulatory action
- **Default suggestions**: The checkout flow shows tip suggestions (e.g., 10%, 15%, 20%, or a custom amount). The default selection significantly influences tipping behavior

### Promotions and Coupons

Promotions drive order volume but are expensive:

- **Types**: Free delivery, percentage discount, flat amount off, buy-one-get-one, first-order bonus, referral credits
- **Funding**: Some promotions are platform-funded (customer acquisition cost), others are restaurant-funded (marketing investment), and some are split
- **Stacking rules**: Can a customer use a coupon and a promotion simultaneously? Most platforms limit stacking to control costs
- **Fraud prevention**: Detect users creating multiple accounts to abuse first-order promotions. Track device fingerprints, payment methods, and delivery addresses
- **Targeting**: Different promotions for different user segments — lapsed users get re-engagement offers, high-value users get loyalty rewards, price-sensitive users get discounts on off-peak hours

## Key Terms You'll Hear

| Term                             | What It Means                                                                                                                 |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| **Dark kitchen / Ghost kitchen** | A restaurant that operates exclusively for delivery — no dine-in, no storefront. Lower overhead, optimized for delivery speed |
| **Dispatch**                     | The algorithm that assigns drivers to orders. The most critical system in the platform                                        |
| **Batching**                     | Combining multiple orders into a single driver trip to improve efficiency                                                     |
| **Surge pricing**                | Increasing fees during high-demand periods to balance supply and demand                                                       |
| **EDT / ETA**                    | Estimated Delivery Time / Estimated Time of Arrival. The promise shown to the customer                                        |
| **Prep time**                    | How long the restaurant takes to prepare the order after accepting it                                                         |
| **Geofence**                     | A virtual boundary on a map that triggers actions when a driver enters or exits                                               |
| **Take rate**                    | The percentage of order value the platform keeps as commission (typically 15-30%)                                             |
| **AOV**                          | Average Order Value. Key metric that drives unit economics                                                                    |
| **Dayparting**                   | Showing different menus or pricing based on time of day                                                                       |
| **Last mile**                    | The final leg of delivery — from a local hub or restaurant to the customer's door                                             |
| **Driver utilization**           | Percentage of a driver's online time spent actively delivering. Higher is better for driver earnings                          |
| **Basket incentive**             | Minimum order amount required for free delivery, encouraging customers to add more items                                      |
| **KDS**                          | Kitchen Display System. The screen in the restaurant that shows incoming orders                                               |
| **Map matching**                 | Snapping raw GPS coordinates to known road segments for accurate tracking                                                     |

## Common Patterns

### Three-App Architecture

Most food delivery platforms maintain three separate applications: a **customer app** (browse, order, track), a **restaurant app/tablet** (receive orders, manage menu, mark items ready), and a **driver app** (accept deliveries, navigate, confirm pickup/dropoff). Each has fundamentally different UX requirements and update cadences. The driver app must work well on low-end phones with poor connectivity. The restaurant app must handle a noisy kitchen environment with large touch targets.

### Event-Driven Order Pipeline

Order state changes flow through an event bus (Kafka, SQS, or similar). Each state transition publishes an event that downstream services consume independently: the notification service sends a push notification, the tracking service updates the map, the billing service adjusts the charge, and the analytics service logs the event. This decoupling is essential because adding a new consumer (say, a fraud detection service) shouldn't require modifying the order service.

### Dual ETA Display

Show two time estimates: one for when the food will be ready (prep time) and one for when the food will arrive (total delivery time). Internally, track both independently and dispatch the driver to arrive at the restaurant when preparation completes — not when the order is placed.

### Driver Incentive Structures

Beyond per-delivery fees, platforms use incentive programs to shape driver behavior: quest bonuses ("complete 10 deliveries by 2 PM, earn $20 extra"), peak-hour multipliers, consecutive-trip bonuses, and zone-based incentives to attract drivers to underserved areas. These are tuned constantly based on supply-demand data.

### Restaurant Tiering

Segment restaurants into tiers based on order volume, quality ratings, and reliability. Top-tier restaurants get better search placement, faster driver assignment, and access to premium promotions. This creates a flywheel: better placement leads to more orders, which leads to better metrics, which reinforces the placement.

## Gotchas

- **Stale menus**: If a restaurant runs out of chicken but doesn't update the app, the customer orders it, the restaurant rejects it, and everyone is frustrated. Build real-time item availability toggling and consider auto-disabling items that get rejected frequently
- **GPS drift indoors**: When a driver enters a building, GPS accuracy drops to 50+ meters. The tracking map shows the driver circling randomly. Use geofence arrival detection rather than precise GPS for "arrived" status
- **Driver assignment before food is ready**: If you dispatch too early, the driver waits at the restaurant unpaid and gets frustrated. If you dispatch too late, the food sits on the counter getting cold. Calibrating this timing is an ongoing optimization problem
- **Refund abuse**: Customers claim food was missing or wrong to get free meals. Track refund frequency per customer, require photo evidence, and flag serial abusers. But be careful — legitimate complaints must not be dismissed
- **Multi-app order conflicts**: If a restaurant is on multiple platforms (DoorDash, Uber Eats, Grubhub), they get slammed with orders from all channels simultaneously. Without POS integration, the kitchen gets overwhelmed and prep times balloon
- **Payment capture timing**: You authorize payment when the order is placed but capture when it's delivered. If the final amount changes (item substitution, partial cancellation), you need to adjust the capture amount. Some payment processors limit how long an authorization hold lasts (typically 7 days)
- **Driver safety and insurance**: Drivers are often classified as independent contractors, which creates liability and insurance complexity. Accidents during delivery raise questions about coverage that the platform must address
- **Cold food complaints**: The biggest quality issue. Long delivery times, poor insulation, and batched orders all contribute. Track food quality ratings by delivery duration and penalize excessively long deliveries in the dispatch algorithm
- **Tip baiting**: Customers set a high pre-delivery tip to attract a driver quickly, then reduce it to zero after delivery. Some platforms lock tips after a short window to prevent this

## Industry War Stories & Non-Obvious Best Practices

### 1. POS Middleware Fragmentation (Olo/Otter/Chowly) & Menu Tax/Modifier Out-of-Stock Drift

**The War Story:** A food delivery platform integrated with major restaurant chains through a three-hop middleware chain: `Delivery Platform` $\rightarrow$ `Aggregator Middleware (Otter / Chowly / Deliverect / Olo)` $\rightarrow$ `On-Premise Restaurant POS (Toast / Micros / NCR Aloha)`. During Friday dinner peak, two subtle failure modes caused an 11% order failure rate at enterprise chains:
1. **86'd (Out-of-Stock) Modifier Drift:** A restaurant ran out of avocado and marked "Add Guacamole (`PLU_409`)" as 86'd (sold out) on their local Toast POS terminal. Because the middleware synced full menu catalogs via a polling job every 4 hours, customers on the delivery app kept ordering burritos with guacamole. Every single order passed checkout on the delivery app, hit the on-premise POS via webhook, and hard-failed with `POS_REJECT_INVALID_PLU_OR_86D`—canceling the entire customer order 3 minutes *after* payment authorization.
2. **Penny-Rounding Tax & Price-Delta Rejections:** The delivery platform computed item prices + nested modifier deltas + local prepared-food tax and sent an order total of `$24.18`. The restaurant's legacy NCR Aloha POS recalculated tax per line-item using its own internal tax table, arrived at `$24.19`, and rejected the entire order payload with `TENDER_TOTAL_MISMATCH ($0.01)`—leaving the customer charged, the kitchen unaware, and a courier already en route to pick up food that wasn't being cooked.

**Non-Obvious Best Practices:**
- **Asynchronous Order Injection State (`POS_INJECTING`) & Auto-86 Circuit Breakers:** Never transition an integrated restaurant order directly to `accepted` upon customer checkout. Hold it in `pos_injecting` until the on-premise POS returns a synchronous kitchen-ticket print ACK (`POS_KDS_CONFIRMED`). If a specific item or modifier PLU triggers $\ge 2$ consecutive `POS_86D / ITEM_UNAVAILABLE` rejections within 10 minutes, automatically circuit-break (auto-snooze) that PLU on the storefront immediately without waiting for the middleware's slow catalog sync.
- **Tax/Price-Delta Balancing Dummy PLU:** Because legacy restaurant POS systems validate that `sum(POS_Line_Items) + POS_Calculated_Tax == Tender_Amount_Cents`, inject a dedicated zero-tax adjustment line item (`PLU_PLATFORM_ROUNDING_ADJ: -$0.01` or `+$0.01`) or inject orders as **Tax-Exempt Marketplace Facilitator Tenders** where the POS records the exact net food subtotal and the platform assumes full statutory tax liability.

### 2. Inferring Hidden Restaurant Kitchen Load from Courier Geofence Dwell-Time Telemetry

**The War Story:** The dispatch algorithm needed each restaurant's **Prep Time** to time driver arrival (`dispatch_at = order_placed_at + predicted_prep_time - driver_travel_time`). Initially, the ML team trained their prep-time model using the timestamps when restaurant staff tapped the `"Order Ready for Pickup"` button on the kitchen tablet. In reality, that training data was pure garbage:
1. Counter staff systematically tapped `"Order Ready"` immediately upon accepting the order just to silence the tablet's annoying audible chime—or forgot to tap it until 20 minutes after the driver had already left.
2. Worse, the delivery platform only saw **its own** order volume (say, 3 active orders at a burger joint), completely blind to the fact that a tour bus of 60 dine-in customers plus 15 competing Uber Eats / DoorDash orders had just slammed the physical kitchen! Drivers arrived in 8 minutes and stood waiting unpaid in a crowded lobby for 35 minutes.

**Non-Obvious Best Practices:**
- **Ground-Truth Prep Time Reconstruction via Courier Telemetry (Wi-Fi/BLE/GPS Dwell):** Never trust manual tablet button taps as ground truth. Reconstruct true kitchen completion time using passive multi-sensor courier telemetry:
  - Detect exact **Restaurant Entry (`T_enter`)** and **Restaurant Exit (`T_exit`)** using high-frequency GPS fused with smartphone accelerometer steps (walking $\rightarrow$ stationary standing $\rightarrow$ walking to vehicle) and **in-store Wi-Fi BSSID / Bluetooth beacon fingerprints** (which defeat urban canyon GPS drift).
  - If a courier arrives at `T_enter` and stands stationary inside the store's Wi-Fi BSSID footprint for 14 minutes before tapping `Picked Up` and walking out at `T_exit`, the true food ready time was `T_exit`, and `Courier_Wait_Time = 14 min`.
- **Real-Time "Hidden Kitchen Load" Kalman Filter:** Treat every courier currently dwelling at a restaurant across *any* active order as a live probe of that kitchen's hidden congestion (including dine-in and competitor apps). When live courier dwell time at Store $S$ spikes above the historical baseline (e.g., 2 couriers currently waiting $> 8$ minutes past predicted ready time), immediately update Store $S$'s real-time **Kitchen Congestion Multiplier** in Redis—delaying driver dispatch for newly placed orders at Store $S$ by $+12$ minutes and dynamically padding the customer-facing EDT before checkout.

### 3. Incremental Card Over-Authorization Holds for Weight-Adjusted Grocery & Item Substitutions

**The War Story:** When a food delivery platform expanded into on-demand grocery, butcher, and convenience delivery, customers ordered items sold by weight (e.g., `1.5 lbs of Ribeye Steak @ $16.00/lb = $24.00`) or requested in-flight item substitutions (swapping an out-of-stock $5.00 organic milk for a $7.50 brand). At checkout, the payment service placed a standard card authorization hold for the exact cart total (`$50.00`). When the in-store picker weighed a `1.72 lb` package of steak (`$27.52`) and substituted the milk, the final receipt was `$56.02`. When the platform tried to capture `$56.02` against the `$50.00` auth hold, card networks rejected the over-capture (`CAPTURE_EXCEEDS_AUTH`), and attempting a separate second charge for the `$6.02` difference failed 18% of the time due to bank fraud blocks, insufficient debit balances, or expired Apple Pay single-use cryptograms!

**Non-Obvious Best Practices:**
- **Upfront Over-Authorization Buffer (Adaptive Pre-Auth Margin) vs. Incremental Auth:**
  1. **Weighted / Substitutable Carts:** At checkout, calculate a deterministic **Over-Authorization Buffer** (typically $+15\%$ to $+20\%$ on variable-weight or substitution-eligible items, clearly disclosed in checkout UI as *"Temporary hold of $58.00 for weight/substitution adjustments; you will only be charged the final receipt total"*).
  2. **Card Network Incremental Authorization (`ISO 8583 Incremental Auth`):** For payment rails and MCCs (Merchant Category Codes) that support it, issue an **Incremental Authorization** linked to the original `network_transaction_id` the moment the customer approves a higher-priced substitution in the app—extending the original hold ceiling before the picker checks out at the register.
- **Hard Picker Ceiling Enforced at the Barcode Scanner:** Sync the order's `max_authorized_capture_cents` directly to the picker's Shopper App. If a weight adjustment or customer-requested substitution would push the order total above `max_authorized_capture_cents` (and an online incremental auth fails or is unsupported by the debit rail), the Shopper App hard-blocks the scan at the shelf, preventing uncollectible bad debt before the courier leaves the store.

## Quick Reference

```
Three Parties: Customer ↔ Platform ↔ Restaurant + Driver

Order Flow:
  browse → cart → checkout → restaurant accepts → kitchen prepares →
  driver dispatched → driver picks up → in transit → delivered → rated

State Machine:
  placed → accepted → preparing → ready_for_pickup →
  driver_assigned → picked_up → in_transit → delivered

EDT Calculation:
  EDT = max(prep_time, driver_to_restaurant) + restaurant_to_customer + buffer

Dispatch Factors:
  Driver proximity to restaurant | Food prep time remaining |
  Driver rating | Batching opportunity | Vehicle type

Revenue Streams:
  Restaurant commission (15-30%) | Delivery fee | Service fee |
  Surge pricing | Promoted listings | Subscription (delivery pass)

Three Apps:
  Customer app  → browse, order, track, rate
  Restaurant app → receive orders, manage menu, mark ready
  Driver app     → accept jobs, navigate, confirm pickup/dropoff

Key Metrics:
  EDT accuracy | Order completion rate | Driver utilization |
  Customer retention | AOV | Take rate | Refund rate

Pricing Components:
  Item subtotal + modifier deltas + delivery fee + service fee +
  surge multiplier + tax - promotions - coupons + tip = total

Rating System:
  Restaurant ← Customer (food quality)
  Driver ← Customer (delivery experience)
  Customer ← Driver (pickup experience)
```
