# CreatorFlowAI V2 — Provider Reliability & Circuit Breaker Report (Phase 16)

**Last Updated:** 2026-12-03  
**Modules:** [`src/lib/production/model-intelligence.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/model-intelligence.ts#L451-L512), [`src/lib/production/engine-router.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/engine-router.ts)  
**SQL Draft Table:** `public.provider_reliability_state` in [`20261202000700_phase16_cost_benchmarks.sql`](file:///d:/Work/Non-Project/APP/creatorFlowAI/supabase/migrations/20261202000700_phase16_cost_benchmarks.sql)

## 1. Failure Tracking & Retry Safety (`createProviderReliabilityGuard`)
Each upstream AI provider is tracked across consecutive failures, timeouts, `uncertainBillingHolds`, and accumulated `failedExpenseMicroUsd`:
- **Consecutive Failure Circuit Breaker:** Opens (`circuitOpen = true`) automatically once `consecutiveFailures >= failureThreshold` (default `3`), and resets cleanly (`consecutiveFailures = 0`, `circuitOpen = false`) upon `recordSuccess(provider)`.
- **Uncertain Billing Hold (`uncertainCompletion === true`):** Immediately opens the circuit and returns `autoRetryBlocked: true` — preventing duplicate billable API submissions when upstream HTTP confirmation was ambiguous.
- **No Silent Costly Fallback (`silentProviderFallbackBlocked: true`):** The router never quietly escalates a failed Economy/Standard job to a more expensive tier without caller confirmation.

## 2. Engine Router Integration (`openCircuitProviders`)
Passing `openCircuitProviders` into `routeProductionEngine(req)` halts candidate selection across case-insensitive matching provider/engine IDs before queueing or charging customer credits.
