# DispatchCore — Architectural Decisions

> This document captures the key design decisions made in `prisma/schema.prisma` and the broader backend architecture. It exists so that decisions are not lost in code comments and can be referenced in interviews or onboarding.

---

## 1. Nullable Timestamps Instead of Boolean Flags

**Decision:** Use `DateTime?` fields instead of `Boolean` + `DateTime?` pairs.

**Fields affected:**
- `User.emailVerifiedAt` — replaces `isEmailVerified: Boolean` + `emailVerifiedAt: DateTime?`
- `User.suspendedAt` — replaces `isSuspended: Boolean`
- `MenuItem.unavailableAt` — replaces `isAvailable: Boolean`

**Why:**
A nullable timestamp encodes both *whether* something happened and *when* — in a single column. A boolean alongside a timestamp creates two sources of truth that can drift (e.g. `isVerified: true` but `verifiedAt: null`). Check: `emailVerifiedAt IS NOT NULL` is equivalent and cheaper.

---

## 2. RefreshToken.userId Is Non-Nullable

**Decision:** `RefreshToken.userId` is a required field with `onDelete: Cascade`.

**Why:**
A refresh token that belongs to no user is orphaned data and a security risk. If a user is deleted, all their tokens must be deleted too. `Cascade` enforces this at the database level without relying on application code.

---

## 3. AuditLog Uses SetNull, Not Cascade

**Decision:** `AuditLog.userId` is nullable with `onDelete: SetNull`.

**Why:**
The entire purpose of an audit log is to survive the data it describes. If a user is deleted, the log entry should remain — `userId` becomes `null` but the action, metadata, and timestamp are preserved. Using `Cascade` would silently destroy audit history when a user is deleted, which defeats the purpose.

---

## 4. CustomerAddress Is Immutable (No updatedAt)

**Decision:** `CustomerAddress` has no `updatedAt` field.

**Why:**
Addresses are immutable by business rule. Once a customer creates an address, it cannot be edited — only a new one can be created. `updatedAt` implies mutation is possible, which would be misleading. If an address was associated with a past delivery, changing it retroactively would corrupt the historical record.

---

## 5. MenuItem and Product Were Merged

**Decision:** The duplicate `Product` model was removed. `MenuItem` is the single model for things a store sells.

**Why:**
Both models had identical fields. Two models for one concept creates confusion, schema drift, and split query logic. For a dispatch/delivery system, `MenuItem` is the correct domain term. If physical vs. digital product distinction is needed in the future, a `type` enum is added to `MenuItem` — not a second table.

---

## 6. Task Status and courierId Are Denormalized

**Decision:** `Task.status` and `Task.courierId` are kept directly on the `Task` model even though the full history lives in `TaskTimeline`.

**Why:**
The dispatch engine constantly queries:
- *"Find all tasks in MATCHING status"*
- *"Is this courier currently assigned to an active task?"*

If `status` lived only in `TaskTimeline`, answering those questions would require a subquery to find the latest `STATUS_CHANGED` event per task — expensive and complex at scale. Denormalizing the current state onto `Task` keeps reads O(1). The rule is: **update both atomically in a transaction** when a status changes.

---

## 7. TaskTimeline Replaces Five Tables

**Decision:** A single `TaskTimeline` table replaces `TaskEvent`, `TaskStatusHistory`, `TaskAssignment`, `TaskCancellation`, and `TaskRejection`.

**Why:**
Each of those tables modelled a narrow, rigid event type. Every new event type would require a new table or schema migration. `TaskTimeline` is an append-only event log where:

- `type` identifies what happened
- `payload Json?` carries event-specific data — no schema change needed for new event types
- `actorId` is nullable (system-generated events have no actor)

Example payload shapes by event type:

| `type`                  | `payload`                                              |
|-------------------------|--------------------------------------------------------|
| `STATUS_CHANGED`        | `{ "from": "MATCHING", "to": "ASSIGNED" }`             |
| `ASSIGNED`              | `{ "courierId": "abc-123", "name": "John Doe" }`       |
| `REASSIGNED`            | `{ "previousCourierId": "abc", "newCourierId": "xyz" }`|
| `CANCELLED`             | `{ "reason": "Customer changed mind" }`                |
| `REJECTED`              | `{ "reason": "Store closed early" }`                   |
| `PREPARATION_TIME_SET`  | `{ "minutes": 20 }`                                    |
| `SYSTEM_TIMEOUT`        | `{ "attemptedCourierId": "abc-123" }`                  |

This is the **event sourcing** pattern. The timeline is the source of truth for history; the `Task` table is the source of truth for current state.

---

## 8. Price Snapshotting via TaskItem

**Decision:** A `TaskItem` model stores `priceAtOrder` (a snapshot) rather than referencing `MenuItem.price` at query time.

**Why:**
`MenuItem.price` changes over time. If a customer ordered at ₦3,500 and the store later raises the price to ₦4,000, the historical order must still show ₦3,500. Referencing the live price from `MenuItem` at query time would corrupt historical financial data.

`TaskItem` captures, at the moment of order creation:
- `name` — snapshot of the item name (store may rename items)
- `priceAtOrder` — snapshot of the price
- `quantity`
- `menuItemId` — a nullable soft FK (if the item is deleted, the order record survives via `SetNull`)

`Task.subtotal` is denormalized as the sum of `(priceAtOrder × quantity)` across all items, so dashboards and listings don't need to aggregate line items every time.

---

## 9. Multiple User FKs on Task Require Named Relations

**Decision:** Relations from `Task` to `User` are named: `"TaskCustomer"`, `"TaskProvider"`, `"TaskCourier"`.

**Why:**
Prisma requires disambiguation when a model has more than one relation to the same target model. Without names, Prisma cannot determine which back-relation on `User` maps to which FK on `Task`. Named relations are also self-documenting — the intent of each FK is clear from the name.

---

## 10. Dispatch Uses Two Separate Workers

**Decision:** Dispatch logic is split into two BullMQ workers: a **Dispatch Scheduler** and a **Matching Worker**.

**Why:**
- **Dispatch Scheduler** — waits until the right time to start looking for a courier, based on the provider's estimated preparation time minus estimated courier travel time. Its only job is to decide *when* to dispatch.
- **Matching Worker** — finds, locks, and offers the task to the best courier. Handles retries and timeouts. Its only job is *who* to dispatch to.

Keeping them separate makes each worker independently testable, deployable, and easier to reason about. It also avoids a single worker holding a delayed job for 15 minutes while blocking other work.

---

## 11. customerId and providerId Are Kept Directly on Task (Intentional Denormalization)

**Decision:** `Task` carries its own `customerId` and `providerId` FKs, even though both values could theoretically be derived from related models (`deliveryAddress.customerId` and `store.ownerId`).

**Why — query performance:**
Deriving the customer or provider through a joined model turns a simple indexed lookup into a multi-table join.

```sql
-- Derived (slow, requires JOIN):
SELECT * FROM tasks
JOIN customer_addresses ON tasks.deliveryAddressId = customer_addresses.id
WHERE customer_addresses.customerId = ?

-- Direct FK (fast, single index hit):
SELECT * FROM tasks WHERE customerId = ?
```

The dispatch engine and API will query tasks by customer and provider constantly. A join on every such query is unnecessary overhead that compounds at scale.

**Why — historical accuracy:**
`store.ownerId` reflects who owns the store *right now*. Stores can change ownership. If a store is transferred to a new owner, every historical task would appear to have been placed with the new owner — which is factually wrong.

`Task.providerId` is a **snapshot** of who the provider was at the moment the order was created. This is the same principle as `TaskItem.priceAtOrder`: you capture the truth at the time of the event, not a live reference that can drift.

**The general rule:**
Denormalization is not always a mistake. It is intentional when it serves two goals: query performance and historical accuracy. Both apply here.
