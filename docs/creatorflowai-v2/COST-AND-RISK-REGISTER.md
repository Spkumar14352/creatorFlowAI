# CreatorFlowAI V2 — Cost & Risk Register

**Last Updated:** 2026-12-02 (Phase 03)

## 1. Financial Policy & Budget Guardrails
- **Actual Phase 01–03 Spend:** **₹0 / $0** (mock providers + local FFmpeg PoC; `OPENROUTER_API_KEY` & `FAL_KEY` unset locally).
- **Commercial Integrity Preserved:** Existing `pricing_plans`, `credit_packs`, `CREDIT_FLOOR_USD = 0.0108`, `MARKUP = 2.0`, `CREDIT_COSTS`, `estimateProjectCredits`, and Razorpay webhook/settlement flows remain unchanged.
- **Unknown Pricing Rule:** Models without configured pricing (`pricingKnown: false` / `unitPriceUsd: null`, e.g., unmeasured GPU models) report `pricingStatus: "unavailable"` in `cost-estimator.ts` and are **never** priced as `0`.

## 2. Risk Register (Updated After Phase 03)

| ID | Category | Severity | Status in Phase 03 | Description & Mitigation |
|---|---|---|---|---|
| R-01 | Security / RLS | **High** | **Migration Prepared (Pending DB Apply)** | `profiles` direct client updates to `user_credits`/`lifetime_credits`/`is_admin`/`role`; trigger `trg_guard_profile_sensitive_columns` drafted in `20261202000100_phase03_production_foundation.sql`. |
| R-02 | Security / RLS | **High** | **Migration Prepared (Pending DB Apply)** | `subscriptions` self-write RLS policies dropped in draft migration `20261202000100_phase03_production_foundation.sql`. |
| R-03 | Security / Admin | **Medium** | Open (Planned Phase 09) | Move client Supabase writes in `admin.index.tsx` & `admin.plan-access.tsx` to server functions gated by `has_role(..., 'admin')` with audit logs. |
| R-04 | Security / SSRF | **Medium** | **Mitigated in Code** | Added `assertSafeExternalMediaUrl` in `src/lib/production/media-assets.ts` and wired it into `resolveMedia`/`fetchBytes` inside `src/lib/social-publish.server.ts`. |
| R-05 | Financial / Estimator | **Medium** | **Unified Engine Added** | `src/lib/production/cost-estimator.ts` consolidates multi-unit + project + quality-strategy estimates cleanly while keeping legacy commercial rates intact. Still align minor legacy `credit-estimator.ts` vs `credits-guard.server.ts` (`agent_campaign`) copy upon owner sign-off. |
| R-06 | Commercial Copy | **Low** | Open | Fallback `PLANS` copy in `constants.ts` vs `plan-access.ts` tier gating pending owner review. |
| R-07 | Tooling / Lint | **Low** | Documented | Windows CRLF vs Prettier `endOfLine` triggers repo-wide `prettier/prettier` noise; all Phase 03 files pass `eslint --rule "prettier/prettier: off"` with 0 errors/warnings. |
| R-08 | Media / Hardware | **Medium** | **Verified & Enforced** | Host ultrabook has Intel i7-1355U (CPU only, 0 CUDA VRAM, 14.66 GiB free disk). Local `FlowRender` (CPU FFmpeg/FFprobe) verified; GPU models (`FlowImage`, `FlowMotion`, `FlowVoice`, `FlowWriter Qwen`) blocked by Engine Router hardware gate locally without unauthorized paid API fallback. |
