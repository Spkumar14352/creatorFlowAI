# CreatorFlowAI V2 — Commercial Systems Architecture (Phase 09)

**Parent Brand:** ProdXStore  
**Strategy:** API-First · Native-Ready · Cost-Controlled · Vercel-Compatible  
**Primary Modules:**
- [`src/lib/production/commercial-systems.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/commercial-systems.ts)
- [`src/lib/production/finops-intelligence.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/finops-intelligence.ts)
- [`src/lib/production/admin-governance.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/admin-governance.ts)
- [`src/lib/production/phase09-workspace-store.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/phase09-workspace-store.ts)
- [`supabase/migrations/20261202000400_phase09_commercial_admin.sql`](file:///d:/Work/Non-Project/APP/creatorFlowAI/supabase/migrations/20261202000400_phase09_commercial_admin.sql)

## 1. End-to-End Commercial Stack
1. **Customer-Facing Billing & Controls (Screen 24):** `/pricing`, `/billing`, `/invoices`, and `/settings` provide plan discovery, Razorpay server-quoted top-ups/subscriptions, transparent credit wallet decomposition (`availableCredits`, `reservedCredits`, `spendableNowCredits`), GST-ready receipt downloads, and AI spend limits.
2. **Server-Authoritative Guardrails:** Client-submitted payment totals and credit adjustments are never trusted (`buildAuthorizedRazorpayOrderQuote` rejects any paise mismatch with `amount_tampering_detected`; `trg_guard_profile_sensitive_columns` blocks non-service-role updates to profile credits/roles).
3. **FinOps & Unit Economics (Screen 25):** Integer micro-USD ledger (`1 USD = 1,000,000 micro-USD`) metering per generation event, separating Collected Cash vs Recognized Revenue vs Direct Provider Cost, and surfacing incomplete provider pricing rather than casting missing prices to zero.
4. **Least-Privilege Admin Operations:** Five separated admin roles (`owner_super_admin`, `finance_admin`, `operations_admin`, `support_admin`, `platform_admin`) governed by `checkAdminPermission` and recorded in an append-only `admin_audit_logs` trail (`prevent_audit_mutation()`).

## 2. Preserved Pricing & Commercial Invariants
- Existing plan definitions (`PLANS` and `CREDIT_PACKS` in `src/lib/constants.ts`) and pricing multipliers (`CREDIT_FLOOR_USD = 0.0108`, `MARKUP = 2.0` in `src/lib/model-catalog.ts`) remain **unmodified**.
- Draft changes captured via Screen 25 are written strictly as `pending_owner_approval` proposals (`pricing_plan_proposals`).
- Profit modeling runs exclusively inside `runReadOnlyFinancialSimulation` (`hypothetical: true`, `mutatesLivePricing: false`).
