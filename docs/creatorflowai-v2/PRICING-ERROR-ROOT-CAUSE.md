# CreatorFlowAI V2 — Deployed `/pricing` Error Root-Cause & Remediation Report (§5)

**Incident Target:** `https://creator-flow-ai-lake.vercel.app/pricing` (and `/pricing` server fetch paths)  
**Observed User-Facing Error:**  
`"Pricing failed to load: This service is temporarily unavailable due to a server configuration issue. Please try again later."`  
**Stage:** Phase 12 Stage 12A Investigation & Local Fix (`DEF-11`)  
**Current Live Deployment Status:** **Fixed in Local Code (`feature/creatorflowai-v2`) — Deployed Site Remains Unchanged Until Approved Stage 12C/12D Redeploy**

---

## 1. Verified Root Cause Chain

1. **Error Formatter Origin (`src/integrations/supabase/env-error.ts:53`):**  
   When any server function or SSR middleware calls `createMissingSupabaseEnvError(missing, "server")` outside localhost dev mode, `env-error.ts` intentionally redacts the variable names and emits:  
   `"This service is temporarily unavailable due to a server configuration issue. Please try again later."`
2. **Runtime Environment Resolution Gap (`src/lib/pricing.functions.ts:65-66` pre-fix):**  
   `listPricingPlans` read only `process.env.SUPABASE_URL || process.env.VITE_SUPABASE_URL` and `process.env.SUPABASE_PUBLISHABLE_KEY || process.env.VITE_SUPABASE_PUBLISHABLE_KEY`.  
   On Vercel serverless/Nitro builds:
   - Vite inlines `VITE_*` variables into `import.meta.env.VITE_*` at build time rather than injecting them into runtime `process.env`.
   - If the Vercel project's **Server Runtime Environment Variables** lack `SUPABASE_URL` / `SUPABASE_PUBLISHABLE_KEY` (or earlier deployments imported `supabaseAdmin` requiring `SUPABASE_SERVICE_ROLE_KEY`), `process.env` resolves `undefined` inside Vercel serverless functions and triggers `env-error.ts:53`.
3. **Database RLS & Grants Verified Clean (`supabase/migrations/20260714145822_cb272015-c9f7-4aaf-9952-855cb823aa35.sql:26,29`):**  
   Anonymous public catalog reads are explicitly permitted in SQL:  
   - `GRANT SELECT ON public.pricing_plans TO anon, authenticated;`  
   - Policy `"Read active plans"` (`FOR SELECT USING (active = true OR public.has_role(auth.uid(), 'admin'::public.app_role))`) querying column `active` (`listPricingPlans()` uses `.eq("active", true)`).  
   No `SUPABASE_SERVICE_ROLE_KEY` is needed for reading `pricing_plans`.
4. **Landing Page Resilience (`src/components/landing-pricing-tabs.tsx`):**  
   Uses non-suspense `useQuery` (`listPricingPlans()`) so transient failures render a graceful fallback rather than crashing SSR, whereas `/pricing` directly surfaces the `listPricingPlans` error state.

---

## 2. Implemented Stage 12A Local Code Fixes (`DEF-11`)

- **`src/lib/pricing.functions.ts` (`listPricingPlans`):** Falls back cleanly to `import.meta.env?.VITE_SUPABASE_URL` and `import.meta.env?.VITE_SUPABASE_PUBLISHABLE_KEY` when `process.env` values are absent, without touching `SUPABASE_SERVICE_ROLE_KEY`.
- **`src/integrations/supabase/auth-middleware.ts` (`requireSupabaseAuth`):** Added `metaEnv?.VITE_SUPABASE_URL` & `metaEnv?.VITE_SUPABASE_PUBLISHABLE_KEY` fallback.
- **`src/lib/route-auth.server.ts` (`getUserIdFromRequest`):** Added `metaEnv?.VITE_SUPABASE_URL` & `metaEnv?.VITE_SUPABASE_PUBLISHABLE_KEY` fallback.
- **`src/integrations/supabase/client.server.ts` (`createSupabaseAdminClient`):** Added `metaEnv?.VITE_SUPABASE_URL` fallback for URL only, keeping `SUPABASE_SERVICE_ROLE_KEY` / `SUPABASE_SECRET_KEY` strictly **`process.env`-only** so admin/service secrets can NEVER inline into bundles.

---

## 3. Mandatory Owner Action Before Live Verification

Because external deployments (Stages 12C/12D) are held for owner approval:
1. Ensure Vercel Project Settings -> Environment Variables sets **both** `VITE_SUPABASE_*` and server-only `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
2. Approve Stage 12C Preview Deploy to confirm `/pricing` returns live catalog plans over HTTPS with HTTP `200` and zero console errors.
