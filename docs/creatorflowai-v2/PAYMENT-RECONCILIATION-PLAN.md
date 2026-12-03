# CreatorFlowAI V2 — Payment Reconciliation & Idempotency Plan

**Implementation:** `createPaymentReconciliationStore()` in [`src/lib/production/commercial-systems.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/commercial-systems.ts) and Razorpay webhook routes.

## 1. Idempotency & Replay Rules
Every incoming payment callback or webhook runs through three sequential gates:
1. **Signature Gate:** Invalid HMAC-SHA256 signatures immediately return `{ accepted: false, creditsDelta: 0 }` without mutating ledger state.
2. **Event ID Dedupe:** Repeated deliveries sharing the same `eventId` are acknowledged idempotently (`duplicate: true, creditsDelta: 0`).
3. **Order-Level Fulfillment Lock:** If a customer browser checkout callback AND a Razorpay server webhook (`payment.captured` or `subscription.activated`) both confirm the same `orderId`, credits are granted **exactly once** (`Order already fulfilled` prevents browser + webhook double credit grant).

## 2. Failure & Refund Handling
- `payment.failed` records the failure state with `0` credit change and triggers no subscription activation.
- `refund.processed` reconciles cleanly against previously fulfilled orders by reversing the exact granted credit quantity (`-creditsGranted`).
