# CreatorFlowAI V2 — Analytics Architecture (Screen 22)

**Route:** `src/routes/_authenticated/analytics.tsx` (`/analytics`)  
**Engine:** `src/lib/production/analytics-engine.ts` + existing `src/lib/analytics.functions.ts` (`getDashboardStatsFn`)

## Provenance & Integrity Rules
1. **Explicit Sample vs Live vs Internal Provenance:** Every KPI and table row identifies `sample_fixture_demo`, `internal_production`, `verified_live_api`, or `unavailable`. Sample social fixtures never masquerade as verified live creator telemetry.
2. **Baseline-Safe Delta Math (`computeSafeDeltaPercent`):** When prior period metrics are `0` or `null`, outputs `"N/A (no prior baseline)"` or `"Unavailable"` instead of infinite or fabricated growth percentages.
3. **Production FinOps Separation:** Internal job counts, retries, credits consumed, and estimated vs actual external API expense (`$0` in local verification) remain strictly separate from customer subscription revenue.
4. **Advisory Recommendations:** AI recommendations from `FlowResearch`/`FlowWriter` signals are tagged `ai_recommendation` with explicit non-guarantee disclaimers.
