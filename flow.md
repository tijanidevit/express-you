# DispatchCore

## Backend Product Guide (v1.0)

> **Goal:** Build a production-inspired dispatch engine that demonstrates senior backend engineering concepts such as queues, distributed locking, real-time communication, idempotency, state machines, and scalable architecture.

---

# 1. Overview

DispatchCore is a generic dispatch engine capable of powering:

* Food Delivery
* Logistics
* Courier Services
* Grocery Delivery

The system manages the lifecycle of a task from creation to completion while ensuring safe assignment, real-time tracking, and reliable processing.

---

# 2. Actors

## 2.1 Requester (Customer)

Can:

* Register/Login
* Manage profile
* Create a delivery request
* View own tasks
* Track delivery in real time
* Cancel task (before pickup)
* View delivery history

---

## 2.2 Provider (Restaurant / Store)

Can:

* Register/Login
* Create and manage store
* Accept or reject incoming orders
* Set estimated preparation time
* Mark order as ready
* View active orders
* View completed orders

---

## 2.3 Courier (Fulfiller)

Can:

* Register/Login
* Go Online / Offline
* Update live location
* Receive delivery offers
* Accept assignment
* Reject assignment
* Arrive at pickup
* Pick up order
* Mark delivery in progress
* Complete delivery
* View delivery history

---

## 2.4 Admin

Can:

* Manage users
* Suspend users
* View all tasks
* View courier availability
* Reassign tasks
* View audit logs
* View system statistics

---

# 3. Core Flow

```text
Customer places order
        │
        ▼
Payment confirmed
        │
        ▼
Provider receives order
        │
        ▼
Provider accepts order
        │
        ▼
Provider sets Estimated Preparation Time
        │
        ▼
Task enters WAITING_FOR_DISPATCH
        │
        ▼
Dispatch Scheduler decides when to notify courier
        │
        ▼
Matching Engine finds nearest courier
        │
        ▼
Courier receives delivery offer
        │
        ▼
Courier accepts
        │
        ▼
Courier travels to provider
        │
        ▼
Provider marks order READY
        │
        ▼
Courier picks up order
        │
        ▼
Delivery in progress
        │
        ▼
Delivered
        │
        ▼
Completed
```

---

# 4. Why Wait Before Dispatching?

The courier **should not** be notified immediately after payment.

Likewise, waiting until the food is completely ready is also inefficient.

Instead:

The provider supplies an **Estimated Preparation Time (EPT)**.

Example:

```
Estimated Preparation Time = 15 minutes
```

The dispatch scheduler estimates when the courier should leave based on:

```
Remaining Preparation Time
-
Estimated Courier Travel Time
```

This reduces:

* Courier waiting time
* Food waiting time
* Delivery delay

---

# 5. Matching Strategy

Couriers are matched based on distance to the **pickup location**, not the customer.

Matching Conditions:

* Courier must be ONLINE.
* Courier must not have an active task.
* Courier must be within the delivery radius.
* Courier location must be recent (e.g., last update within 30 seconds).
* Suspended couriers are excluded.

Ranking:

1. Distance to pickup
2. Availability
3. Longest idle time (optional future enhancement)

---

# 6. Assignment Strategy

Only **one courier** is notified at a time.

Flow:

```text
Find Best Courier
       │
       ▼
Send Offer
       │
       ▼
30-second timer
```

If courier:

Accepts

↓

Assignment confirmed

Rejects

↓

Find next courier

Timeout

↓

Find next courier

This prevents multiple couriers believing they own the same task.

---

# 7. Task Lifecycle

```text
CREATED
    │
    ▼
PAYMENT_CONFIRMED
    │
    ▼
WAITING_FOR_DISPATCH
    │
    ▼
MATCHING
    │
    ▼
ASSIGNED
    │
    ▼
ACCEPTED
    │
    ▼
ARRIVED_AT_PICKUP
    │
    ▼
READY_FOR_PICKUP
    │
    ▼
PICKED_UP
    │
    ▼
IN_TRANSIT
    │
    ▼
DELIVERED
    │
    ▼
COMPLETED
```

Alternative states

```text
CANCELLED

REJECTED

EXPIRED

FAILED
```

---

# 8. Business Rules

## Customer

* Can cancel before pickup.
* Cannot cancel after pickup.
* Can only view their own tasks.

---

## Provider

* Must accept order before dispatch scheduling.
* Must provide Estimated Preparation Time.
* Can update preparation time before a courier is assigned.
* Marks order as READY.

---

## Courier

* Must be ONLINE.
* Can only own one active task.
* Must update location periodically.
* Cannot go OFFLINE during an active task.
* Cannot complete delivery before pickup.

---

## Dispatch

* Dispatch occurs based on Estimated Preparation Time.
* Only one courier receives an offer at a time.
* Assignment timeout is configurable (default: 30 seconds).
* Rejected tasks are re-queued.

---

## Payment

* Payment required before dispatch.
* Webhooks are idempotent.
* Invalid signatures are rejected.

---

# 9. Realtime Events

Customer receives

* Task Accepted
* Courier Assigned
* Courier Arrived
* Order Ready
* Picked Up
* Courier Location Updated
* Delivered

---

Courier receives

* New Delivery Offer
* Assignment Cancelled
* Provider Ready Notification

---

Provider receives

* New Order
* Courier Assigned
* Courier Arrived
* Delivery Completed

---

# 10. Core Modules

## Authentication

* JWT
* Refresh Tokens
* RBAC

---

## User Management

* Customer
* Courier
* Provider
* Admin

---

## Store Management

* Store
* Menu (optional placeholder)
* Operating Hours

---

## Task Management

* Create Task
* Timeline
* Status Updates
* Cancellation

---

## Dispatch Engine

* Scheduler
* Matching
* Assignment
* Retry
* Timeout

---

## Queue

BullMQ

Responsible for:

* Dispatch scheduling
* Assignment retries
* Delayed jobs

---

## Realtime

Socket.IO

Responsible for:

* Live tracking
* Status updates
* Delivery offers

---

## Payments

Mock webhook

* Signature verification
* Idempotency
* Payment confirmation

---

## Notifications

* Socket events
* Push notification interface (future)
* Email interface (future)

---

## Audit Logs

Every important action is recorded:

* Login
* Task creation
* Assignment
* Cancellation
* Delivery
* Admin actions

---

# 11. APIs

## Authentication

* POST /auth/register
* POST /auth/login
* POST /auth/refresh
* POST /auth/logout

---

## Customer

* POST /tasks
* GET /tasks
* GET /tasks/:id
* DELETE /tasks/:id

---

## Provider

* GET /orders
* PATCH /orders/:id/accept
* PATCH /orders/:id/reject
* PATCH /orders/:id/preparation-time
* PATCH /orders/:id/ready

---

## Courier

* PATCH /couriers/online
* PATCH /couriers/offline
* PATCH /couriers/location
* PATCH /tasks/:id/accept
* PATCH /tasks/:id/reject
* PATCH /tasks/:id/arrived
* PATCH /tasks/:id/picked-up
* PATCH /tasks/:id/delivered

---

## Admin

* GET /users
* GET /tasks
* PATCH /tasks/:id/reassign
* PATCH /users/:id/suspend
* GET /audit-logs

---

# 12. Tech Stack

* **Runtime:** Node.js
* **Framework:** Express.js
* **Language:** JavaScript
* **Database:** MySQL + Prisma ORM
* **Cache & Queue:** Redis + BullMQ
* **Realtime:** Socket.IO
* **Authentication:** JWT + Refresh Tokens
* **Validation:** express-validator
* **Testing:** Jest + Supertest
* **Containerization:** Docker
* **Documentation:** Swagger/OpenAPI

---

# 13. Stretch Goals (If Time Permits)

* Scheduled deliveries
* Multiple couriers per zone
* Courier earnings
* Ratings and reviews
* Dynamic pricing
* Redis Pub/Sub for horizontal Socket.IO scaling
* Dead-letter queue for failed jobs
* ETA calculation service

---

Separate the dispatch logic into **two workers**:

1. **Dispatch Scheduler**: waits until it's the right time to start looking for a courier based on the provider's estimated preparation time.
2. **Matching Worker**: finds, locks, and offers the task to the best courier, handling retries and timeouts.

That separation keeps responsibilities clear, makes each worker easier to reason about, and gives you excellent talking points in a senior backend interview about asynchronous workflows, queues, and scalability. It also remains very achievable within your 2–3 day timeframe.






### TODO
- Add ratelimiting to auth endpoints