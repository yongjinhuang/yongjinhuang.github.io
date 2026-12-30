# Microservices vs Monolith

## Overview

Every full-stack engineer will face the question: "Should this be a monolith or microservices?" The answer is never absolute -- it depends on team size, product maturity, deployment requirements, and organizational structure. Interviewers ask about this topic because it reveals whether you can think beyond code and reason about system architecture, team dynamics, and operational complexity. Getting the architecture wrong is expensive: premature microservices add crippling complexity, and an overgrown monolith becomes unmaintainable.

This guide covers when to use each approach, service boundaries and bounded contexts, communication patterns, API gateways, service discovery, distributed transactions, data consistency, the database question, migration strategies, and the modular monolith as a middle ground.

---

## Core Concepts

### 1. The Monolith

A monolith is a single deployable unit containing all application logic. All code runs in one process, shares one database, and is deployed together.

**Advantages:**

- **Simple development:** One codebase, one IDE, one build
- **Simple deployment:** Deploy one artifact
- **Simple testing:** End-to-end tests run against one service
- **No network overhead:** Function calls, not HTTP calls
- **Strong consistency:** One database, ACID transactions
- **Easier debugging:** One process, one log stream, no distributed tracing needed

**Disadvantages:**

- **Scaling is all-or-nothing:** Cannot scale the checkout service independently of the search service
- **Deployment coupling:** A change to one module requires redeploying everything
- **Technology lock-in:** The entire application uses one language, one framework, one database
- **Team coupling:** Multiple teams working on the same codebase leads to merge conflicts and coordination overhead
- **Failure blast radius:** A memory leak in one module crashes the entire application

### 2. Microservices

Microservices decompose the application into independently deployable services, each owning a specific business capability and its own data.

**Advantages:**

- **Independent deployment:** Deploy the payments service without touching the user service
- **Independent scaling:** Scale the search service to 20 instances while keeping the admin service at 2
- **Technology flexibility:** Each service can use the best language/framework for its task
- **Team autonomy:** Each team owns their services end-to-end
- **Fault isolation:** A crashed service does not take down the entire system (if resilience patterns are in place)

**Disadvantages:**

- **Operational complexity:** Dozens of services to deploy, monitor, and debug
- **Distributed system problems:** Network failures, partial failures, eventual consistency
- **Data consistency:** No cross-service ACID transactions
- **Debugging difficulty:** A bug might span 5 services; requires distributed tracing
- **Infrastructure overhead:** Service discovery, API gateway, container orchestration, CI/CD per service
- **Latency:** Network calls are orders of magnitude slower than function calls

### 3. Service Boundaries and Bounded Contexts

The hardest part of microservices is deciding where to draw the boundaries. Domain-Driven Design (DDD) provides the concept of **bounded contexts** -- areas of the domain where a particular model applies.

**Guidelines for good service boundaries:**

- **Business capability alignment:** Each service maps to a business function (orders, payments, inventory, shipping)
- **Data ownership:** Each service owns its data and is the single source of truth for it
- **Loose coupling:** Services should be able to change independently. If changing service A always requires changing service B, the boundary is wrong.
- **High cohesion:** Related functionality belongs together. If two operations always need each other, they should be in the same service.
- **Team ownership:** One team should own each service. Conway's Law applies: system architecture mirrors organizational structure.

**Bad boundaries:**

- Splitting by technical layer (a "database service," a "validation service") -- these create tight coupling
- Too small ("nano-services") -- the overhead outweighs the benefits
- Splitting too early -- you do not understand the domain well enough yet

### 4. Communication Patterns

Services need to talk to each other. There are two fundamental approaches.

**Synchronous (Request/Response):**

| Protocol      | When to Use                                       | Trade-offs                                                            |
| ------------- | ------------------------------------------------- | --------------------------------------------------------------------- |
| **REST/HTTP** | Standard CRUD operations, broad compatibility     | Simple, well-understood; couples caller to callee                     |
| **gRPC**      | Internal service-to-service, performance-critical | Strongly typed (protobuf), efficient binary protocol; harder to debug |
| **GraphQL**   | API gateway to frontend, flexible queries         | Client gets exactly the data it needs; complex server implementation  |

**Asynchronous (Event-Driven):**

| Pattern                           | When to Use                              | Trade-offs                                                 |
| --------------------------------- | ---------------------------------------- | ---------------------------------------------------------- |
| **Message Queue** (RabbitMQ, SQS) | Task dispatch, work distribution         | Decoupled, reliable delivery; more complex to reason about |
| **Event Streaming** (Kafka)       | Event sourcing, real-time data pipelines | High throughput, replay capability; operational complexity |
| **Pub/Sub** (SNS, Redis Pub/Sub)  | Notifications, broadcasting              | Simple fan-out; no persistence (except Kafka)              |

**When to use synchronous:**

- The caller needs the result immediately to proceed
- Simple request/response patterns
- Low latency requirement

**When to use asynchronous:**

- The caller does not need an immediate result
- Multiple services need to react to the same event
- You need to buffer work during traffic spikes
- You want temporal decoupling (services do not need to be online simultaneously)

### 5. API Gateway

An API gateway sits between clients and backend services, providing a single entry point.

**Responsibilities:**

- **Routing:** Direct requests to the correct service
- **Authentication:** Verify tokens before forwarding requests
- **Rate limiting:** Protect backend services from abuse
- **Load balancing:** Distribute traffic across service instances
- **Protocol translation:** REST to gRPC, WebSocket management
- **Response aggregation:** Combine responses from multiple services into one

**Popular options:** Kong, AWS API Gateway, Nginx, Envoy, Traefik

**BFF (Backend for Frontend):** A pattern where each frontend (web, mobile, TV) gets its own gateway that aggregates and transforms data specifically for that client. This prevents the mobile app from over-fetching data designed for the web UI.

### 6. Service Discovery

In a dynamic environment (containers, auto-scaling), services need to find each other without hardcoded addresses.

**Two approaches:**

- **Client-side discovery:** The client queries a service registry (Consul, Eureka) to get the address of an available instance, then connects directly.
- **Server-side discovery:** The client sends requests to a load balancer (AWS ALB, Kubernetes Service), which queries the registry and forwards the request.

In Kubernetes, service discovery is built in. Each service gets a DNS name (`order-service.default.svc.cluster.local`) that resolves to healthy pod IPs.

### 7. Distributed Transactions

In a monolith, you can wrap multiple operations in a single database transaction. In microservices, each service has its own database, so you cannot use a single transaction.

**The Saga Pattern:**

A saga is a sequence of local transactions. Each service performs its transaction and publishes an event. If a step fails, compensating transactions are executed to undo previous steps.

**Two saga coordination styles:**

| Style             | How It Works                                                  | When to Use                                     |
| ----------------- | ------------------------------------------------------------- | ----------------------------------------------- |
| **Choreography**  | Each service listens for events and decides what to do next   | Simple flows, few services                      |
| **Orchestration** | A central orchestrator tells each service what to do and when | Complex flows, many steps, easier to understand |

**Example: Order Placement Saga (Orchestration)**

```
1. OrderService: Create order (PENDING)
2. PaymentService: Reserve payment → success
3. InventoryService: Reserve items → success
4. ShippingService: Create shipment → success
5. OrderService: Update order (CONFIRMED)

If step 3 fails (item out of stock):
3a. PaymentService: Release payment (compensating transaction)
3b. OrderService: Update order (CANCELLED)
```

**Two-Phase Commit (2PC):**

A distributed transaction protocol where a coordinator asks all participants to prepare, then asks them all to commit. Provides strong consistency but has serious drawbacks:

- Blocking: participants hold locks until the coordinator decides
- Single point of failure: if the coordinator crashes, participants are stuck
- Performance: network round trips add latency

2PC is rarely used across microservices. It is more common within a single database cluster (for example, across shards).

### 8. Data Consistency

**Strong consistency** (as in a monolith) means all readers see the latest write immediately. **Eventual consistency** (common in microservices) means readers will eventually see the latest write, but there is a lag.

**Strategies for handling eventual consistency:**

- **Communicate through events:** When the Order service creates an order, it publishes an event. The Inventory service consumes it and updates its data.
- **Idempotent operations:** Design all consumers to handle duplicate events safely. Use idempotency keys.
- **Read-your-own-writes:** After a write, read from the same service (not a replica or cache) to ensure the user sees their own change immediately.
- **Compensating transactions:** If you discover an inconsistency later, fix it with a compensating action.

### 9. Database Per Service vs Shared Database

| Approach                 | Pros                                                              | Cons                                                                   |
| ------------------------ | ----------------------------------------------------------------- | ---------------------------------------------------------------------- |
| **Database per service** | Full autonomy, independent scaling, technology choice per service | No cross-service joins, eventual consistency, data duplication         |
| **Shared database**      | Simple queries, strong consistency, no data duplication           | Tight coupling, schema changes affect all services, scaling bottleneck |

**Recommendation:** For true microservices, use database-per-service. A shared database defeats the purpose of independent deployment -- schema changes become coordination nightmares.

**Data duplication is acceptable** in microservices. The Shipping service can maintain its own copy of the customer's address. It receives updates via events from the Customer service.

### 10. The Modular Monolith

A modular monolith is a single deployable unit with strict internal boundaries between modules. Each module:

- Has its own directory/namespace
- Owns its own database tables (no cross-module table access)
- Communicates with other modules through defined interfaces (not direct database queries)
- Can be extracted into a separate service later if needed

**Why it matters:**

The modular monolith gives you most of the organizational benefits of microservices (clear boundaries, team ownership, independent development) without the operational complexity (distributed systems, network failures, eventual consistency).

It is the recommended starting point for most new projects. Extract services only when you have a clear, proven need (different scaling requirements, different deployment cadence, different technology needs).

### 11. Migration: Monolith to Microservices

**The Strangler Fig Pattern:**

Named after a vine that gradually envelops a tree, this pattern lets you incrementally extract services from a monolith:

1. Identify a bounded context to extract (start with the least coupled one)
2. Build the new service alongside the monolith
3. Route traffic for that capability to the new service (via API gateway or proxy)
4. Migrate data from the monolith's database to the new service's database
5. Remove the old code from the monolith
6. Repeat for the next bounded context

**Anti-corruption layer:** When the new service and the monolith need to communicate, use a translation layer that maps between the old and new data models. This prevents the new service from being contaminated by the monolith's legacy design.

---

## Practical Scenarios

### Scenario 1: Startup Building an MVP

**Context:** 3 engineers, no product-market fit yet, rapid iteration needed.

**Recommendation:** Monolith (specifically, a modular monolith).

**Reasoning:**

- Team is too small for the operational overhead of microservices
- Requirements are changing rapidly; you do not know the domain boundaries yet
- Deployment simplicity lets you iterate faster
- You can extract services later once you understand the domain

### Scenario 2: E-Commerce Platform at Scale

**Context:** 50 engineers, 10 million daily users, different features scale differently.

**Recommendation:** Microservices, extracted from the original monolith.

**Reasoning:**

- Search needs to scale independently (heavy read load)
- Checkout and payments need independent deployment (high reliability requirements, PCI compliance)
- Recommendations benefit from a different technology stack (ML models, Python)
- Multiple teams need autonomous deployment cycles
- Different services have different availability requirements

**Service decomposition:**

```
Product Catalog Service  -- owns products, categories, search index
User Service             -- owns accounts, profiles, preferences
Cart Service             -- owns shopping carts (likely Redis-backed)
Order Service            -- owns order lifecycle, saga orchestrator
Payment Service          -- owns payment processing (PCI scope isolated)
Inventory Service        -- owns stock levels, reservations
Shipping Service         -- owns shipment tracking, carrier integration
Notification Service     -- owns email, SMS, push notifications
Recommendation Service   -- owns ML models, personalization
```

### Scenario 3: Real-Time Feature in a Monolith

**Context:** Existing monolith needs a real-time chat feature. The rest of the application is request/response.

**Recommendation:** Extract chat as a separate service.

**Reasoning:**

- Chat requires persistent WebSocket connections (different runtime characteristics)
- Chat needs to scale independently based on concurrent users
- Chat technology stack differs (WebSocket server, Redis Pub/Sub for presence)
- The rest of the monolith can remain as-is

This is a good example of extracting a single service for a clear technical reason, not a dogmatic decision to "go microservices."

### Scenario 4: Deciding Between Sync and Async Communication

**Context:** When an order is placed, the inventory needs to be reserved and a confirmation email needs to be sent.

**Analysis:**

```
Inventory reservation → Synchronous
  - The order cannot be confirmed without reserved inventory
  - The user needs to know immediately if items are available
  - Failure means the order should not proceed

Confirmation email → Asynchronous
  - The user does not need to wait for the email to be sent
  - Email delivery can be retried if it fails
  - A 2-second email delay is acceptable
  - Email service downtime should not block order placement
```

---

## Interview Questions

### Question 1: When would you choose microservices over a monolith?

**Answer:**

I would choose microservices when the organization and system have outgrown a monolith in specific, measurable ways:

1. **Team scale:** When multiple teams (4+) need to deploy independently. If teams are stepping on each other with merge conflicts and deployment coordination, service boundaries help.

2. **Differential scaling:** When parts of the system have dramatically different resource needs. If search handles 100x the traffic of admin, scaling them independently saves infrastructure cost.

3. **Technology diversity:** When a specific capability genuinely benefits from a different technology stack. ML recommendations in Python while the rest is in Node.js.

4. **Deployment independence:** When a bug in one feature should not prevent deploying another. If the payments team needs a hotfix, they should not have to wait for the product team's unfinished feature.

5. **Fault isolation:** When the blast radius of a failure must be contained. A bug in recommendations should not crash the checkout flow.

I would NOT choose microservices for a startup, a small team, or an application where the domain boundaries are not well understood yet. The operational overhead is significant and not justified until the problems above are real, not hypothetical.

### Question 2: Explain the Saga pattern. When would you use it?

**Answer:**

A saga is a pattern for managing distributed transactions across multiple services. Instead of one ACID transaction spanning multiple databases (which is not possible across services), a saga breaks the transaction into a sequence of local transactions, each within a single service.

Each step either succeeds and triggers the next step, or fails and triggers compensating transactions to undo previous steps.

**Two styles:**

- **Choreography:** Each service publishes events and reacts to events from other services. No central coordinator. Works well for simple flows (2-3 services) but becomes hard to trace and debug as complexity grows.

- **Orchestration:** A central saga orchestrator (often a state machine) directs each service. It knows the sequence, handles failures, and triggers compensations. Easier to understand and debug but introduces a single point of coordination.

**When to use it:** Whenever a business operation spans multiple services that each own their own data. Common examples: order placement (order + payment + inventory + shipping), account creation with external integrations, booking workflows.

**Key requirement:** Every step must have a compensating action. If "charge credit card" is a step, "refund credit card" is the compensation. If the compensation is impossible or expensive, consider whether the boundary is drawn correctly.

### Question 3: What is the modular monolith and why is it gaining popularity?

**Answer:**

A modular monolith is a single deployable application organized into well-defined modules with strict boundaries. Each module owns its data, exposes a public API to other modules, and does not access other modules' internals (no direct database queries across module boundaries).

It is gaining popularity because teams realized that microservices solve organizational problems (team independence) but introduce enormous technical problems (distributed systems). A modular monolith provides the organizational benefits -- clear ownership, defined interfaces, independent development -- without the distributed systems tax.

**Key principles:**

1. Each module has its own directory structure and namespace
2. Modules communicate through defined interfaces (function calls, not HTTP)
3. Each module manages its own database tables (enforced by convention or tooling)
4. No module reaches into another module's database or internal classes
5. Modules can be extracted into services later by replacing function calls with HTTP/gRPC calls

The modular monolith is the recommended starting architecture for most new projects. You can always extract services later when you have evidence that you need them. Going the other direction -- merging microservices back into a monolith -- is much harder.

### Question 4: How do you handle data consistency across microservices?

**Answer:**

You accept eventual consistency and design around it. Cross-service ACID transactions are not practical.

**Strategies:**

1. **Event-driven updates:** When service A changes data, it publishes an event. Service B consumes the event and updates its own data. There is a lag (milliseconds to seconds), but eventually all services converge.

2. **Idempotent consumers:** Events may be delivered more than once (at-least-once delivery). Every consumer must handle duplicates safely, typically by using an idempotency key and checking if the event was already processed.

3. **Outbox pattern:** To avoid the dual-write problem (writing to the database and publishing an event as two separate operations that could partially fail), write the event to an "outbox" table in the same database transaction as the data change. A separate process polls the outbox and publishes events to the message broker.

4. **Sagas for multi-step operations:** When a business operation spans services, use the saga pattern with compensating transactions.

5. **Read your own writes:** After a user performs a write, read the response from the source service (not from a cache or replica) so the user sees their own change immediately, even if other services have not caught up yet.

6. **Eventual consistency in the UI:** Design the frontend to handle temporary inconsistencies gracefully. Show optimistic updates with loading indicators.

### Question 5: What is the Strangler Fig pattern and how would you use it to break apart a monolith?

**Answer:**

The Strangler Fig pattern is an incremental approach to migrating from a monolith to microservices. Named after the strangler fig vine that grows around a host tree and eventually replaces it.

**Steps:**

1. **Identify a candidate:** Choose a bounded context that is well-defined and relatively decoupled from the rest of the monolith. Good first candidates: notifications, search, reporting.

2. **Build the new service:** Implement the functionality in a new, independent service with its own database and deployment pipeline.

3. **Route traffic:** Place an API gateway or reverse proxy in front of the monolith. Route requests for the extracted capability to the new service. All other traffic continues to the monolith.

4. **Migrate data:** Move the relevant data from the monolith's database to the new service's database. Use an anti-corruption layer to translate between old and new data models during the transition.

5. **Remove dead code:** Once the new service is handling all traffic and the data is migrated, remove the old code from the monolith.

6. **Repeat:** Choose the next bounded context and repeat.

**Key principles:**

- Never rewrite from scratch ("big bang" rewrites almost always fail)
- Run old and new in parallel during migration
- Use feature flags to gradually shift traffic
- Each extraction should deliver incremental value, not just architectural purity

### Question 6: How would you design inter-service communication for an order processing system?

**Answer:**

For an order processing system, I would use a mix of synchronous and asynchronous communication based on the requirement of each interaction:

**Synchronous (API calls):**

- Cart Service to Product Catalog: Get current prices (needs latest data)
- Order Service to Payment Service: Process payment (order flow cannot proceed without result)
- Order Service to Inventory Service: Reserve items (must confirm availability before accepting the order)

**Asynchronous (events/messages):**

- Order confirmed event: Published by Order Service, consumed by:
  - Notification Service (send confirmation email)
  - Analytics Service (track conversion)
  - Shipping Service (prepare shipment)
- Payment completed event: Published by Payment Service
- Shipment dispatched event: Published by Shipping Service, consumed by:
  - Notification Service (send tracking info)
  - Order Service (update order status)

**Why this split:**

The synchronous calls are on the critical path -- the user is waiting and needs an immediate answer. The asynchronous events are fire-and-forget from the producer's perspective. If the notification service is down, the order should still succeed; the email will be sent when the service recovers.

I would use an orchestrated saga for the order placement flow (the critical path) and choreography-based events for the non-critical downstream updates.

### Question 7: What are the operational challenges of microservices and how do you address them?

**Answer:**

**Challenges and solutions:**

1. **Observability:** With 20+ services, you cannot SSH into a box and read logs. Solution: centralized logging (ELK/Loki), distributed tracing (Jaeger/Tempo), metrics (Prometheus/Grafana), and correlation IDs propagated across all services.

2. **Deployment complexity:** Each service needs its own CI/CD pipeline, container image, and deployment configuration. Solution: standardized templates (Helm charts, Terraform modules), platform team that provides golden paths.

3. **Network reliability:** Network calls fail. Solution: retries with exponential backoff, circuit breakers, timeouts, bulkheads, graceful degradation.

4. **Configuration management:** Each service has its own configuration. Solution: centralized config (Consul, AWS Parameter Store), environment-specific overrides.

5. **Testing:** End-to-end tests are slow and flaky across services. Solution: contract testing (Pact), consumer-driven contracts, service virtualization for integration tests.

6. **Local development:** Running 20 services on a laptop is impractical. Solution: run only the service under development locally, use stubs or a shared dev environment for dependencies. Docker Compose for small subsets.

7. **Security:** Each service is a potential attack surface. Solution: mTLS between services (service mesh), authentication/authorization at the gateway, least-privilege IAM roles.

---

## Code Examples

### Example 1: Saga Orchestrator

```typescript
// sagas/order-saga.ts
interface SagaStep {
  name: string;
  execute: (context: SagaContext) => Promise<void>;
  compensate: (context: SagaContext) => Promise<void>;
}

interface SagaContext {
  orderId: string;
  userId: string;
  items: OrderItem[];
  paymentId?: string;
  reservationId?: string;
  shipmentId?: string;
}

class SagaOrchestrator {
  private steps: SagaStep[] = [];
  private completedSteps: SagaStep[] = [];

  addStep(step: SagaStep): SagaOrchestrator {
    return Object.assign(Object.create(Object.getPrototypeOf(this)), {
      ...this,
      steps: [...this.steps, step],
      completedSteps: [...this.completedSteps],
    });
  }

  async execute(context: SagaContext): Promise<SagaContext> {
    const completed: SagaStep[] = [];

    for (const step of this.steps) {
      try {
        await step.execute(context);
        completed.push(step);
      } catch (error) {
        // Compensate in reverse order
        for (const completedStep of [...completed].reverse()) {
          try {
            await completedStep.compensate(context);
          } catch (compensateError) {
            // Log compensation failure for manual intervention
            console.error(
              `Compensation failed for ${completedStep.name}:`,
              compensateError
            );
          }
        }
        throw new SagaError(
          `Saga failed at step: ${step.name}`,
          error,
          completed.map((s) => s.name)
        );
      }
    }

    return context;
  }
}

// Define the order placement saga
const orderSaga = new SagaOrchestrator()
  .addStep({
    name: 'reservePayment',
    execute: async (ctx) => {
      const result = await paymentService.reserve(ctx.userId, ctx.items);
      ctx.paymentId = result.paymentId;
    },
    compensate: async (ctx) => {
      if (ctx.paymentId) {
        await paymentService.releaseReservation(ctx.paymentId);
      }
    },
  })
  .addStep({
    name: 'reserveInventory',
    execute: async (ctx) => {
      const result = await inventoryService.reserve(ctx.items);
      ctx.reservationId = result.reservationId;
    },
    compensate: async (ctx) => {
      if (ctx.reservationId) {
        await inventoryService.releaseReservation(ctx.reservationId);
      }
    },
  })
  .addStep({
    name: 'createShipment',
    execute: async (ctx) => {
      const result = await shippingService.createShipment(
        ctx.orderId,
        ctx.items
      );
      ctx.shipmentId = result.shipmentId;
    },
    compensate: async (ctx) => {
      if (ctx.shipmentId) {
        await shippingService.cancelShipment(ctx.shipmentId);
      }
    },
  })
  .addStep({
    name: 'confirmPayment',
    execute: async (ctx) => {
      await paymentService.capture(ctx.paymentId);
    },
    compensate: async (ctx) => {
      await paymentService.refund(ctx.paymentId);
    },
  });

// Usage
async function placeOrder(userId: string, items: OrderItem[]) {
  const orderId = generateOrderId();
  const context: SagaContext = { orderId, userId, items };

  try {
    await orderSaga.execute(context);
    await orderRepository.updateStatus(orderId, 'CONFIRMED');
    return { orderId, status: 'CONFIRMED' };
  } catch (error) {
    await orderRepository.updateStatus(orderId, 'FAILED');
    throw error;
  }
}
```

### Example 2: Outbox Pattern

```typescript
// outbox/outbox-publisher.ts
// Ensures atomicity between database writes and event publishing

interface OutboxMessage {
  id: string;
  aggregateType: string;
  aggregateId: string;
  eventType: string;
  payload: Record<string, unknown>;
  createdAt: Date;
  publishedAt: Date | null;
}

// Step 1: Write data and outbox message in the same transaction
async function createOrderWithEvent(order: CreateOrderInput): Promise<Order> {
  return db.transaction(async (tx) => {
    // Write the order
    const newOrder = await tx.orders.create({
      userId: order.userId,
      items: order.items,
      status: 'PENDING',
      totalAmount: order.totalAmount,
    });

    // Write the event to the outbox table (same transaction)
    await tx.outbox.create({
      id: randomUUID(),
      aggregateType: 'Order',
      aggregateId: newOrder.id,
      eventType: 'OrderCreated',
      payload: {
        orderId: newOrder.id,
        userId: order.userId,
        items: order.items,
        totalAmount: order.totalAmount,
      },
      createdAt: new Date(),
      publishedAt: null,
    });

    return newOrder;
  });
}

// Step 2: Separate process polls outbox and publishes to message broker
async function processOutbox() {
  const unpublished = await db.outbox.findMany({
    where: { publishedAt: null },
    orderBy: { createdAt: 'asc' },
    take: 100,
  });

  for (const message of unpublished) {
    try {
      await messageBroker.publish(message.eventType, {
        id: message.id,
        aggregateType: message.aggregateType,
        aggregateId: message.aggregateId,
        payload: message.payload,
        timestamp: message.createdAt.toISOString(),
      });

      await db.outbox.update({
        where: { id: message.id },
        data: { publishedAt: new Date() },
      });
    } catch (error) {
      console.error(`Failed to publish outbox message ${message.id}:`, error);
      // Will be retried on next poll
    }
  }
}
```

### Example 3: Circuit Breaker

```typescript
// resilience/circuit-breaker.ts
type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

interface CircuitBreakerOptions {
  failureThreshold: number; // Failures before opening
  recoveryTimeout: number; // Milliseconds before trying again
  successThreshold: number; // Successes in half-open before closing
}

class CircuitBreaker {
  private state: CircuitState = 'CLOSED';
  private failureCount = 0;
  private successCount = 0;
  private lastFailureTime = 0;
  private readonly options: CircuitBreakerOptions;

  constructor(options: CircuitBreakerOptions) {
    this.options = options;
  }

  async execute<T>(fn: () => Promise<T>): Promise<T> {
    if (this.state === 'OPEN') {
      if (Date.now() - this.lastFailureTime >= this.options.recoveryTimeout) {
        this.state = 'HALF_OPEN';
        this.successCount = 0;
      } else {
        throw new CircuitOpenError('Circuit breaker is open');
      }
    }

    try {
      const result = await fn();
      this.onSuccess();
      return result;
    } catch (error) {
      this.onFailure();
      throw error;
    }
  }

  private onSuccess() {
    if (this.state === 'HALF_OPEN') {
      this.successCount += 1;
      if (this.successCount >= this.options.successThreshold) {
        this.state = 'CLOSED';
        this.failureCount = 0;
      }
    } else {
      this.failureCount = 0;
    }
  }

  private onFailure() {
    this.failureCount += 1;
    this.lastFailureTime = Date.now();
    if (this.failureCount >= this.options.failureThreshold) {
      this.state = 'OPEN';
    }
  }

  getState(): CircuitState {
    return this.state;
  }
}

// Usage
const paymentCircuitBreaker = new CircuitBreaker({
  failureThreshold: 5,
  recoveryTimeout: 30000, // 30 seconds
  successThreshold: 3,
});

async function processPayment(paymentData: PaymentInput) {
  try {
    return await paymentCircuitBreaker.execute(() =>
      paymentGateway.charge(paymentData)
    );
  } catch (error) {
    if (error instanceof CircuitOpenError) {
      // Fallback: queue for later processing
      await paymentQueue.add(paymentData);
      return { status: 'QUEUED', message: 'Payment will be processed shortly' };
    }
    throw error;
  }
}
```

### Example 4: API Gateway Routing (Express-based BFF)

```typescript
// gateway/routes.ts
import { Router } from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';

const router = Router();

// Route to backend services
const serviceRoutes = {
  '/api/users': process.env.USER_SERVICE_URL,
  '/api/products': process.env.PRODUCT_SERVICE_URL,
  '/api/orders': process.env.ORDER_SERVICE_URL,
  '/api/payments': process.env.PAYMENT_SERVICE_URL,
};

for (const [path, target] of Object.entries(serviceRoutes)) {
  router.use(
    path,
    createProxyMiddleware({
      target,
      changeOrigin: true,
      pathRewrite: { [`^${path}`]: '' },
      onError: (err, req, res) => {
        console.error(`Proxy error for ${path}:`, err.message);
        res.status(502).json({ error: 'Service temporarily unavailable' });
      },
    })
  );
}

// Aggregated endpoint: combine data from multiple services
router.get('/api/dashboard', async (req, res) => {
  try {
    const [user, recentOrders, recommendations] = await Promise.allSettled([
      fetch(`${process.env.USER_SERVICE_URL}/profile`, {
        headers: { Authorization: req.headers.authorization },
      }).then((r) => r.json()),

      fetch(`${process.env.ORDER_SERVICE_URL}/recent?limit=5`, {
        headers: { Authorization: req.headers.authorization },
      }).then((r) => r.json()),

      fetch(`${process.env.RECOMMENDATION_SERVICE_URL}/for-user`, {
        headers: { Authorization: req.headers.authorization },
      }).then((r) => r.json()),
    ]);

    res.json({
      user: user.status === 'fulfilled' ? user.value : null,
      recentOrders:
        recentOrders.status === 'fulfilled' ? recentOrders.value : [],
      recommendations:
        recommendations.status === 'fulfilled' ? recommendations.value : [],
    });
  } catch (error) {
    res.status(500).json({ error: 'Failed to load dashboard' });
  }
});

export default router;
```

### Example 5: Modular Monolith Structure

```
src/
├── modules/
│   ├── orders/
│   │   ├── index.ts              # Public API (exported functions)
│   │   ├── order.model.ts        # Database model
│   │   ├── order.service.ts      # Business logic
│   │   ├── order.repository.ts   # Data access
│   │   ├── order.routes.ts       # HTTP routes
│   │   └── order.events.ts       # Events this module publishes/consumes
│   ├── payments/
│   │   ├── index.ts
│   │   ├── payment.model.ts
│   │   ├── payment.service.ts
│   │   ├── payment.repository.ts
│   │   ├── payment.routes.ts
│   │   └── payment.events.ts
│   ├── inventory/
│   │   ├── index.ts
│   │   └── ...
│   └── users/
│       ├── index.ts
│       └── ...
├── shared/
│   ├── event-bus.ts              # In-process event bus
│   ├── database.ts               # Database connection
│   └── middleware.ts             # Shared middleware
└── app.ts                        # Compose modules
```

```typescript
// modules/orders/index.ts -- Public API
// Other modules can ONLY use functions exported from here
export { createOrder, getOrderById, getOrdersByUser } from './order.service';
export type { Order, CreateOrderInput } from './order.model';
export { OrderEvents } from './order.events';

// modules/orders/order.service.ts
// Uses the payment module's public API, not its internals
import { processPayment } from '../payments';
import { reserveItems } from '../inventory';

export async function createOrder(input: CreateOrderInput): Promise<Order> {
  const reservation = await reserveItems(input.items);
  const payment = await processPayment(input.userId, input.totalAmount);

  const order = await orderRepository.create({
    ...input,
    reservationId: reservation.id,
    paymentId: payment.id,
    status: 'CONFIRMED',
  });

  eventBus.publish(OrderEvents.CREATED, { orderId: order.id });
  return order;
}
```

---

## Quick Reference

### Decision Framework: Monolith vs Microservices

```
Start with a monolith (modular) UNLESS you have:
  ✓ Multiple teams (4+) needing independent deployment
  ✓ Parts of the system with different scaling needs
  ✓ Clear, well-understood domain boundaries
  ✓ Team with distributed systems experience
  ✓ Investment in infrastructure (CI/CD, observability, orchestration)

If you don't have ALL of the above → stay with the monolith.
```

### Communication Pattern Decision Tree

```html preview title="Communication Pattern Decision Tree"
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Communication Pattern Decision Tree</title>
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
      max-width: 1108px;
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
    svg { display: block; width: 100%; min-width: 1108px; }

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
    <h1>Communication Pattern Decision Tree</h1>
    <div class="diagram-container">
      <svg viewBox="0 0 1108 520" xmlns="http://www.w3.org/2000/svg" role="img" aria-labelledby="10-microservices-vs-monolith-0-0-title 10-microservices-vs-monolith-0-0-desc">
        <title id="10-microservices-vs-monolith-0-0-title">Communication Pattern Decision Tree</title>
        <desc id="10-microservices-vs-monolith-0-0-desc">Architecture diagram for Communication Pattern Decision Tree illustrating relationships across Does the caller need an immediate response?, Internal service-to-service?, gRPC (Performance, strict protobuf types), REST (S</desc>
        <defs>
          <pattern id="10-microservices-vs-monolith-0-0-dots" width="22" height="22" patternUnits="userSpaceOnUse">
            <circle class="dd-dot" cx="1" cy="1" r="0.9" fill="rgba(45,49,66,0.10)"/>
          </pattern>
          <marker id="10-microservices-vs-monolith-0-0-arrow" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-muted" points="0 0, 8 3, 0 6" fill="#4f5d75"/>
          </marker>
          <marker id="10-microservices-vs-monolith-0-0-arrow-accent" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-accent" points="0 0, 8 3, 0 6" fill="#bf4520"/>
          </marker>
          <marker id="10-microservices-vs-monolith-0-0-arrow-link" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polygon class="dd-marker-link" points="0 0, 8 3, 0 6" fill="#2e5aa8"/>
          </marker>
          <marker id="10-microservices-vs-monolith-0-0-arrow-open" markerWidth="8" markerHeight="6" refX="7" refY="3" orient="auto">
            <polyline class="dd-marker-open" points="0 0, 8 3, 0 6" fill="none" stroke="#4f5d75" stroke-width="1.2"/>
          </marker>
        </defs>
        <rect class="dd-bg" width="100%" height="100%" fill="#f5f5f5"/>
        <rect width="100%" height="100%" fill="url(#10-microservices-vs-monolith-0-0-dots)" opacity="0.55"/>
        <path class="dd-line-accent" d="M 522,104 V 116 Q 522,124 514,124 H 432 Q 424,124 424,132 V 184" fill="none" stroke="#bf4520" stroke-width="1.4" marker-end="url(#10-microservices-vs-monolith-0-0-arrow-accent)"/>
        <path class="dd-line-muted" d="M 397,252 V 264 Q 397,272 389,272 H 172 Q 164,272 164,280 V 364" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#10-microservices-vs-monolith-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 451,252 V 280 Q 451,288 443,288 H 424 Q 416,288 416,296 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#10-microservices-vs-monolith-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 586,104 V 132 Q 586,140 594,140 H 656 Q 664,140 664,148 V 184" fill="none" stroke="#4f5d75" stroke-width="1.1" stroke-dasharray="5,4" marker-end="url(#10-microservices-vs-monolith-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 629,252 V 296 Q 629,304 637,304 H 672 Q 680,304 680,312 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#10-microservices-vs-monolith-0-0-arrow)"/>
        <path class="dd-line-muted" d="M 699,252 V 312 Q 699,320 707,320 H 930 Q 938,320 938,328 V 372" fill="none" stroke="#4f5d75" stroke-width="1.2" marker-end="url(#10-microservices-vs-monolith-0-0-arrow)"/>
        <path data-motion-item data-step="2" data-motion-decorative aria-hidden="true" focusable="false" pathLength="1" class="draw-path" d="M 522,104 V 116 Q 522,124 514,124 H 432 Q 424,124 424,132 V 184"/>
        <rect class="dd-mask" x="439" y="131" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-accent" x="473" y="140" fill="#bf4520" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES (SYNC)</text>
        <rect class="dd-mask" x="264" y="253" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="280" y="262" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="424" y="324" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="436" y="333" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <rect class="dd-mask" x="591" y="121" width="68" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="625" y="130" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO (ASYNC)</text>
        <rect class="dd-mask" x="688" y="332" width="32" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="704" y="341" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">YES</text>
        <rect class="dd-mask" x="806" y="301" width="24" height="12" rx="2" fill="#f5f5f5"/>
        <text class="dd-txt-soft" x="818" y="310" fill="#5a6580" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.06em">NO</text>
        <g data-motion-item data-step="1" aria-label="Stage 1: Does the caller need an immediate response?">
          <rect class="dd-mask" x="452" y="48" width="204" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-input" x="452" y="48" width="204" height="56" rx="20" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
          <text class="dd-txt-ink" x="554" y="73" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Does the caller need an</text>
          <text class="dd-txt-ink" x="554" y="88" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">immediate response?</text>
        </g>
        <g data-motion-item data-step="2" aria-label="Stage 2: Internal service-to-service?, Do multiple consumers need the event?">
          <rect class="dd-mask" x="336" y="184" width="176" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-focal" x="336" y="184" width="176" height="68" rx="6" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
          <rect class="dd-tag-focal" x="344" y="190" width="40" height="12" rx="2" fill="transparent" stroke="rgba(191,69,32,0.50)" stroke-width="0.8"/>
          <text class="dd-txt-accent" x="364" y="199" fill="#bf4520" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="424" y="222" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Internal</text>
          <text class="dd-txt-ink" x="424" y="237" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">service-to-service?</text>
          <rect class="dd-mask" x="552" y="184" width="224" height="68" rx="6" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="552" y="184" width="224" height="68" rx="6" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <rect class="dd-tag-ink" x="560" y="190" width="40" height="12" rx="2" fill="transparent" stroke="rgba(45,49,66,0.38)" stroke-width="0.8"/>
          <text class="dd-txt-ink" x="580" y="199" fill="#2d3142" font-size="7" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle" letter-spacing="0.08em">DECIDE</text>
          <text class="dd-txt-ink" x="664" y="222" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Do multiple consumers need</text>
          <text class="dd-txt-ink" x="664" y="237" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">the event?</text>
        </g>
        <g data-motion-item data-step="3" aria-label="Stage 3: gRPC, REST, Event Streaming (Kafka) or Pub/Sub">
          <rect class="dd-mask" x="64" y="364" width="200" height="72" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="64" y="364" width="200" height="72" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="164" y="390" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">gRPC</text>
          <text class="dd-txt-muted" x="164" y="408" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Performance, strict protobuf</text>
          <text class="dd-txt-muted" x="164" y="421" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">types)</text>
          <rect class="dd-mask" x="304" y="372" width="224" height="60" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="304" y="372" width="224" height="60" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="416" y="398" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">REST</text>
          <text class="dd-txt-muted" x="416" y="416" fill="#4f5d75" font-size="9" font-family="'Geist Mono', ui-monospace, monospace" text-anchor="middle">(Simplicity, broad compatibility)</text>
          <rect class="dd-mask" x="568" y="372" width="224" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="568" y="372" width="224" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="680" y="397" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Event Streaming (Kafka) or</text>
          <text class="dd-txt-ink" x="680" y="412" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Pub/Sub</text>
          <rect class="dd-mask" x="832" y="372" width="212" height="56" rx="20" fill="#f5f5f5"/>
          <rect class="dd-box-backend" x="832" y="372" width="212" height="56" rx="20" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
          <text class="dd-txt-ink" x="938" y="397" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">Message Queue (RabbitMQ,</text>
          <text class="dd-txt-ink" x="938" y="412" fill="#2d3142" font-size="12" font-weight="600" font-family="'Geist', system-ui, sans-serif" text-anchor="middle">SQS)</text>
        </g>
        <line class="dd-rule" x1="40" y1="468" x2="1068" y2="468" stroke="rgba(45,49,66,0.10)" stroke-width="0.8"/>
        <text class="dd-txt-muted" x="40" y="484" fill="#4f5d75" font-size="8" font-family="'Geist Mono', ui-monospace, monospace" letter-spacing="0.16em">LEGEND</text>
        <rect class="dd-box-input" x="40" y="496" width="14" height="10" rx="2" fill="rgba(79,93,117,0.10)" stroke="#5a6580" stroke-width="1"/>
        <text class="dd-txt-muted" x="60" y="504" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Input / actor</text>
        <rect class="dd-box-focal" x="150" y="496" width="14" height="10" rx="2" fill="rgba(191,69,32,0.08)" stroke="#bf4520" stroke-width="1"/>
        <text class="dd-txt-muted" x="170" y="504" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Focal / primary</text>
        <rect class="dd-box-backend" x="270" y="496" width="14" height="10" rx="2" fill="#ffffff" stroke="#2d3142" stroke-width="1"/>
        <text class="dd-txt-muted" x="290" y="504" fill="#4f5d75" font-size="8.5" font-family="'Geist', system-ui, sans-serif">Service / step</text>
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

### Saga Decision: Choreography vs Orchestration

| Factor          | Choreography                  | Orchestration              |
| --------------- | ----------------------------- | -------------------------- |
| Number of steps | 2-3                           | 4+                         |
| Complexity      | Simple                        | Complex                    |
| Visibility      | Hard to trace                 | Easy to trace              |
| Coupling        | Loosely coupled               | Central coordinator        |
| Debugging       | Follow events across services | Look at orchestrator state |
| Error handling  | Distributed                   | Centralized                |

### Data Consistency Patterns

| Pattern              | Use When                                     | Trade-off                                 |
| -------------------- | -------------------------------------------- | ----------------------------------------- |
| Event-driven updates | Data needs to propagate across services      | Eventual consistency, delay               |
| Outbox pattern       | Need atomicity between DB write and event    | Additional table, polling process         |
| CQRS                 | Read and write patterns differ significantly | Complexity, eventual consistency on reads |
| Saga                 | Multi-step transaction across services       | Compensating transactions required        |
| 2PC                  | Strong consistency required (rare)           | Performance, availability trade-offs      |

### Key Takeaways

1. **Start with a modular monolith.** Extract services only when you have evidence you need them.
2. **Microservices are an organizational solution**, not a technical one. They solve team scaling problems.
3. **Boundaries are everything.** Wrong boundaries cause more problems than a monolith ever did.
4. **Accept eventual consistency.** Design your UI and business logic around it.
5. **Use synchronous communication for the critical path**, asynchronous for everything else.
6. **The outbox pattern solves the dual-write problem.** Use it whenever you need to write to a database and publish an event atomically.
7. **Never rewrite from scratch.** Use the Strangler Fig pattern for migrations.
8. **Conway's Law is real.** Your architecture will mirror your team structure. Design both together.
