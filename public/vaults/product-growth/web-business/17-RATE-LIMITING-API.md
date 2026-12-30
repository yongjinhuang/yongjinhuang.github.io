# Rate Limiting & API Management

## What Is It?

Rate limiting is controlling how many requests a client can make to your API in a given time period. API management is the broader discipline of designing, publishing, securing, and monitoring APIs — both internal APIs and APIs you expose to external developers. Together they protect your system from abuse, ensure fair usage, and turn your API into a product that others can consume reliably.

## Why Should You Care?

Without rate limiting, a single misbehaving client (or attacker) can bring down your entire service. A bot scraping your data, a bug in a client's code that fires requests in a loop, or a DDoS attack — all of these hit your API. Rate limiting is your first line of defense. Beyond protection, if your company offers an API as a product (like Stripe, Twilio, or OpenAI), you need proper API management: documentation, authentication, versioning, rate limits per plan, and usage tracking.

## How It Works (The Business Flow)

### Rate Limiting Flow

1. Client sends a request to your API
2. Rate limiter checks: how many requests has this client made in the current time window?
3. If under the limit → request is processed normally
4. If over the limit → return `429 Too Many Requests` with a `Retry-After` header
5. Client should respect the `Retry-After` header and slow down

### Rate Limit Headers

APIs typically return rate limit info in response headers:

```
X-RateLimit-Limit: 100        // Max requests per window
X-RateLimit-Remaining: 73     // Requests left in current window
X-RateLimit-Reset: 1709312400 // When the window resets (Unix timestamp)
```

This lets clients manage their request rate proactively instead of hitting the wall.

### API Key Management

1. Developer signs up for your API → gets an API key
2. API key is included with every request (header, query parameter)
3. Your server identifies the client by the key and applies the appropriate rate limit
4. Keys can be revoked, rotated, or scoped to specific endpoints
5. Usage is tracked per key for billing and monitoring

### API Versioning

APIs evolve. You need to change endpoints without breaking existing clients:

1. **URL versioning**: `/v1/users`, `/v2/users` — most common, most visible
2. **Header versioning**: `Accept: application/vnd.yourapi.v2+json` — cleaner URLs
3. **Query parameter**: `/users?version=2` — easy but less conventional

When you release `v2`:

- `v1` continues working (for a deprecation period, usually 6-12 months)
- New features only go to `v2`
- Communicate the migration timeline clearly

### Developer Portal

If your API is a product, developers need:

1. **Documentation**: Clear, up-to-date API reference with examples
2. **Authentication**: API key generation, OAuth app registration
3. **Playground**: Interactive API explorer to test endpoints
4. **SDKs**: Client libraries in popular languages (JavaScript, Python, Go)
5. **Changelog**: What changed in each version
6. **Status page**: Current API health and incident history

## Key Terms You'll Hear

| Term                      | What It Means                                                                                         |
| ------------------------- | ----------------------------------------------------------------------------------------------------- |
| **Rate Limit**            | Maximum number of requests allowed in a time window                                                   |
| **Throttling**            | Slowing down requests instead of rejecting them outright                                              |
| **429 Too Many Requests** | HTTP status code returned when rate limit is exceeded                                                 |
| **API Gateway**           | A proxy that sits in front of your API, handling auth, rate limiting, routing (Kong, AWS API Gateway) |
| **API Key**               | A unique identifier for an API consumer                                                               |
| **OAuth 2.0**             | Protocol for authorized API access on behalf of a user                                                |
| **Quota**                 | A broader usage limit (e.g., 10,000 API calls per month, 1GB storage)                                 |
| **Burst Limit**           | Short-term limit (e.g., 10 requests per second) vs sustained limit (1,000 per hour)                   |
| **Token Bucket**          | A rate limiting algorithm: tokens are added at a fixed rate, each request consumes a token            |
| **Sliding Window**        | A rate limiting approach that considers a rolling time window rather than fixed intervals             |
| **DDoS**                  | Distributed Denial of Service — flooding your API with requests to take it down                       |
| **WAF**                   | Web Application Firewall — filters malicious traffic before it reaches your API                       |
| **API Versioning**        | Maintaining multiple API versions simultaneously                                                      |
| **Deprecation**           | Announcing that an API version will be removed, giving clients time to migrate                        |
| **SLA**                   | Service Level Agreement — guaranteed uptime and performance (e.g., 99.9% uptime)                      |
| **Cost-Based Rate Limit** | Deducting points proportional to query/compute complexity (e.g., GraphQL query cost, LLM tokens)      |
| **Concurrency Limiter**   | Capping how many requests a client can have *in-flight simultaneously* rather than per minute         |
| **Load Shedding**         | Proactively dropping low-priority traffic with `503` when server CPU/latency crosses critical limits  |
| **GCRA**                  | Generic Cell Rate Algorithm — a memory-efficient leaky/token bucket calculation using a single timestamp |
| **Secret Rotation**       | Replacing an old API key with a new one using a dual-active overlap window for zero downtime          |

## Common Patterns

### Pattern 1: Fixed Window

Count requests in fixed time windows (e.g., 100 requests per minute, reset at each minute boundary).

**When it's used:** Simplest to implement. Good enough for most cases.

**Trade-off:** Burst problem — a client could make 100 requests at 11:59:59 and 100 more at 12:00:00 (200 requests in 2 seconds).

### Pattern 2: Sliding Window

Uses a rolling time window instead of fixed boundaries. Smooths out the burst problem.

**When it's used:** When you need more consistent rate enforcement.

**Trade-off:** Slightly more complex to implement. Uses more memory.

### Pattern 3: Token Bucket

Tokens are added to a bucket at a fixed rate. Each request consumes a token. If the bucket is empty, the request is rejected. Allows short bursts while enforcing average rates.

**When it's used:** Most production rate limiters. Allows bursts up to the bucket capacity.

**Trade-off:** Most flexible but more state to manage.

### Pattern 4: Tiered Rate Limits

Different rate limits for different plan tiers:

```
Free:       100 requests/hour
Pro:        1,000 requests/hour
Enterprise: 10,000 requests/hour
```

**When it's used:** API-as-a-product businesses (Stripe, OpenAI, Twilio).

**Trade-off:** Need to track usage per customer for billing. Upgrade path must be clear.

## Gotchas & Edge Cases

- **Rate limit by what?**: By API key? By IP address? By user ID? Each has different implications. IP-based limits can affect multiple users behind a NAT. Key-based limits don't catch unauthenticated abuse.
- **Don't rate limit health checks**: Monitoring systems hit your health endpoint frequently. Exempt it from rate limiting.
- **Graceful degradation**: Instead of hard-rejecting at the limit, consider degrading service quality (returning cached data, reducing response detail) before cutting off entirely.
- **Webhooks don't respect your rate limits**: If a third party sends you 10,000 webhooks in a burst, your webhook endpoint needs its own protection. Use a queue to buffer incoming webhooks.
- **Client-side retry storms**: If your API returns 429 and many clients retry simultaneously, you get a "thundering herd." Include jitter in `Retry-After` values.
- **Internal API rate limiting**: Even internal services should have rate limits. A bug in Service A shouldn't be able to overwhelm Service B.
- **Distributed rate limiting**: If your API runs on multiple servers, rate limits need to be shared (usually via Redis). Per-server limits are inaccurate.
- **Documentation is part of the product**: If developers can't understand your API from the docs, they won't use it. Invest in clear examples, error explanations, and quick-start guides.

## Industry War Stories & Non-Obvious Best Practices

### 1. Compute-Cost / Token-Budget Rate Limiting vs. Naive Request Counting (Plus Corporate NAT Traps)

Counting every HTTP request as `cost = 1` ("100 requests per minute") fails in real production APIs for two reasons:

1. **Asymmetric Request Cost**: `GET /api/v1/users/123` is a 0.5ms primary-key lookup (`cost = 1`), whereas `POST /api/v1/reports/export` scans 2 million rows (`cost = 500`), a deeply nested GraphQL query triggers 80 resolvers, and an LLM `/v1/chat/completions` call with a 100k-token prompt consumes seconds of GPU compute. Under a naive 100 req/min limit, an attacker or buggy script can send 100 heavy export requests per minute and melt your database while technically staying "under the rate limit."
2. **Corporate NAT / University / Carrier-Grade NAT (CGNAT) IP Sharing**: If you enforce strict IP-based rate limits (e.g., 60 req/min per IP) on authenticated or public routes, an entire enterprise customer headquarters (2,000 employees sharing one corporate egress IP) or a conference hotel Wi-Fi will get locked out with `429 Too Many Requests` within seconds.

**Best Practice:**
- **Cost-Based / Weighted Token Bucket**: Give each client a budget of **compute points** per window (e.g., 1,000 points/min). Assign static weights per endpoint (`GET /item` = 1 pt, `GET /search` = 10 pts, `POST /export` = 250 pts), or calculate cost dynamically (GraphQL AST complexity analysis before execution, or LLM `RPM` + `TPM`—Requests Per Minute and Tokens Per Minute). You can even refund unused estimated points after execution completes.
- **Composite Rate-Limit Keys**: Never rely solely on IP address for authenticated endpoints. Rate-limit authenticated requests by `tenant_id` or `api_key_id`. For unauthenticated endpoints (like `/login`), combine **two tiers**: a tight limit per `(ip, username)` tuple (e.g., 5 failed attempts/10 min) and a much higher ceiling per raw `ip` (e.g., 500 attempts/10 min) so one employee mistyping their password doesn't lock out their whole company office.

### 2. Concurrent In-Flight Request Limiters & Load Shedding

Time-window rate limiters (e.g., 100 req/min) **do not protect your database during a latency degradation**.

Imagine your database slows down from 10ms per query to 8,000ms per query due to a lock contention or slow disk. A client sending a steady, legal 10 requests/second (well below their 1,000 req/min limit) now accumulates **80 concurrent in-flight requests** holding open 80 database connections! Within seconds, one tenant exhausts the entire Postgres connection pool (`max_connections = 100`), causing a cascading outage for every other customer.

```html preview title="Concurrent In-Flight Request Limiters & Load Shedding"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Concurrent In-Flight Request Limiters &amp; Load Shedding</title>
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
      max-width: 1488px;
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
    svg { display: block; width: 100%; min-width: 1488px; }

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
    <h1>Concurrent In-Flight Request Limiters &amp; Load Shedding</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1488 364" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="17-rate-limiting-api-0-0-title 17-rate-limiting-api-0-0-desc">
        <title id="17-rate-limiting-api-0-0-title">Concurrent In-Flight Request Limiters &amp; Load Shedding</title>
        <desc id="17-rate-limiting-api-0-0-desc">Architecture diagram for 2. Concurrent In-Flight Request Limiters &amp; Load Shedding illustrating relationships across Incoming API Request, Layer 1: Rate Limiter (Token Bucket: 1000 pts/min), 429 Too Many Requests + Retry-</desc>
        <defs>
          <pattern id="17-rate-limiting-api-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="17-rate-limiting-api-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="17-rate-limiting-api-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="17-rate-limiting-api-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="17-rate-limiting-api-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#17-rate-limiting-api-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 228,148 H 245 Q 248,148 248,151 V 151 Q 248,154 251,154 H 320" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#17-rate-limiting-api-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 516,139 H 528 Q 536,139 536,131 V 94 Q 536,86 544,86 H 616" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-rate-limiting-api-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 516,161 H 544 Q 552,161 552,169 V 186 Q 552,194 560,194 H 608" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-rate-limiting-api-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 808,182 H 820 Q 828,182 828,174 V 100 Q 828,92 836,92 H 908" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-rate-limiting-api-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 808,206 H 840 Q 844,206 844,202 V 202 Q 844,198 848,198 H 900" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-rate-limiting-api-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1116,186 H 1128 Q 1136,186 1136,178 V 110 Q 1136,102 1144,102 H 1208" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-rate-limiting-api-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 1116,210 H 1148 Q 1152,210 1152,206 V 206 Q 1152,202 1156,202 H 1212" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#17-rate-limiting-api-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 228,148 H 245 Q 248,148 248,151 V 151 Q 248,154 251,154 H 320"/>
        <rect class="dd-mask" x="542" y="67" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="576" y="76" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">OVER QUOTA</text>
        <rect class="dd-mask" x="562" y="175" width="36" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="580" y="184" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">PASS</text>
        <rect class="dd-mask" x="836" y="131" width="64" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="868" y="140" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">POOL FULL</text>
        <rect class="dd-mask" x="1144" y="138" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1194" y="147" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">SYSTEM OVERLOAD…</text>
        <rect class="dd-mask" x="1156" y="183" width="52" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="1182" y="192" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">HEALTHY</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Incoming API Request">
          <rect class="dd-mask" x="48" y="120" width="180" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="48" y="120" width="180" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="138" y="152" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Incoming API Request</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Layer 1: Rate Limiter">
          <rect class="dd-mask" x="320" y="112" width="196" height="76" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="320" y="112" width="196" height="76" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="328" y="118" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="348" y="127" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="418" y="153" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 1: Rate Limiter</text>
          <text class="dd-txt-muted" x="418" y="171" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Token Bucket: 1000 pts/min)</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: 429 Too Many Requests, Layer 2: Concurrency Limiter">
          <rect class="dd-mask" x="616" y="56" width="188" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="616" y="56" width="188" height="60" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="710" y="82" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">429 Too Many Requests</text>
          <text class="dd-txt-muted" x="710" y="100" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">+ Retry-After (with jitter)</text>
          <rect class="dd-mask" x="608" y="152" width="200" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="608" y="152" width="200" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="616" y="158" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="636" y="167" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="708" y="190" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 2: Concurrency</text>
          <text class="dd-txt-ink" x="708" y="205" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Limiter</text>
          <text class="dd-txt-muted" x="708" y="223" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Max 15 In-Flight per Tenant)</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: 429 Too Many Concurrent Requests, Layer 3: Global Load Shedder">
          <rect class="dd-mask" x="908" y="60" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="908" y="60" width="204" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="1010" y="85" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">429 Too Many Concurrent</text>
          <text class="dd-txt-ink" x="1010" y="100" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Requests</text>
          <rect class="dd-mask" x="900" y="152" width="216" height="84" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="900" y="152" width="216" height="84" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="908" y="158" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="928" y="167" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="1008" y="190" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Layer 3: Global Load</text>
          <text class="dd-txt-ink" x="1008" y="205" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Shedder</text>
          <text class="dd-txt-muted" x="1008" y="223" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Queue Wait / P99 Latency Check)</text>
        </g>
        <g data-motion-item data-step="5" aria-label="Stage 5: 503 Service Unavailable, Execute Handler &amp; Release Slot">
          <rect class="dd-mask" x="1208" y="72" width="224" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1208" y="72" width="224" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1320" y="98" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">503 Service Unavailable</text>
          <text class="dd-txt-muted" x="1320" y="116" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Drop Low-Priority Traffic First)</text>
          <rect class="dd-mask" x="1212" y="168" width="216" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="1212" y="168" width="216" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="1320" y="193" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Execute Handler &amp; Release</text>
          <text class="dd-txt-ink" x="1320" y="208" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Slot</text>
        </g>
        <line class="dd-rule" x1="40" y1="312" x2="1448" y2="312" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="328" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="340" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="340" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="340" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="348" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

**Production Defense (Stripe / AWS Architecture):**
1. **Per-Tenant Concurrency Limiter**: Track currently executing (`in_flight`) requests per API key using an atomic Redis counter or lease with a short safety TTL (e.g., max 20 concurrent requests per tenant). Increment on request start, decrement in `finally`. If a tenant's queries hang, they can only tie up at most 20 worker threads/connections, isolating the blast radius ("bulkhead pattern").
2. **Priority-Aware Load Shedding**: When overall server CPU, event-loop lag, or DB connection pool utilization exceeds 85% (measured via adaptive algorithms like Little's Law / Netflix `concurrency-limits`), proactively shed lower-priority traffic (analytics pings, background syncs, free-tier batch jobs) immediately at the gateway with `503 Service Unavailable`, preserving capacity for critical paths (`POST /checkout`, `POST /payments`).

### 3. Zero-Downtime Dual-Key API Secret Rotation & Scoped Fine-Grained Tokens

How you generate, store, and rotate API keys determines whether a leaked credential causes a minor alert or a company-ending breach.

#### Never Store Plaintext API Keys in Your Database

Treat API secret keys like passwords. If an attacker dumps your `api_keys` table via SQL injection or a backup leak, plaintext keys let them impersonate every customer immediately.
- **Prefix + Hash Pattern (GitHub / Stripe / Slack style)**: Format keys with a human-readable prefix, a key ID, a random secret, and a checksum: e.g., `sk_live_7f9a2b_98xK2mP4qR7vL1nZ...`.
  - The prefix (`sk_live_`, `sk_test_`) lets GitHub Secret Scanning and pre-commit hooks detect accidentally committed keys via regex.
  - Store only `key_prefix` (`sk_live_7f9a2b`) and `SHA-256(full_key)` (or HMAC-SHA256) in your database. Show the full key to the developer **only once** upon creation.

#### Zero-Downtime Rolling Key Rotation

In production, if a customer needs to rotate a compromised or expiring API key, revoking the old key immediately breaks their running production servers before their new deployment finishes propagating.

```
Timeline of Zero-Downtime Key Rotation:
1. Key A is active.
2. Customer clicks "Roll Key" (with 24h grace period):
   - Server generates Key B (immediately active).
   - Server sets Key A `expires_at = NOW() + 24 hours` (both Key A and Key B work!).
3. Customer deploys Key B across their fleet and verifies traffic on Key A drops to 0.
4. Customer clicks "Expire Key A Now" (or 24h timer auto-revokes Key A).
```

#### Scoped Fine-Grained Tokens

Never issue a single "god-mode" API key per account. Let customers create multiple independent keys with:
- **Resource & Action Scopes**: `orders:read`, `payments:write`, `webhooks:manage` (so a key embedded in a reporting script cannot initiate refunds).
- **Environment Isolation**: Strict separation between `sk_test_...` (sandbox) and `sk_live_...` (production).
- **Optional IP Allowlisting**: Enterprise keys can restrict usage to specific CIDR blocks (`203.0.113.0/24`).

## Quick Reference

| Scenario                   | Rate Limiting & Protection Strategy                                         |
| -------------------------- | --------------------------------------------------------------------------- |
| Public / Partner API       | Weighted token bucket (compute cost) + per-tenant concurrency limit         |
| LLM / AI API               | Dual bucket: `RPM` (Requests/Min) + `TPM` (Tokens/Min) + max concurrent     |
| Login / Auth endpoint      | Two-tier: strict per `(IP, username)` + higher ceiling per IP (NAT-safe)    |
| Webhook receiver           | Fast `202 Accepted` → durable queue (SQS/Kafka) → rate-limited workers      |
| Database slowdown          | Per-tenant in-flight concurrency cap + priority-aware load shedding (`503`) |
| API key storage & rotation | Prefix (`sk_live_`) + SHA-256 hash in DB + dual-active grace window on roll |

| Algorithm / Limiter  | Best For                                                            |
| -------------------- | ------------------------------------------------------------------- |
| Fixed window         | Simple internal counters, coarse hourly/daily quotas                |
| Sliding window       | Smooth enforcement without boundary double-bursts                   |
| Token bucket / GCRA  | Bursty traffic with sustained average rate and weighted point costs |
| Concurrency limiter  | Protecting DB connection pools and worker threads from slow queries |
