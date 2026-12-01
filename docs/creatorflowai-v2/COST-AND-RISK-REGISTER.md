# CreatorFlowAI V2 — Cost & Risk Register

## 1. Financial Policy & Budget Guardrails

- **Development Spend Ceiling:** ₹0 actual spend during development until explicit owner authorization. Use mock providers and isolated test fixtures for routine tests.
- **Proposed Test Reserve Ceiling (Planning Only — Not Authorized Spend):** Text ₹500, Images ₹500, Video ₹2,000, Voice/Audio ₹500, Rendering ₹1,000 (Total ₹4,500).
- **Commercial Truth:** Preserve existing `pricing_plans`, `credit_packs`, `CREDIT_FLOOR_USD = 0.0108`, `MARKUP = 2.0`, `ACTION_COSTS`, and Razorpay INR settlement logic. Never adopt illustrative screenshot values.

## 2. Risk Register

| ID | Category | Severity | Description & Evidence | Mitigation / Action Required |
|---|---|---|---|---|
| R-01 | Security / RLS | **High** | `profiles` `Users update own profile` (`20260705014138:19`) allows updating `user_credits`, `lifetime_credits`, `is_admin`, `role` via direct Supabase REST API. | Add additive migration with `BEFORE UPDATE` trigger blocking non-service-role changes to protected columns (requires owner approval before DB migration). |
| R-02 | Security / RLS | **High** | `subscriptions` `Users insert/update own subscription` (`20260705192402:115-119`) allows client self-updates to `plan_name`, `unlimited_usage`, `monthly_credit_limit`. | Drop user write policies on `subscriptions` via additive migration; all plan mutations must flow through server billing/admin RPCs. |
| R-03 | Security / Admin | **Medium** | `admin.index.tsx:55-74` and `admin.plan-access.tsx:49-51` perform direct client Supabase writes; `access.ts:8` hardcodes `ADMIN_EMAIL`. | Move admin mutations to server functions gated by `has_role(..., 'admin')` with immutable audit logging; keep `ADMIN_EMAIL` server-side or DB-driven. |
| R-04 | Security / SSRF | **Medium** | `social-publish.server.ts:89,99` fetches arbitrary media URLs without private-IP/localhost/metadata filtering. | Add strict URL scheme (`https:` only) and DNS/IP SSRF validation before server fetch. |
| R-05 | Financial / Estimator | **Medium** | `credit-estimator.ts` (`agent_campaign: 3`, flat `1 + 3*scenes`) disagrees with `credits-guard.server.ts` (`agent_campaign: 2`) and `credit-costs.ts` (`estimateProjectCredits` 2× regional TTS). | Consolidate UI estimators onto a single authoritative server/shared pricing table without altering approved charges. |
| R-06 | Commercial Copy | **Low** | `constants.ts` fallback `PLANS` includes `team` and states `"All content types"` on Starter while `plan-access.ts` gates Videos/AI Studio to `creator`. | Sync fallback copy with `pricing_plans` / `plan-access.ts` upon owner confirmation. |
| R-07 | Tooling / Lint | **Low** | Windows CRLF vs Prettier `endOfLine` causes `eslint .` to fail on untouched files; 41 pre-existing ESLint errors exist in `src/`. | Add Prettier/ESLint hygiene plan without mass-reformatting unrelated files prematurely; fix errors in files we touch. |
| R-08 | Media / Licensing | **Medium** | Native open-weights engines (Qwen, FLUX.1 Schnell, Wan 2.2, Indic Parler-TTS, Whisper) require GPU/VRAM sizing and license verification before release. | Keep behind Engine Router contracts with mock adapters until hardware benchmarks and license checks pass. |
