# CreatorFlowAI V2 — Production Cost Intelligence (Phase 16)

**Last Updated:** 2026-12-03  
**Modules:** [`src/lib/production/model-intelligence.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/model-intelligence.ts), [`src/components/studio/CustomerCostPreviewBar.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/components/studio/CustomerCostPreviewBar.tsx), [`supabase/migrations/20261202000700_phase16_cost_benchmarks.sql`](file:///d:/Work/Non-Project/APP/creatorFlowAI/supabase/migrations/20261202000700_phase16_cost_benchmarks.sql)

## 1. Integer Micro-USD Accounting & Exposure Caps
- All provider pricing and accumulated project costs use integer micro-USD (`1 USD = 1,000,000 micro-USD`) to prevent binary floating-point rounding drift.
- `checkChargeableExposureGuard()` validates `unitPriceUsd !== null && Number.isFinite(unitPriceUsd) && unitPriceUsd >= 0` and ensures `Math.round(unitPriceUsd * max(1, units) * 1_000_000) <= maxAuthorizedMicroUsd`. Any missing price returns `allowed: false`, `maxExposureMicroUsd: null`.

## 2. Scoped Asset Reuse Registry (`createScopedAssetReuseRegistry`)
Avoids duplicate generation spend across scenes, campaigns, and multilingual variants while preserving strict tenant boundaries:
- **Composite Cache Key:** `` `${workspaceId}::${inputHash}::${modelId}@${modelVersion}::${promptVersion}` ``
- **Tenant Isolation:** Lookups from another `requestingWorkspaceId` strictly miss (`reason: "miss"`).
- **Explicit Invalidation:** Supports `forceFreshGeneration: true` (`reason: "fresh_generation_requested"`), `revoke(key)` (`reason: "revoked"`), and TTL expiration (`reason: "expired"`).

## 3. Citation-Preserving Prompt Token Optimizer (`auditPromptTokenOptimization`)
Measures raw vs compacted template prompt token estimates (`ceil(length / 4)`) and verifies `citationsPreserved === true` for all bracketed numeric markers (`[\d+]`) and `https?://` URLs so prompt shortening never strips FlowResearch provenance.

## 4. Transparent Customer Cost Preview (`CustomerCostPreviewBar`)
Mounted inside Screen 09 Storyboard ([`storyboard.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/routes/_authenticated/storyboard.tsx#L763-L771)), `buildCustomerCostPreview()` surfaces selected strategy, active model, estimated credits, combined customer balance (`balance + monthlyRemaining + lifetimeCredits`), and reusable project assets count. `exposesConfidentialProviderMargins` is locked to `false` — internal provider costs and markups are never exposed to customer UI.
