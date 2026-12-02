# CreatorFlowAI V2 — Financial & Credit Integrity Report

## 1. Verified Invariants (`55/55` Tests Passing)
- **Pricing Catalog Preservation:** `PLANS` (`free` `$0`, `starter` `$9`, `creator` `$19`, `pro` `$39`, lifetimes `$35`/`$79`/`$149`), `CREDIT_PACKS`, `CREDIT_FLOOR_USD = 0.0108`, and `MARKUP = 2.0` unchanged (`Phase 09 Catalog Guard` test PASS).
- **Available vs Reserved Wallet Separation:** `computeCustomerWallet` strictly isolates `reservedCredits` from `spendableNowCredits` so in-flight reservations cannot be double-spent (`100` balance - `25` reserved = `75` spendable).
- **Concurrency-Safe Reservation & Idempotent Settlement/Refund:** Verified across `InMemoryCreditLedger` (5 parallel requests against insufficient balance correctly succeed only up to balance limit; duplicate `idempotencyKey` returns prior reservation; duplicate refund/settle is a no-op without inflating balance).
- **Queue Timeout & Leak Recovery:** Verified `ProductionJobQueue` deduplicates jobs by `userId:idempotencyKey` and links credit reservation lifecycle (`reserve_credits` / `finalize_credits` / `refund_credits_by_ledger`).
- **Integer Micro-USD FinOps & Missing Pricing Protection:** `computeUnitEconomics` flags `dataCompleteness: "incomplete"` (`grossProfitUsdCents: null`) whenever any metered usage lacks verified provider cost; Profit Simulator runs strictly read-only (`mutatesLivePricing: false`).
- **Spending Circuit Breakers:** Verified `$0.50/gen`, `$25/day`, `$250/mo`, and OPEN circuit breaker state cleanly block additional billable requests (`checkSpendCircuitBreaker`).

## 2. Undefined Commercial Policies Requiring Owner Decision
1. **Unconsumed Monthly Credit Rollover Policy:** Confirm whether monthly credits expire strictly at billing cycle reset or grant partial grace carryover.
2. **Refund Policy Window & Thresholds:** Finalize self-serve vs support-handled refund eligibility windows prior to Phase 11 legal page publication.
3. **Free-Tier Abuse & Rate-Limit Quota:** Confirm max daily free-tier trial generations per IP/account before public sign-up opens.
