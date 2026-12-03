# CreatorFlowAI V2 — Subscription Profitability & Unit Margin Report (Phase 16)

**Last Updated:** 2026-12-03  
**Source Module:** [`src/lib/production/model-benchmarking.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/model-benchmarking.ts#L312-L372)  
**Commercial Constants Preserved:** `CREDIT_FLOOR_USD = 0.0108`, `MARKUP = 2.0` (`src/lib/model-catalog.ts`)

## 1. Financial Reconciliation Methodology (`analyzeSubscriptionProfitability`)
Reconciles per-subscriber net economics across standard cohorts and extreme-usage outliers separately without mutating active Stripe/Razorpay plan pricing or purchased user entitlements (`mutatesLivePrices: false`, `mutatesPurchasedEntitlements: false`):
- **Net Revenue:** `monthlySubscriptionRevenueUsd - refundsUsd`
- **Direct Costs:** `directProviderCostUsd + renderAndStorageUsd + gatewayFeeUsd`
- **Outputs:** `totalRevenueUsd`, `totalDirectCostUsd`, `grossMarginUsd`, `grossMarginPct`, `effectiveCostPerCreditUsd`, and `lossMakingCustomerIds` (customers where `direct > netRev`).

## 2. Live Revenue Status Disclosure
- **Fixture-Only in Phase 16:** Because Stage 12C/12D Vercel deployment and live Razorpay production traffic are still held pending owner approval, Phase 16 unit tests validate `analyzeSubscriptionProfitability()` exclusively on deterministic fixture records (`isFixtureOnly: true`) at **`INR 0 / $0`** real billing activity.
- **Commercial Protection:** Unpriced models are blocked before billing (`checkChargeableExposureGuard`), `minBilledSeconds = 5.6s` for MiniMax H3 is accounted for in pre-flight credit quotes (`DISC-01`), and uncertain billing timeouts freeze retries rather than silently eroding platform margin.
