# CreatorFlowAI V2 — Credit Ledger & Wallet Architecture

**Primary Modules:**
- [`src/lib/credits-guard.server.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/credits-guard.server.ts) (Supabase RPC bridge: `reserve_credits`, `finalize_credits`, `refund_credits_by_ledger`)
- [`src/lib/production/credit-integrity.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/credit-integrity.ts) (`InMemoryCreditLedger` atomic critical-section ledger)
- [`src/lib/production/commercial-systems.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/commercial-systems.ts) (`computeCustomerWallet`)

## 1. Wallet Decomposition (Screen 24)
Customer billing views strictly separate:
- `availableCredits`: total account credit balance (`>= 0`)
- `reservedCredits`: credits temporarily locked for in-flight AI/render jobs
- `spendableNowCredits`: `max(0, availableCredits - reservedCredits)` (prevents customers from assuming reserved credits are spendable twice)
- `consumedThisCycle`, `monthlyLimit`, `purchasedCredits`, `subscriptionCredits`, `refundedCredits`, `promotionalCredits`

Internal provider unit costs, FX spreads, and margin figures are stripped from all `WalletTransactionView` customer records.

## 2. Atomic Lifecycle & Idempotency
1. **Reserve (`reserve_credits` / `InMemoryCreditLedger.reserve`):** Serializes concurrent async jobs so parallel requests cannot overspend a shared wallet (`insufficient_credits` or `budget_exceeded`). Reuses existing `idempotencyKey` without charging again.
2. **Settle (`finalize_credits` / `.settle`):** Settles actual credits and automatically refunds unused excess reserved credits; idempotent on repeat settlement.
3. **Refund (`refund_credits_by_ledger` / `.refund`):** Releases full reserved credits cleanly upon provider error or cancellation; duplicate refunds return `alreadyRefunded: true` without double-crediting.
