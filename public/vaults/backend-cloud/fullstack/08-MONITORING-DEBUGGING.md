# Monitoring & Debugging

## Overview

In a full-stack role, you are responsible for code that runs across browsers, servers, databases, and third-party services. When something goes wrong -- and it will -- you need the instrumentation to detect it, the tooling to diagnose it, and the process to resolve it quickly. Interviewers ask about monitoring and debugging because they reveal whether you can operate what you build. Writing features is half the job; keeping them running in production is the other half.

This guide covers structured logging, distributed tracing, metrics collection, APM tools, error tracking, health checks, alerting strategies, and performance profiling across both frontend and backend.

---

## Core Concepts

### 1. Structured Logging

Structured logging means emitting log entries as key-value data (typically JSON) rather than free-form text. This makes logs machine-parseable, searchable, and aggregatable.

**Log Levels and When to Use Them:**

| Level   | Purpose                              | Example                                                |
| ------- | ------------------------------------ | ------------------------------------------------------ |
| `FATAL` | Application cannot continue          | Database connection pool exhausted, OOM                |
| `ERROR` | A request or operation failed        | Unhandled exception, external API returned 500         |
| `WARN`  | Something unexpected but recoverable | Retry succeeded on second attempt, deprecated API call |
| `INFO`  | Normal business events               | User registered, order placed, deployment completed    |
| `DEBUG` | Detailed diagnostic info             | SQL queries, cache hits/misses, request payloads       |
| `TRACE` | Extremely fine-grained flow          | Entering/exiting functions, loop iterations            |

**Production Rule:** Log at `INFO` and above in production. Enable `DEBUG` temporarily via a feature flag or log-level endpoint when investigating issues.

**What to Include in Every Log Entry:**

- Timestamp (ISO 8601 with timezone)
- Log level
- Service name and version
- Request ID / correlation ID
- User ID (if authenticated)
- The message
- Relevant context (order_id, payment_id, etc.)

**What Never to Log:**

- Passwords, tokens, API keys
- Full credit card numbers, SSNs
- Personal health information
- Raw request bodies containing sensitive data

### 2. Distributed Tracing

In a microservices or multi-tier architecture, a single user request may touch 5-10 services. Distributed tracing follows that request across service boundaries by propagating a trace ID.

**Key Concepts:**

- **Trace**: The entire journey of a request through the system
- **Span**: A single unit of work within a trace (e.g., one HTTP call, one database query)
- **Trace ID**: A globally unique identifier propagated across all services
- **Span ID**: Identifies a specific span within the trace
- **Parent Span ID**: Links child spans to their parent, forming a tree

**How It Works:**

1. The first service (or API gateway) generates a trace ID
2. Each service creates a span for its work, recording start time, duration, and metadata
3. The trace ID is propagated via HTTP headers (`traceparent`, `X-Request-ID`) or message metadata
4. All spans are sent to a collector (Jaeger, Zipkin, or an APM backend)
5. The collector assembles spans into a trace timeline

**OpenTelemetry** is the industry standard for instrumentation. It provides vendor-neutral SDKs for traces, metrics, and logs across all major languages.

### 3. Metrics

Metrics are numerical measurements collected over time. Unlike logs (which record individual events), metrics track aggregates and trends.

**The Four Golden Signals (from Google SRE):**

| Signal         | What It Measures        | Example                                |
| -------------- | ----------------------- | -------------------------------------- |
| **Latency**    | Time to serve a request | P50 = 80ms, P95 = 300ms, P99 = 1200ms  |
| **Traffic**    | Demand on the system    | 2,000 requests/second                  |
| **Errors**     | Rate of failed requests | 0.3% of requests return 5xx            |
| **Saturation** | How full a resource is  | CPU at 75%, memory at 60%, disk at 85% |

**Metric Types (Prometheus model):**

- **Counter**: Monotonically increasing value (total requests served, total errors)
- **Gauge**: Value that can go up or down (current active connections, queue depth)
- **Histogram**: Distribution of values (request latency buckets)
- **Summary**: Similar to histogram but calculates quantiles client-side

### 4. Application Performance Monitoring (APM)

APM tools combine traces, metrics, and logs into a unified platform. They automatically instrument frameworks, databases, and HTTP clients to provide end-to-end visibility.

**Popular APM Tools:**

| Tool              | Strengths                                               | Pricing Model                |
| ----------------- | ------------------------------------------------------- | ---------------------------- |
| **Datadog**       | Broad integrations, unified platform, strong dashboards | Per host + ingestion volume  |
| **New Relic**     | Full-stack observability, generous free tier            | Per GB ingested              |
| **Grafana Stack** | Open-source, composable (Loki + Tempo + Mimir)          | Self-hosted free, cloud paid |
| **Elastic APM**   | Integrates with ELK stack, strong search                | Self-hosted free, cloud paid |
| **AWS X-Ray**     | Native AWS integration                                  | Per trace recorded           |

### 5. Error Tracking

Error tracking tools (Sentry, Bugsnag, Rollbar) capture exceptions with full context: stack traces, request data, user info, breadcrumbs of events leading up to the error, and source maps for minified frontend code.

**Key capabilities:**

- Grouping duplicate errors into issues
- Tracking error frequency and regression
- Alerting on new or spiking errors
- Source map support for frontend errors
- Release tracking (which deploy introduced the bug?)

### 6. Health Checks

Health check endpoints let load balancers, orchestrators (Kubernetes), and monitoring systems verify a service is operational.

**Two levels:**

- **Liveness**: "Is the process alive?" Returns 200 if the server can respond. Used by Kubernetes to restart crashed containers.
- **Readiness**: "Can this instance handle traffic?" Checks database connectivity, cache availability, downstream dependencies. Used by Kubernetes to route traffic.

### 7. Alerting Strategies

Good alerting is about signal-to-noise ratio. Too many alerts cause alert fatigue; too few mean you miss real incidents.

**Alert on symptoms, not causes:**

- Good: "Error rate > 5% for 5 minutes" (symptom -- users are affected)
- Bad: "CPU > 80%" (cause -- might be normal during a batch job)

**Severity levels:**

| Severity      | Response                      | Example                               |
| ------------- | ----------------------------- | ------------------------------------- |
| P1 - Critical | Page on-call immediately      | Site is down, data loss               |
| P2 - High     | Respond within 30 minutes     | Feature degraded, error rate elevated |
| P3 - Medium   | Respond during business hours | Non-critical feature broken           |
| P4 - Low      | Address in next sprint        | Cosmetic issue, minor inefficiency    |

### 8. Performance Profiling

**Backend profiling:**

- CPU profiling: Where is computation time spent? (Go `pprof`, Python `cProfile`, Node.js `--prof`)
- Memory profiling: Where are allocations happening? Detecting leaks
- Database query profiling: `EXPLAIN ANALYZE`, slow query logs
- I/O profiling: Network calls, file system operations

**Frontend profiling:**

- Chrome DevTools Performance tab: Flame charts, main thread activity
- Lighthouse: Core Web Vitals (LCP, FID/INP, CLS)
- React Profiler: Component render times, unnecessary re-renders
- Network waterfall: Request timing, bundle sizes, lazy loading effectiveness
- Memory snapshots: Detached DOM nodes, growing heap

---

## Practical Scenarios

### Scenario 1: Diagnosing a Latency Spike

**Situation:** Dashboard shows P95 latency jumped from 300ms to 2 seconds at 2:15 PM.

**Investigation Steps:**

1. Check metrics dashboard: Is it all endpoints or specific ones?
2. Correlate with deployment timeline: Was there a deploy at 2:15?
3. Check downstream dependencies: Are database queries slower? External API latency?
4. Pull distributed traces for slow requests: Where is the time being spent?
5. Check resource metrics: CPU, memory, connection pools, thread pools
6. Review recent code changes if correlated with a deploy

**Root Cause Found:** A new feature added an N+1 query. Each order listing was making one query per order item instead of a single JOIN.

### Scenario 2: Intermittent 500 Errors

**Situation:** Error tracking shows sporadic 500 errors on the checkout endpoint. Rate is 0.5% -- low but consistent.

**Investigation Steps:**

1. Group errors in Sentry by exception type and stack trace
2. Look for patterns: specific users, specific products, specific times?
3. Check the trace for a failing request: which span failed?
4. Review the error context: what was the request payload?
5. Reproduce locally with the same payload

**Root Cause Found:** A race condition in inventory reservation. When two users purchased the last item simultaneously, the second request threw an unhandled exception from the database constraint violation.

### Scenario 3: Memory Leak in Production

**Situation:** A Node.js service restarts every 6 hours due to OOM kills. Memory usage grows linearly.

**Investigation Steps:**

1. Confirm the pattern via memory metrics over 24 hours
2. Take heap snapshots at intervals (1 hour apart)
3. Compare snapshots: what objects are growing?
4. Check for common leak patterns: event listeners not removed, closures holding references, growing caches without eviction
5. Review recent changes to the service

**Root Cause Found:** An in-memory cache for user sessions had no TTL or size limit. Every authenticated request added an entry that was never evicted.

### Scenario 4: Frontend Performance Degradation

**Situation:** Core Web Vitals scores dropped. LCP went from 1.8s to 4.2s after a release.

**Investigation Steps:**

1. Run Lighthouse on the affected pages
2. Check the Network waterfall: is there a new large resource?
3. Check the main thread: is there a long task blocking rendering?
4. Compare the JavaScript bundle sizes before and after the release
5. Check if third-party scripts were added

**Root Cause Found:** A new analytics library was imported synchronously in the main bundle, adding 180KB of JavaScript and blocking rendering.

---

## Interview Questions

### Question 1: How would you implement structured logging in a Node.js application?

**Answer:**

Use a logging library like `pino` or `winston` that outputs JSON. Create a logger factory that attaches common context (service name, version, environment) to every log entry. Use middleware to attach request-scoped context (request ID, user ID) using AsyncLocalStorage.

```typescript
// logger.ts
import pino from 'pino';

const logger = pino({
  level: process.env.LOG_LEVEL || 'info',
  formatters: {
    level(label) {
      return { level: label };
    },
  },
  base: {
    service: 'order-service',
    version: process.env.APP_VERSION,
    env: process.env.NODE_ENV,
  },
  timestamp: pino.stdTimeFunctions.isoTime,
  redact: [
    'req.headers.authorization',
    'req.body.password',
    'req.body.creditCard',
  ],
});

export default logger;
```

```typescript
// request-context.ts
import { AsyncLocalStorage } from 'node:async_hooks';

interface RequestContext {
  requestId: string;
  userId?: string;
  traceId?: string;
}

export const requestContext = new AsyncLocalStorage<RequestContext>();

export function getRequestContext(): RequestContext | undefined {
  return requestContext.getStore();
}
```

```typescript
// middleware/logging.ts
import { randomUUID } from 'node:crypto';
import logger from '../logger';
import { requestContext } from '../request-context';

export function requestLoggingMiddleware(req, res, next) {
  const requestId = req.headers['x-request-id'] || randomUUID();
  const ctx = {
    requestId,
    userId: req.user?.id,
    traceId: req.headers['traceparent'],
  };

  requestContext.run(ctx, () => {
    const startTime = process.hrtime.bigint();

    res.on('finish', () => {
      const durationMs =
        Number(process.hrtime.bigint() - startTime) / 1_000_000;
      logger.info(
        {
          ...ctx,
          method: req.method,
          path: req.path,
          statusCode: res.statusCode,
          durationMs: Math.round(durationMs),
          userAgent: req.headers['user-agent'],
        },
        'Request completed'
      );
    });

    next();
  });
}
```

### Question 2: Explain the difference between logs, metrics, and traces. When would you use each?

**Answer:**

These are the three pillars of observability, each serving a different purpose:

**Logs** record discrete events with full context. Use them when you need to understand _what happened_ for a specific request or operation. They are high-cardinality (every request generates entries) and high-volume.

**Metrics** record numerical measurements over time in aggregate. Use them to understand _trends and patterns_ -- is latency increasing? Is the error rate spiking? They are low-cardinality and efficient to store.

**Traces** record the journey of a request across services. Use them to understand _where time is spent_ in a distributed system and to pinpoint which service or operation is the bottleneck.

In practice: metrics tell you _something is wrong_, traces tell you _where it is wrong_, and logs tell you _why it is wrong_.

### Question 3: How do you set up effective alerting without causing alert fatigue?

**Answer:**

Five principles:

1. **Alert on symptoms, not causes.** Alert on "error rate > 5%" rather than "CPU > 80%." Users care about symptoms.

2. **Use multiple severity levels.** Not every alert needs to page someone at 3 AM. P1 pages immediately; P3 creates a ticket for business hours.

3. **Set meaningful thresholds with appropriate windows.** "Error rate > 5% for 5 minutes" prevents alerts from one-off spikes. Use burn-rate based alerting for SLO violations.

4. **Every alert must be actionable.** If the on-call engineer cannot do anything about it, it should not page. Include a runbook link in every alert.

5. **Review and prune regularly.** Track alert frequency. If an alert fires weekly and is always ignored, either fix the underlying issue or remove the alert.

### Question 4: A service is throwing 500 errors intermittently. Walk me through your debugging process.

**Answer:**

1. **Quantify:** Check error rate in metrics. Is it 0.1% or 10%? Is it increasing?
2. **Identify patterns:** Check error tracking (Sentry). Are errors grouped by one root cause or many? Is it specific endpoints, specific users, or random?
3. **Read the traces:** Pull a distributed trace for a failing request. Identify which span failed and what the error message was.
4. **Read the logs:** Find the correlated log entries using the request ID. Look at the full error stack trace and the request context.
5. **Form a hypothesis:** Based on the error, context, and patterns, hypothesize the cause.
6. **Reproduce:** Try to reproduce the issue locally or in staging with the same inputs.
7. **Fix and verify:** Deploy the fix. Watch the error rate return to baseline. Confirm in error tracking that no new occurrences appear.

### Question 5: How would you implement health checks for a microservice?

**Answer:**

Implement two endpoints:

```typescript
// health.ts - Express example
import { Router } from 'express';
import { Pool } from 'pg';
import { createClient } from 'redis';

const router = Router();

// Liveness: Is the process alive and responsive?
router.get('/health/live', (req, res) => {
  res.status(200).json({ status: 'ok' });
});

// Readiness: Can this instance serve traffic?
router.get('/health/ready', async (req, res) => {
  const checks = {
    database: await checkDatabase(),
    cache: await checkCache(),
    diskSpace: checkDiskSpace(),
  };

  const allHealthy = Object.values(checks).every((c) => c.status === 'ok');

  res.status(allHealthy ? 200 : 503).json({
    status: allHealthy ? 'ok' : 'degraded',
    checks,
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
});

async function checkDatabase(): Promise<HealthCheck> {
  try {
    const start = Date.now();
    await pool.query('SELECT 1');
    return { status: 'ok', responseTimeMs: Date.now() - start };
  } catch (error) {
    return { status: 'fail', error: error.message };
  }
}

async function checkCache(): Promise<HealthCheck> {
  try {
    const start = Date.now();
    await redisClient.ping();
    return { status: 'ok', responseTimeMs: Date.now() - start };
  } catch (error) {
    return { status: 'fail', error: error.message };
  }
}

function checkDiskSpace(): HealthCheck {
  // Check available disk space
  const freePercent = getFreeSpacePercent();
  return freePercent > 10
    ? { status: 'ok', freePercent }
    : { status: 'warn', freePercent };
}

interface HealthCheck {
  status: 'ok' | 'warn' | 'fail';
  responseTimeMs?: number;
  error?: string;
  [key: string]: unknown;
}

export default router;
```

In Kubernetes, configure these as probes:

```yaml
livenessProbe:
  httpGet:
    path: /health/live
    port: 3000
  initialDelaySeconds: 10
  periodSeconds: 15
  failureThreshold: 3

readinessProbe:
  httpGet:
    path: /health/ready
    port: 3000
  initialDelaySeconds: 5
  periodSeconds: 10
  failureThreshold: 2
```

### Question 6: How do you profile a slow React application?

**Answer:**

1. **Measure first:** Run Lighthouse to get baseline Core Web Vitals scores (LCP, INP, CLS).

2. **Check the bundle:** Use `webpack-bundle-analyzer` or `next build --analyze` to identify large dependencies. Look for libraries that can be replaced with smaller alternatives or lazy loaded.

3. **Profile rendering:** Use React DevTools Profiler to record a session. Look for:

   - Components re-rendering unnecessarily (missing `memo`, unstable props)
   - Expensive computations in render (should be in `useMemo`)
   - Large component trees rendering on every state change

4. **Check the network waterfall:** In Chrome DevTools Network tab, look for:

   - Render-blocking resources
   - Large images without lazy loading
   - Uncompressed assets
   - Sequential API calls that could be parallelized

5. **Profile the main thread:** In Chrome DevTools Performance tab, record a session and look for long tasks (> 50ms) that block interactivity.

6. **Fix in priority order:** Largest impact first. Often the top three issues account for 80% of the slowness.

### Question 7: What is OpenTelemetry and why does it matter?

**Answer:**

OpenTelemetry (OTel) is a vendor-neutral, open-source observability framework for generating, collecting, and exporting telemetry data (traces, metrics, logs). It is the merger of OpenTracing and OpenCensus and is now the CNCF standard.

**Why it matters:**

- **Vendor neutrality:** Instrument once, export to any backend (Datadog, Jaeger, Prometheus, Grafana Cloud). No vendor lock-in.
- **Automatic instrumentation:** SDKs auto-instrument popular frameworks (Express, Django, Gin, Spring) and libraries (HTTP clients, database drivers, message queues).
- **Correlation:** Traces, metrics, and logs share context (trace ID), enabling you to jump from a metric spike to the relevant traces to the specific logs.
- **Industry standard:** Supported by all major observability vendors. Skills are transferable.

### Question 8: How do you handle logging in a frontend application?

**Answer:**

Frontend logging is different from backend because logs are generated in the user's browser, not on your servers. You need to send them somewhere.

**Approach:**

1. **Capture errors automatically:** Use `window.onerror` and `window.onunhandledrejection` to catch uncaught exceptions.
2. **Use an error tracking service:** Sentry, Bugsnag, or LogRocket. These capture errors with stack traces, source maps, session replay, and breadcrumbs.
3. **Log meaningful user actions as breadcrumbs:** Page navigations, button clicks, API calls. When an error occurs, you have context about what the user was doing.
4. **Respect performance:** Buffer and batch log submissions. Do not send an HTTP request for every log statement.
5. **Respect privacy:** Do not log PII. Scrub sensitive data before sending.

```typescript
// error-boundary.tsx
import { Component, ErrorInfo, ReactNode } from 'react';
import * as Sentry from '@sentry/react';

interface Props {
  children: ReactNode;
  fallback: ReactNode;
}

interface State {
  hasError: boolean;
}

class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    Sentry.captureException(error, {
      extra: {
        componentStack: errorInfo.componentStack,
      },
    });
  }

  render() {
    if (this.state.hasError) {
      return this.props.fallback;
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
```

---

## Code Examples

### Example 1: Prometheus Metrics in a Node.js Service

```typescript
// metrics.ts
import {
  Registry,
  Counter,
  Histogram,
  Gauge,
  collectDefaultMetrics,
} from 'prom-client';

const registry = new Registry();

collectDefaultMetrics({ register: registry });

export const httpRequestsTotal = new Counter({
  name: 'http_requests_total',
  help: 'Total number of HTTP requests',
  labelNames: ['method', 'path', 'status_code'] as const,
  registers: [registry],
});

export const httpRequestDuration = new Histogram({
  name: 'http_request_duration_seconds',
  help: 'HTTP request duration in seconds',
  labelNames: ['method', 'path'] as const,
  buckets: [0.01, 0.05, 0.1, 0.25, 0.5, 1, 2.5, 5, 10],
  registers: [registry],
});

export const activeConnections = new Gauge({
  name: 'active_connections',
  help: 'Number of active connections',
  registers: [registry],
});

export { registry };
```

```typescript
// middleware/metrics.ts
import {
  httpRequestsTotal,
  httpRequestDuration,
  activeConnections,
} from '../metrics';

export function metricsMiddleware(req, res, next) {
  activeConnections.inc();
  const end = httpRequestDuration.startTimer({
    method: req.method,
    path: req.route?.path || req.path,
  });

  res.on('finish', () => {
    end();
    activeConnections.dec();
    httpRequestsTotal.inc({
      method: req.method,
      path: req.route?.path || req.path,
      status_code: res.statusCode.toString(),
    });
  });

  next();
}
```

```typescript
// routes/metrics.ts -- Expose metrics endpoint for Prometheus scraping
import { Router } from 'express';
import { registry } from '../metrics';

const router = Router();

router.get('/metrics', async (req, res) => {
  res.set('Content-Type', registry.contentType);
  res.end(await registry.metrics());
});

export default router;
```

### Example 2: OpenTelemetry Setup

```typescript
// tracing.ts -- Initialize before importing any other modules
import { NodeSDK } from '@opentelemetry/sdk-node';
import { OTLPTraceExporter } from '@opentelemetry/exporter-trace-otlp-http';
import { OTLPMetricExporter } from '@opentelemetry/exporter-metrics-otlp-http';
import { getNodeAutoInstrumentations } from '@opentelemetry/auto-instrumentations-node';
import { Resource } from '@opentelemetry/resources';
import {
  ATTR_SERVICE_NAME,
  ATTR_SERVICE_VERSION,
} from '@opentelemetry/semantic-conventions';
import { PeriodicExportingMetricReader } from '@opentelemetry/sdk-metrics';

const sdk = new NodeSDK({
  resource: new Resource({
    [ATTR_SERVICE_NAME]: 'order-service',
    [ATTR_SERVICE_VERSION]: process.env.APP_VERSION || '0.0.0',
  }),
  traceExporter: new OTLPTraceExporter({
    url:
      process.env.OTEL_EXPORTER_OTLP_ENDPOINT ||
      'http://localhost:4318/v1/traces',
  }),
  metricReader: new PeriodicExportingMetricReader({
    exporter: new OTLPMetricExporter({
      url:
        process.env.OTEL_EXPORTER_OTLP_ENDPOINT ||
        'http://localhost:4318/v1/metrics',
    }),
    exportIntervalMillis: 30000,
  }),
  instrumentations: [
    getNodeAutoInstrumentations({
      '@opentelemetry/instrumentation-http': { enabled: true },
      '@opentelemetry/instrumentation-express': { enabled: true },
      '@opentelemetry/instrumentation-pg': { enabled: true },
      '@opentelemetry/instrumentation-redis': { enabled: true },
    }),
  ],
});

sdk.start();

process.on('SIGTERM', () => {
  sdk.shutdown().then(
    () => process.exit(0),
    (err) => {
      console.error('OTel shutdown error', err);
      process.exit(1);
    }
  );
});
```

### Example 3: Custom Span for Business Logic

```typescript
// services/order-service.ts
import { trace, SpanStatusCode } from '@opentelemetry/api';

const tracer = trace.getTracer('order-service');

export async function createOrder(
  userId: string,
  items: OrderItem[]
): Promise<Order> {
  return tracer.startActiveSpan('createOrder', async (span) => {
    try {
      span.setAttribute('user.id', userId);
      span.setAttribute('order.item_count', items.length);

      const inventory = await tracer.startActiveSpan(
        'checkInventory',
        async (inventorySpan) => {
          const result = await inventoryService.checkAvailability(items);
          inventorySpan.setAttribute(
            'inventory.all_available',
            result.allAvailable
          );
          inventorySpan.end();
          return result;
        }
      );

      if (!inventory.allAvailable) {
        span.setStatus({
          code: SpanStatusCode.ERROR,
          message: 'Items out of stock',
        });
        throw new Error('Items out of stock');
      }

      const order = await tracer.startActiveSpan(
        'persistOrder',
        async (dbSpan) => {
          const result = await orderRepository.create({ userId, items });
          dbSpan.setAttribute('order.id', result.id);
          dbSpan.end();
          return result;
        }
      );

      span.setAttribute('order.id', order.id);
      span.setStatus({ code: SpanStatusCode.OK });
      return order;
    } catch (error) {
      span.recordException(error);
      span.setStatus({ code: SpanStatusCode.ERROR, message: error.message });
      throw error;
    } finally {
      span.end();
    }
  });
}
```

### Example 4: Grafana Dashboard Configuration (as JSON model)

```json
{
  "title": "Service Overview",
  "panels": [
    {
      "title": "Request Rate",
      "type": "timeseries",
      "targets": [
        {
          "expr": "rate(http_requests_total{service=\"order-service\"}[5m])",
          "legendFormat": "{{method}} {{path}} {{status_code}}"
        }
      ]
    },
    {
      "title": "P95 Latency",
      "type": "timeseries",
      "targets": [
        {
          "expr": "histogram_quantile(0.95, sum by (le, path) (rate(http_request_duration_seconds_bucket{service=\"order-service\"}[5m])))",
          "legendFormat": "{{path}}"
        }
      ]
    },
    {
      "title": "Error Rate",
      "type": "stat",
      "targets": [
        {
          "expr": "sum(rate(http_requests_total{status_code=~\"5..\"}[5m])) / sum(rate(http_requests_total[5m])) * 100",
          "legendFormat": "Error %"
        }
      ]
    },
    {
      "title": "Active Connections",
      "type": "gauge",
      "targets": [
        {
          "expr": "active_connections{service=\"order-service\"}"
        }
      ]
    }
  ]
}
```

### Example 5: Frontend Performance Monitoring

```typescript
// web-vitals.ts
import { onCLS, onINP, onLCP, onFCP, onTTFB } from 'web-vitals';

interface VitalMetric {
  name: string;
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  id: string;
}

function sendToAnalytics(metric: VitalMetric) {
  const body = JSON.stringify({
    name: metric.name,
    value: metric.value,
    rating: metric.rating,
    id: metric.id,
    url: window.location.href,
    userAgent: navigator.userAgent,
    timestamp: new Date().toISOString(),
  });

  // Use sendBeacon for reliability (survives page unload)
  if (navigator.sendBeacon) {
    navigator.sendBeacon('/api/vitals', body);
  } else {
    fetch('/api/vitals', { method: 'POST', body, keepalive: true });
  }
}

export function initWebVitals() {
  onCLS(sendToAnalytics);
  onINP(sendToAnalytics);
  onLCP(sendToAnalytics);
  onFCP(sendToAnalytics);
  onTTFB(sendToAnalytics);
}
```

### Example 6: Alerting Rules (Prometheus Alertmanager)

```yaml
# alert-rules.yaml
groups:
  - name: service-alerts
    rules:
      - alert: HighErrorRate
        expr: |
          sum(rate(http_requests_total{status_code=~"5.."}[5m]))
          / sum(rate(http_requests_total[5m])) > 0.05
        for: 5m
        labels:
          severity: critical
        annotations:
          summary: 'High error rate detected'
          description: 'Error rate is {{ $value | humanizePercentage }} (threshold: 5%)'
          runbook: 'https://wiki.internal/runbooks/high-error-rate'

      - alert: HighLatency
        expr: |
          histogram_quantile(0.95, sum by (le, path) (rate(http_request_duration_seconds_bucket[5m]))) > 2
        for: 10m
        labels:
          severity: warning
        annotations:
          summary: 'P95 latency above 2 seconds'
          description: 'P95 latency is {{ $value }}s'

      - alert: ServiceDown
        expr: up{job="order-service"} == 0
        for: 1m
        labels:
          severity: critical
        annotations:
          summary: 'Service is down'
          description: '{{ $labels.instance }} has been down for more than 1 minute'

      - alert: MemoryUsageHigh
        expr: |
          process_resident_memory_bytes / (1024 * 1024 * 1024) > 1.5
        for: 15m
        labels:
          severity: warning
        annotations:
          summary: 'Memory usage above 1.5GB for 15 minutes'
          description: 'Current memory: {{ $value | humanize }}GB. Possible memory leak.'
```

---

## Quick Reference

### Observability at a Glance

```html preview title="Observability at a Glance"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Observability at a Glance</title>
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
      max-width: 1280px;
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
    svg { display: block; width: 100%; min-width: 1280px; }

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
    <p class="eyebrow">Steps · Backend Cloud</p>
    <h1>Observability at a Glance</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1280 560" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="08-monitoring-debugging-0-0-title 08-monitoring-debugging-0-0-desc">
        <title id="08-monitoring-debugging-0-0-title">Observability at a Glance</title>
        <desc id="08-monitoring-debugging-0-0-desc">Steps diagram for Observability at a Glance illustrating relationships across Metrics 'Something is wrong' -&gt; Dashboards, Alerts, Traces 'Where is it wrong' -&gt; Distributed trace view, Logs 'Why is it wrong' -&gt; Log search</desc>
        <defs>
          <pattern id="08-monitoring-debugging-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="08-monitoring-debugging-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="08-monitoring-debugging-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="08-monitoring-debugging-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="08-monitoring-debugging-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#08-monitoring-debugging-0-0-dots)" opacity="0.55"/>
        <rect class="dd-box-store" data-role="rail" data-step="1" data-index="1" x="304" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <rect class="dd-box-focal" data-role="rail" data-step="2" data-index="2" data-focal="true" x="528" y="188" width="224" height="48" fill="rgba(191,69,32,0.08)"/>
        <line class="dd-line-accent" x1="528" y1="188" x2="752" y2="188" stroke="#bf4520" stroke-width="1.2"/>
        <line class="dd-line-accent" x1="528" y1="236" x2="752" y2="236" stroke="#bf4520" stroke-width="1.2"/>
        <rect class="dd-box-store" data-role="rail" data-step="3" data-index="3" x="752" y="188" width="224" height="48" fill="rgba(45,49,66,0.05)"/>
        <g data-motion-item data-step="1" aria-label="Step 1: Metrics">
          <text class="dd-txt-muted" data-role="number" data-step="1" x="416" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">01</text>
          <line class="dd-line-muted" x1="416" y1="128" x2="416" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="416" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="1" cx="416" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="404" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 19l18 0" /><path d="M5 7a1 1 0 0 1 1 -1h12a1 1 0 0 1 1 1v8a1 1 0 0 1 -1 1h-12a1 1 0 0 1 -1 -1l0 -8" /></svg>
          <text class="dd-txt-ink" x="416" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Metrics</text>
          <text class="dd-txt-muted" x="416" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&#x27;Something is wrong&#x27; · -&gt;</text>
          <text class="dd-txt-muted" x="416" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Dashboards, Alerts</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Step 2: Traces">
          <text class="dd-txt-accent" data-role="number" data-step="2" x="640" y="116" fill="#bf4520" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">02</text>
          <line class="dd-line-accent" x1="640" y1="128" x2="640" y2="164" stroke="#bf4520" stroke-width="1"/>
          <circle class="dd-mask" cx="640" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-focal" data-role="medallion" data-step="2" data-focal="true" cx="640" cy="212" r="36" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
          <svg aria-hidden="true" x="628" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#bf4520" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3" /><path d="M3 15a3 3 0 0 1 3 -3h12a3 3 0 0 1 3 3v2a3 3 0 0 1 -3 3h-12a3 3 0 0 1 -3 -3l0 -2" /><path d="M7 8l0 .01" /><path d="M7 16l0 .01" /></svg>
          <text class="dd-txt-accent" x="640" y="304" fill="#bf4520" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Traces</text>
          <text class="dd-txt-muted" x="640" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&#x27;Where is it wrong&#x27; · -&gt;</text>
          <text class="dd-txt-muted" x="640" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">Distributed trace view</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Step 3: Logs">
          <text class="dd-txt-muted" data-role="number" data-step="3" x="864" y="116" fill="#4f5d75" font-size="8" font-weight="600" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.14em">03</text>
          <line class="dd-line-muted" x1="864" y1="128" x2="864" y2="164" stroke="#bfc0c0" stroke-width="1"/>
          <circle class="dd-mask" cx="864" cy="212" r="36" fill="#f5f5f5"/>
          <circle class="dd-box-backend" data-role="medallion" data-step="3" cx="864" cy="212" r="36" fill="#f5f5f5" stroke="#2d3142" stroke-width="1.2"/>
          <svg aria-hidden="true" x="852" y="200" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#2d3142" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M6 6a2 2 0 0 1 2 -2h8a2 2 0 0 1 2 2v4a2 2 0 0 1 -2 2h-8a2 2 0 0 1 -2 -2l0 -4" /><path d="M12 2v2" /><path d="M9 12v9" /><path d="M15 12v9" /><path d="M5 16l4 -2" /><path d="M15 14l4 2" /><path d="M9 18h6" /><path d="M10 8v.01" /><path d="M14 8v.01" /></svg>
          <text class="dd-txt-ink" x="864" y="304" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Logs</text>
          <text class="dd-txt-muted" x="864" y="332" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">&#x27;Why is it wrong&#x27; · -&gt; Log search,</text>
          <text class="dd-txt-muted" x="864" y="348" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">stack trace</text>
        </g>
        <line class="dd-rule" x1="80" y1="476" x2="1200" y2="476" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="80" y="496" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <circle class="dd-box-backend" cx="88" cy="518" r="6" fill="#f5f5f5" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="102" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Stage</text>
        <circle class="dd-box-focal" cx="188" cy="518" r="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1.2"/>
        <text class="dd-txt-muted" x="202" y="522" fill="#4f5d75" font-size="9" font-family="'Geist', system-ui, sans-serif">Focal transformation</text>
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

### Log Level Decision Tree

```html preview title="Log Level Decision Tree"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Log Level Decision Tree</title>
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
    <p class="eyebrow">Architecture · Backend Cloud</p>
    <h1>Log Level Decision Tree</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 960 644" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="08-monitoring-debugging-1-1-title 08-monitoring-debugging-1-1-desc">
        <title id="08-monitoring-debugging-1-1-title">Log Level Decision Tree</title>
        <desc id="08-monitoring-debugging-1-1-desc">Architecture diagram for Log Level Decision Tree illustrating relationships across Did the request/operation FAIL?, Is it unexpected?, ERROR, WARN and 5 related components.</desc>
        <defs>
          <pattern id="08-monitoring-debugging-1-1-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="08-monitoring-debugging-1-1-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="08-monitoring-debugging-1-1-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="08-monitoring-debugging-1-1-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="08-monitoring-debugging-1-1-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#08-monitoring-debugging-1-1-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 446,104 V 116 Q 446,124 438,124 H 368 Q 360,124 360,132 V 184" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#08-monitoring-debugging-1-1-arrow-accent)"/>
        <path class="dd-line-muted" d="M 335,248 V 260 Q 335,268 327,268 H 196 Q 188,268 188,276 V 364" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-monitoring-debugging-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 385,248 V 276 Q 385,284 377,284 H 372 Q 364,284 364,292 V 364" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-monitoring-debugging-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 514,104 V 132 Q 514,140 522,140 H 570 Q 578,140 578,148 V 184" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-monitoring-debugging-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 547,248 V 297 Q 547,300 544,300 H 543 Q 540,300 540,303 V 364" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-monitoring-debugging-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 609,248 V 308 Q 609,316 617,316 H 734 Q 742,316 742,324 V 360" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-monitoring-debugging-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 713,424 V 436 Q 713,444 705,444 H 400 Q 392,444 392,452 V 504" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-monitoring-debugging-1-1-arrow)"/>
        <path class="dd-line-muted" d="M 771,424 V 452 Q 771,460 763,460 H 576 Q 568,460 568,468 V 504" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#08-monitoring-debugging-1-1-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 446,104 V 116 Q 446,124 438,124 H 368 Q 360,124 360,132 V 184"/>
        <rect class="dd-mask" x="387" y="131" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="403" y="140" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="246" y="275" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="262" y="284" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="372" y="318" width="100" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="422" y="327" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO (EXPECTED, E…</text>
        <rect class="dd-mask" x="534" y="121" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="546" y="130" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="548" y="326" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="564" y="335" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="664" y="297" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="676" y="306" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="536" y="425" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="552" y="434" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="658" y="441" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="670" y="450" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Did the request/operation FAIL?">
          <rect class="dd-mask" x="372" y="48" width="216" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="372" y="48" width="216" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="480" y="73" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Did the request/operation</text>
          <text class="dd-txt-ink" x="480" y="88" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">FAIL?</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Is it unexpected?, Normal business event?">
          <rect class="dd-mask" x="280" y="184" width="160" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="280" y="184" width="160" height="64" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="288" y="190" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="308" y="199" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="360" y="227" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Is it unexpected?</text>
          <rect class="dd-mask" x="480" y="184" width="196" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="480" y="184" width="196" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="488" y="190" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="508" y="199" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="578" y="227" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Normal business event?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: ERROR, WARN, INFO">
          <rect class="dd-mask" x="120" y="364" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="120" y="364" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="188" y="396" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">ERROR</text>
          <rect class="dd-mask" x="296" y="364" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="296" y="364" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="364" y="396" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">WARN</text>
          <rect class="dd-mask" x="472" y="364" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="472" y="364" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="540" y="396" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">INFO</text>
          <rect class="dd-mask" x="648" y="360" width="188" height="64" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="648" y="360" width="188" height="64" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="656" y="366" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="676" y="375" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="742" y="403" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Useful for debugging?</text>
        </g>
        <g data-motion-item data-step="4" aria-label="Stage 4: DEBUG, Do not log it">
          <rect class="dd-mask" x="324" y="504" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="324" y="504" width="136" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="392" y="536" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">DEBUG</text>
          <rect class="dd-mask" x="500" y="504" width="136" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-store" x="500" y="504" width="136" height="56" rx="20" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
          <text class="dd-txt-ink" x="568" y="536" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Do not log it</text>
        </g>
        <line class="dd-rule" x1="40" y1="592" x2="920" y2="592" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="608" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="620" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="628" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="620" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="628" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="620" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="628" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
        <rect class="dd-box-store" x="385" y="620" width="14" height="10" rx="2" fill="rgba(45,49,66,0.05)" stroke="#4f5d75" stroke-width="1"/>
        <text class="dd-txt-muted" x="405" y="628" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Store / state</text>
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

### The Four Golden Signals

| Signal     | What to Track                  | Alert Threshold Example |
| ---------- | ------------------------------ | ----------------------- |
| Latency    | P50, P95, P99 response time    | P95 > 2s for 10 min     |
| Traffic    | Requests per second            | > 2x normal for 5 min   |
| Errors     | 5xx rate, exception rate       | > 5% for 5 min          |
| Saturation | CPU, memory, disk, connections | > 90% for 15 min        |

### Debugging Checklist

```
1. [ ] Reproduce: Can I reproduce it? (locally, staging, specific request)
2. [ ] Quantify: What percentage of requests are affected?
3. [ ] Identify patterns: Time-based? User-based? Input-based?
4. [ ] Read traces: Where does the request spend time?
5. [ ] Read logs: What is the error message and stack trace?
6. [ ] Check recent changes: Was there a recent deploy?
7. [ ] Check dependencies: Are downstream services healthy?
8. [ ] Form hypothesis and verify
9. [ ] Fix, deploy, monitor
10. [ ] Write postmortem if warranted
```

### Common Monitoring Stack Combinations

| Stack                   | Components                                                                     |
| ----------------------- | ------------------------------------------------------------------------------ |
| **Grafana Stack** (OSS) | Prometheus (metrics) + Loki (logs) + Tempo (traces) + Grafana (dashboards)     |
| **ELK Stack** (OSS)     | Elasticsearch (search) + Logstash (ingest) + Kibana (dashboards) + Elastic APM |
| **AWS Native**          | CloudWatch (metrics/logs) + X-Ray (traces) + SNS (alerts)                      |
| **Datadog** (SaaS)      | Unified platform: metrics, logs, traces, RUM, synthetics                       |

### Essential Prometheus Queries (PromQL)

```promql
# Request rate
rate(http_requests_total[5m])

# Error rate percentage
sum(rate(http_requests_total{status_code=~"5.."}[5m])) / sum(rate(http_requests_total[5m])) * 100

# P95 latency per path (aggregate buckets across instances with `sum by (le, path)`)
histogram_quantile(0.95, sum by (le, path) (rate(http_request_duration_seconds_bucket[5m])))

# Top 5 slowest endpoints
topk(5, histogram_quantile(0.95, sum by (le, path) (rate(http_request_duration_seconds_bucket[5m]))))

# Memory growth slope in bytes/sec (`deriv()` for Gauges — never `rate()`, which treats GC drops as counter resets)
deriv(process_resident_memory_bytes[1h])
```

### Core Web Vitals Thresholds

| Metric                          | Good    | Needs Improvement | Poor    |
| ------------------------------- | ------- | ----------------- | ------- |
| LCP (Largest Contentful Paint)  | < 2.5s  | 2.5s - 4.0s       | > 4.0s  |
| INP (Interaction to Next Paint) | < 200ms | 200ms - 500ms     | > 500ms |
| CLS (Cumulative Layout Shift)   | < 0.1   | 0.1 - 0.25        | > 0.25  |

### Key Takeaways

1. **Instrument before you need it.** Adding observability after an outage is too late.
2. **Structured logging is non-negotiable.** JSON logs with correlation IDs save hours of debugging.
3. **Alert on symptoms, not causes.** Users experience symptoms.
4. **Distributed tracing is essential** once you have more than one service.
5. **Frontend performance matters.** Core Web Vitals affect user experience and SEO.
6. **Health checks are infrastructure.** They enable zero-downtime deployments and auto-healing.
7. **Postmortems prevent repeat incidents.** Track root causes and follow up on action items.
