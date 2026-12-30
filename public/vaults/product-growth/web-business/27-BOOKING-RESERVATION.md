# Booking & Reservation Systems

## What Is It?

A booking and reservation system lets users claim a finite resource for a specific time — a hotel room for two nights, a table at 7 PM, a doctor's appointment at 3:30, or a seat at a concert. At its core, you're managing availability (what's open), holds (temporarily locking a slot), and confirmations (making it official). The tricky part is that multiple people can try to book the same slot simultaneously, availability changes constantly, and business rules around cancellations, no-shows, and overbooking add real complexity.

## Why Should You Care?

Booking systems are everywhere — Airbnb, OpenTable, Calendly, Eventbrite, airline websites, healthcare portals. If you're building anything where users reserve time, space, or capacity, you'll encounter these patterns. The business stakes are high: a double-booking means two angry customers, a missed reminder means a no-show that costs the business revenue, and poor availability management means either lost sales (showing "full" when you're not) or overbooking chaos. Understanding the lifecycle, concurrency challenges, and cancellation economics separates a working prototype from a production-ready system.

## How It Works (The Business Flow)

### The Booking Lifecycle

1. **Search**: User specifies what they want — date, time, location, party size, resource type. System queries available inventory.
2. **Select**: User picks a specific slot or option from results. System checks real-time availability.
3. **Hold (Temporary Lock)**: System places a temporary hold on the slot (typically 5-15 minutes) so no one else can grab it while the user completes checkout. This is critical for preventing double-bookings.
4. **Confirm**: User provides payment or final details. System converts the hold into a confirmed reservation and decrements available inventory.
5. **Remind**: System sends confirmation immediately, then follow-up reminders (24 hours before, 1 hour before). Often via email, SMS, or push notification.
6. **Complete or Cancel**: The booking either happens as planned (check-in, appointment attended, event occurs) or gets cancelled — triggering refund logic, waitlist promotion, and inventory release.

### Availability Management

There are three common models for tracking what's bookable:

- **Slot-based**: Discrete time blocks (e.g., 9:00 AM, 9:30 AM, 10:00 AM). Used by appointment schedulers, salons, clinics. Each slot has a fixed capacity (usually 1). The system generates slots from provider schedules and removes booked ones from the available list.
- **Calendar/date-range**: Continuous date ranges with per-day inventory (e.g., 12 rooms available on March 15). Used by hotels, vacation rentals. Booking spans multiple days and must check availability across the entire range — if any single night in a 5-night stay is sold out, the whole stay is unavailable.
- **Inventory/seat-based**: A pool of countable units (e.g., 500 seats, 200 tickets). Used by events, flights, classes. Each booking decrements the count. Often paired with seat maps for assigned seating.

Availability data must update in near real-time. Stale caches showing "available" when a slot is actually booked create a terrible user experience — the user goes through the whole checkout only to be told at the end that the slot is gone.

### Concurrency: The Double-Booking Problem

Two users click "Book" on the last available slot at the same time. Without proper handling, both succeed and you've double-booked. Solutions include:

- **Pessimistic locking**: Lock the row in the database when a user starts booking. Others wait or get rejected. Simple, but can cause bottlenecks.
- **Optimistic locking**: Allow both to proceed, but use a version number or timestamp. The second write detects the conflict and fails gracefully.
- **Temporary holds**: Reserve the slot for a short window. If the user doesn't complete in time, the hold expires and inventory is released back.

### Overbooking Strategies

Some industries intentionally sell more than capacity:

- **Airlines**: Overbook by 5-15% because a predictable percentage of passengers won't show. The math works most of the time. When it doesn't, they offer compensation and bump passengers.
- **Hotels**: Similar logic — overbook expecting cancellations and no-shows. If caught short, they "walk" guests to partner hotels and cover the cost.
- **Restaurants**: Less common, but some overbook slightly on high-demand nights, betting on cancellations.

The key is data. Overbooking only works when you have historical no-show rates and the cost of an empty slot exceeds the cost of handling an overflow.

### Cancellation Policies

How you handle cancellations directly affects revenue:

- **Free cancellation**: Full refund anytime before the booking. Maximum flexibility for the user, maximum risk for the business. Common for hotels trying to win bookings early.
- **Flexible**: Free cancellation up to X hours/days before. After that, a partial charge applies. The sweet spot for most businesses.
- **Moderate**: Partial refund if cancelled within a window (e.g., 50% refund if cancelled 48+ hours before).
- **Strict / Non-refundable**: No refund after booking. Lower price offered in exchange. Airlines and discount hotels use this heavily.

Most systems implement tiered policies with a `cancellation_deadline` timestamp calculated at booking time. After the deadline, the refund percentage drops.

### Waitlists

When a slot is full, users can join a waitlist. When a cancellation happens:

1. System releases the slot back to inventory.
2. First person on the waitlist gets notified (email/SMS).
3. They have a limited time window (e.g., 30 minutes) to confirm.
4. If they don't confirm, the system moves to the next person.
5. If no one claims it, the slot becomes publicly available again.

Waitlist priority can be simple (FIFO) or weighted by factors like loyalty status, booking value, or how long they've been waiting.

### Reminders and Confirmations

A solid reminder flow reduces no-shows significantly:

- **Immediate**: Booking confirmation with details, calendar invite (.ics file), cancellation link.
- **24-48 hours before**: Reminder with option to confirm, cancel, or modify. Some systems require active confirmation ("Reply YES to confirm").
- **1-2 hours before**: Final reminder, especially for appointments and restaurants.
- **Post-visit**: Follow-up for reviews, rebooking prompts, or feedback surveys.

### No-Show Handling

No-shows are costly. Common strategies:

- **Penalties**: Charge a no-show fee (common in restaurants and clinics). Requires a card on file.
- **Flagging**: Track no-show history per user. Frequent no-shows may face restrictions or require prepayment.
- **Overbooking buffer**: Accept more bookings than capacity to offset expected no-shows.
- **Confirmation gates**: Require users to confirm 24 hours before or the booking auto-cancels and goes to the waitlist.

## Key Terms You'll Hear

| Term                    | What It Means                                                                                               |
| ----------------------- | ----------------------------------------------------------------------------------------------------------- |
| **Availability**        | The remaining bookable inventory for a given time/date. Must be checked in real-time to prevent overselling |
| **Hold / Soft Lock**    | A temporary reservation that expires if not confirmed within a time window (usually 5-15 minutes)           |
| **Confirmed Booking**   | A reservation that's been finalized — payment taken, inventory decremented, confirmation sent               |
| **Overbooking**         | Intentionally accepting more bookings than capacity, betting on cancellations and no-shows                  |
| **No-Show**             | A confirmed booking where the customer doesn't appear. Costly for the business                              |
| **Waitlist**            | A queue of people waiting for a slot to open up. Triggered by cancellations or additional inventory         |
| **Buffer Time**         | Padding between bookings for cleanup, prep, or transition (e.g., 15 min between salon appointments)         |
| **Cancellation Window** | The deadline before which a user can cancel without penalty                                                 |
| **Dynamic Pricing**     | Adjusting prices based on demand, time until the event, remaining inventory, or seasonality                 |
| **Recurring Booking**   | A reservation that repeats on a schedule — weekly therapy sessions, monthly team meetings                   |
| **Walk-in**             | A customer who shows up without a reservation. Must be balanced with reserved capacity                      |
| **Block / Blackout**    | Marking certain dates or times as unavailable (holidays, maintenance, private events)                       |
| **Multi-Resource**      | A booking that requires coordinating multiple resources simultaneously — a room, a therapist, and equipment |
| **Group Booking**       | A single reservation for multiple people or units, often with special pricing or coordination needs         |

## Common Patterns

### Time Zone Handling

Store all times in UTC internally. Convert to the user's local time zone for display and to the venue's time zone for operations. A user in New York booking a restaurant in Los Angeles needs to see Pacific Time. Edge cases: bookings that cross DST transitions (a 2 AM appointment during "spring forward" doesn't exist). Always store the venue's IANA time zone identifier (e.g., `America/Los_Angeles`, not "PST") since offset-based representations don't account for DST changes.

### Buffer Time Between Bookings

A dentist appointment doesn't end at 10:30 and the next start at 10:30. You need cleanup, setup, and transition time. Model buffer as a property of the resource or booking type. A 30-minute appointment with a 10-minute buffer means the next available slot is 40 minutes later, not 30.

### Dynamic Pricing

Prices change based on demand signals: remaining inventory, days until the booking, day of week, season, and competitor pricing. Airlines and hotels are masters of this. Implementation typically involves a pricing rules engine that evaluates conditions at search time and returns the current price. Early-bird discounts, last-minute deals, and surge pricing are all variants. Important: always show the user the final price before they confirm. Bait-and-switch pricing (showing a low price in search, then charging more at checkout) destroys trust and may violate regulations.

### Recurring Bookings

User books "every Tuesday at 2 PM for 8 weeks." Generate individual booking instances from the recurrence rule. Handle conflicts per-instance (week 4 might overlap with a holiday block). Allow cancellation of single instances without breaking the series. Store the recurrence pattern (cron-like or RFC 5545 RRULE) separately from the generated instances. Common decision: do you generate all instances upfront (simpler queries, but updating the pattern means regenerating) or generate them on-the-fly (flexible, but complex availability checks)?

### Multi-Resource Scheduling

A medical procedure might need a specific doctor, an operating room, and an anesthesiologist — all available at the same time. Query availability as the intersection of all required resources. If any one is unavailable, the slot doesn't show. This is computationally expensive and benefits from pre-calculated availability windows.

### Group Bookings

A party of 12 at a restaurant or a corporate block of 20 hotel rooms. Often requires manual approval, custom pricing, and coordination. The system needs to handle partial confirmations (8 of 20 rooms confirmed so far) and group-level cancellation policies that differ from individual ones.

### Booking Modifications

Users want to change dates, times, or party size after booking. This is essentially a cancel-and-rebook operation, but the UX should feel like an edit. Check availability for the new slot, apply any price differences, preserve the original booking ID for tracking, and handle cancellation policy implications (does modifying reset the cancellation window?). Track a modification history so support agents can see what changed and when. Some businesses limit the number of modifications allowed to prevent abuse.

### Booking Statuses

A well-designed booking system tracks clear status transitions:

```html preview title="Booking Statuses"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Booking Statuses</title>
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
      max-width: 1232px;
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
    svg { display: block; width: 100%; min-width: 1232px; }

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
    <p class="eyebrow">Architecture · Product Growth</p>
    <h1>Booking Statuses</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1232 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="27-booking-reservation-0-0-title 27-booking-reservation-0-0-desc">
        <title id="27-booking-reservation-0-0-title">Booking Statuses</title>
        <desc id="27-booking-reservation-0-0-desc">Architecture diagram for Booking Statuses illustrating relationships across pending, held, confirmed, checked_in and 3 related components.</desc>
        <defs>
          <pattern id="27-booking-reservation-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="27-booking-reservation-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="27-booking-reservation-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="27-booking-reservation-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="27-booking-reservation-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#27-booking-reservation-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 200,148 H 220 V 152 H 292" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-accent" d="M 444,144 H 457 Q 464,144 464,151 V 151 Q 464,158 471,158 H 536" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#27-booking-reservation-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 688,139 H 700 Q 708,139 708,131 V 106 Q 708,98 716,98 H 780" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 932,87 H 952 V 92 H 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 688,161 H 716 Q 724,161 724,169 V 196 Q 724,204 732,204 H 780" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-booking-reservation-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 932,109 H 960 Q 968,109 968,117 V 188 Q 968,196 976,196 H 1024" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-booking-reservation-0-0-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 444,144 H 457 Q 464,144 464,151 V 151 Q 464,158 471,158 H 536"/>
        <g data-motion-item data-step="1" aria-label="Stage 1: pending">
          <rect class="dd-mask" x="48" y="116" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="116" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="56" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="70" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="124" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">pending</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: held">
          <rect class="dd-mask" x="292" y="116" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="292" y="116" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="300" y="122" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="314" y="131" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="368" y="159" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">held</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: confirmed">
          <rect class="dd-mask" x="536" y="112" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="536" y="112" width="152" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="544" y="118" width="32" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="560" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">CORE</text>
          <text class="dd-txt-ink" x="612" y="161" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">confirmed</text>
          <text class="dd-wm-accent" x="680" y="182" fill="rgba(191,69,32,0.08)" font-size="28" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="end">01</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: checked_in, cancelled">
          <rect class="dd-mask" x="780" y="60" width="152" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="780" y="60" width="152" height="76" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="788" y="66" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="802" y="75" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="856" y="109" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">checked_in</text>
          <rect class="dd-mask" x="780" y="172" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="780" y="172" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="788" y="178" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="802" y="187" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="856" y="215" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">cancelled</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: completed, no_show">
          <rect class="dd-mask" x="1024" y="64" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1024" y="64" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1032" y="70" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1046" y="79" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1100" y="107" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">completed</text>
          <rect class="dd-mask" x="1024" y="164" width="152" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1024" y="164" width="152" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="1032" y="170" width="28" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="1046" y="179" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">SVC</text>
          <text class="dd-txt-ink" x="1100" y="207" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">no_show</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="1192" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-focal" x="155" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

Each status transition triggers side effects: `confirmed` sends a confirmation email, `cancelled` triggers a refund and waitlist promotion, `no_show` applies a penalty and flags the user. Model these as a state machine with explicit transition rules rather than ad-hoc status updates scattered across the codebase.

## Common Pitfalls

- **Ignoring race conditions**: Two users booking the last slot simultaneously. Without proper locking or atomic operations, you'll double-book. This is the number one bug in booking systems.
- **Holds that never expire**: If your hold expiration logic fails, inventory gets permanently locked. Always use server-side TTLs or scheduled cleanup jobs — never rely solely on client-side timers.
- **Time zone confusion**: Storing local times without time zone context leads to bookings at the wrong hour. Store UTC, display local, and always track which time zone the venue operates in.
- **No idempotency on confirmation**: If the user's payment succeeds but the confirmation API call times out, they might retry — creating a duplicate booking. Use idempotency keys to ensure the same confirmation request produces the same result.
- **Rigid cancellation logic**: Hardcoding cancellation rules makes it impossible for the business to run promotions like "free cancellation this month." Make policies configurable per listing, season, or customer tier.
- **Neglecting partial failures in multi-resource bookings**: You successfully book the room but fail to book the equipment. Now you have an incomplete reservation. Use transactions or sagas to ensure all-or-nothing booking across resources.
- **Calendar sync issues**: Users expect bookings to appear in Google Calendar or Outlook. Generating proper .ics files with correct time zones, recurrence rules, and update/cancel handling is surprisingly tricky.
- **Under-communicating**: Not sending enough reminders leads to no-shows. Not sending clear cancellation confirmations leads to disputes. Over-communicate booking status changes.
- **Not handling edge cases around midnight and DST**: A booking from 11 PM to 1 AM crosses a date boundary. A weekly recurring booking at 2 AM might not exist during spring-forward. Test these edge cases explicitly.
- **Forgetting about walk-ins**: If the system assumes all capacity is reservable, walk-in customers get turned away even when there's physical space. Many businesses hold back a percentage of capacity for walk-ins.

## Industry War Stories & Non-Obvious Best Practices

### 1. Date-Range Inventory Modeling: Night-by-Night Ledger Rows vs. Interval Overlap Locks

Beginners model hotel or car-rental availability as a list of `bookings(resource_id, start_date, end_date)` and run `SELECT COUNT(*) FROM bookings WHERE resource_id = ? AND start_date < :end AND end_date > :start`. Under PostgreSQL `READ COMMITTED` isolation, two concurrent transactions booking overlapping dates (`June 1–4` and `June 3–6`) both see `count = 0` and both commit—double-booking the room!
- **Two Battle-Tested Solutions**:
  1. **Night-by-Night Inventory Cells (The Hospitality Standard)**: Pre-populate one row per `(room_type_id, stay_date)` with `available_count`. Booking a 3-night stay (`June 1` check-in, `June 4` check-out) executes an atomic `UPDATE room_night_inventory SET available_count = available_count - 1 WHERE room_type_id = $1 AND stay_date IN ('2026-06-01', '2026-06-02', '2026-06-03') AND available_count > 0` sorted in ascending date order (to prevent deadlocks) and checks that `rows_affected == 3`.
  2. **PostgreSQL `EXCLUDE USING gist` Constraint (For Exact-Unit / Appointment Slots)**: When booking a specific physical room, doctor, or tennis court by timestamp range, enforce a database-level exclusion constraint (`EXCLUDE USING gist (resource_id WITH =, tstzrange(start_at, end_at, '[)') WITH &&)`) so the storage engine mathematically guarantees zero overlapping intervals.

```html preview title="Date-Range Inventory Modeling: Night-by-Night Ledger Ro"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Date-Range Inventory Modeling: Night-by-Night Ledger Ro</title>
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
      max-width: 1240px;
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
    svg { display: block; width: 100%; min-width: 1240px; }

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
    <h1>Date-Range Inventory Modeling: Night-by-Night Ledger Ro</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1240 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="27-booking-reservation-1-1-title 27-booking-reservation-1-1-desc">
        <title id="27-booking-reservation-1-1-title">Date-Range Inventory Modeling: Night-by-Night Ledger Ro</title>
        <desc id="27-booking-reservation-1-1-desc">Architecture diagram for 1. Date-Range Inventory Modeling: Night-by-Night Ledger Ro illustrating relationships across Book June 1 Check-In -&gt; June 4 Check-Out (3 Stay Nights), Lock Nights in Chronological Order 2026-06-0</desc>
        <defs>
          <pattern id="27-booking-reservation-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="27-booking-reservation-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="27-booking-reservation-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="27-booking-reservation-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="27-booking-reservation-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#27-booking-reservation-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-muted" d="M 252,150 H 272 V 154 H 344" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-booking-reservation-1-1-arrow)"/>
        <path class="dd-line-accent" d="M 572,146 H 586 Q 592,146 592,152 V 152 Q 592,158 598,158 H 664" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#27-booking-reservation-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 860,139 H 872 Q 880,139 880,131 V 108 Q 880,100 888,100 H 952" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-booking-reservation-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 860,161 H 888 Q 896,161 896,169 V 184 Q 896,192 904,192 H 968" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#27-booking-reservation-1-1-arrow)"/>
        <path data-motion-item data-step="3" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 572,146 H 586 Q 592,146 592,152 V 152 Q 592,158 598,158 H 664"/>
        <rect class="dd-mask" x="867" y="81" width="80" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="907" y="90" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES (3 ROWS)</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Book June 1 Check-In -&gt; June 4 Check-Out">
          <rect class="dd-mask" x="48" y="112" width="204" height="76" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="48" y="112" width="204" height="76" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="150" y="139" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Book June 1 Check-In -&gt;</text>
          <text class="dd-txt-ink" x="150" y="154" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">June 4 Check-Out</text>
          <text class="dd-txt-muted" x="150" y="172" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(3 Stay Nights)</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Lock Nights in Chronological Order">
          <rect class="dd-mask" x="344" y="112" width="228" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="344" y="112" width="228" height="76" rx="6" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="458" y="139" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Lock Nights in Chronological</text>
          <text class="dd-txt-ink" x="458" y="154" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Order</text>
          <text class="dd-txt-muted" x="458" y="172" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">2026-06-01, 2026-06-02, 2026-06-03</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: All 3 rows decremented">
          <rect class="dd-mask" x="664" y="112" width="196" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="664" y="112" width="196" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="672" y="118" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="692" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="762" y="153" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">All 3 rows decremented</text>
          <text class="dd-txt-muted" x="762" y="171" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">with available_count &gt;= 0?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: Create 10-min Checkout Hold, Rollback Transaction &amp; Return Sold Out">
          <rect class="dd-mask" x="952" y="72" width="232" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="952" y="72" width="232" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1068" y="104" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Create 10-min Checkout Hold</text>
          <rect class="dd-mask" x="968" y="164" width="196" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="968" y="164" width="196" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1066" y="189" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Rollback Transaction &amp;</text>
          <text class="dd-txt-ink" x="1066" y="204" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Return Sold Out</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="1200" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-backend" x="40" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="155" y="340" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="175" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
        <rect class="dd-box-focal" x="265" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="285" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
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

### 2. Category-Level Selling vs. Physical Room Assignment ("Run of House" Yield Optimization)

If a hotel has 50 King rooms and lets guests pick a specific room number (`Room 304`) 3 months in advance, the calendar quickly turns into "Swiss cheese": Room 304 is booked Mon–Tue, Room 305 is booked Tue–Thu, Room 306 is booked Thu–Fri—and when a guest tries to book a 4-night stay (Mon–Fri), the system says **"Sold Out"** even though rooms are sitting empty every single night!
- **How Airlines, Hotels, and Rental Cars Actually Work**: Sell **fungible category capacity** (`Standard King Room`) at booking time, and defer binding to a specific physical asset (`Room 304`) until 24 hours before check-in via a nightly **Tetris/Bin-Packing Defragmentation Solver** that packs reservations tightly to maximize contiguous multi-night availability.

### 3. Storing Wall-Clock Local Time + IANA Timezone ID (Why Pure UTC Breaks Future Bookings)

Every backend engineer is taught "Always store timestamps in UTC." **For future physical-world appointments, storing only UTC is a classic production bug.**
- **The Failure Scenario**: In January, a patient in Phoenix or London books a recurring therapy session for `April 15 at 9:00 AM local time`. Your server converts `9:00 AM` to UTC and stores `2026-04-15T09:00:00Z`. In March, Daylight Saving Time (DST) kicks in—or a government passes a law abolishing/shifting DST with 3 weeks' notice. Suddenly `09:00:00Z` renders as `10:00 AM` local time on the user's calendar!
- **Golden Rule for Future Events**: Always store the user's intended **wall-clock local datetime** (`2026-04-15T09:00:00`) alongside the **IANA timezone identifier** (`America/New_York` or `Europe/London`), and compute the UTC instant dynamically using the latest `tzdata` rules.

## Quick Reference

```
Search → Select → Hold (temp lock) → Confirm (payment) → Remind → Complete / Cancel

Availability Models:
  Slots        → appointments, classes (discrete blocks)
  Date-range   → hotels, rentals (spans multiple days)
  Inventory    → events, flights (countable units)

Cancellation Tiers:
  Free         → full refund, anytime
  Flexible     → free until X hours before, then partial
  Strict       → no refund after booking

No-Show Defense:
  Prepayment | Confirmation gates | Overbooking buffer | Penalty fees

Concurrency Defense:
  Pessimistic lock | Optimistic lock | Temporary holds with TTL

Status Flow:
  pending → held → confirmed → checked_in → completed
                       ↓              ↓
                   cancelled       no_show

Time Zones:
  Store UTC | Display local | Track venue IANA zone | Test DST edges

Key Data to Store Per Booking:
  booking_id, user_id, resource_id, status, start_time (UTC),
  end_time (UTC), timezone, created_at, confirmed_at,
  cancellation_deadline, cancellation_policy, price, payment_id,
  reminder_sent_at, no_show_flag, modification_history

Real-World Examples:
  Hotel      → date-range availability, overbooking, dynamic pricing, free cancellation
  Restaurant → slot-based, party size, waitlist, no-show penalties, walk-in buffer
  Doctor     → slot-based, multi-resource, buffer time, recurring, reminders
  Airline    → inventory-based, overbooking, strict cancellation, dynamic pricing
  Event      → inventory-based, group bookings, tiered seating, non-refundable
```
