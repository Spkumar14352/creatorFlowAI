# CreatorFlowAI V2 — Engine Router V2 Architecture (Phase 16)

**Last Updated:** 2026-12-03  
**Source Module:** [`src/lib/production/engine-router.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/engine-router.ts)

## 1. Objective
Extend `routeProductionEngine(req)` with strict cost, reliability, and pricing-safety gates prior to dispatching any billable or compute job across the 11 production engines (`FlowWriter`, `FlowResearch`, `FlowImage`, `FlowMotion`, `FlowCharacter`, `FlowVoice`, `FlowTranslate`, `FlowSubtitle`, `FlowRender`, `FlowThumbnail`, `FlowCarousel`).

## 2. Phase 16 Routing Guardrails
1. **Unpriced Model Blocking:** Before returning `accepted: true`, Engine Router V2 checks `req.modelPricingKnown === false` OR `findCatalogModel(chosenModel)?.pricingKnown === false` (e.g., `experimental/unpriced-preview`). It blocks chargeable routing (`accepted: false`, explicit missing-pricing reason) and never coerces unknown prices to `$0`.
2. **Open-Circuit Provider Protection (`openCircuitProviders`):** When a provider has tripped its consecutive-failure or uncertain-billing circuit breaker (`createProviderReliabilityGuard`), passing `openCircuitProviders` matches the selected provider (`chosenEngine.provider` or `chosenEngine.id` case-insensitively) and halts routing cleanly rather than blindly retrying or silently falling back to a more expensive tier without authorization.
3. **Deterministic Zero-Credit Strategy Priority:** In `"economy"` mode without live approval for billable cloud steps, static image + Ken Burns transitions / FFmpeg composition (`FlowRender` local, `FlowThumbnail`, `FlowCarousel`) remain preferred before any generative motion call.
4. **Hard Budget Ceiling Check:** Preserves pre-flight enforcement against `req.maxBudgetMicroUsd`, rejecting requests that exceed caller ceiling before credit reservation or provider invocation.

## 3. Verification
Covered in Scenarios A, C, and F of [`tests/phase16/phase16-cost-optimization.test.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/tests/phase16/phase16-cost-optimization.test.ts).
