# CreatorFlowAI V2 — Cost & Risk Register (Phase 06A Update)

**Actual Spend Across Phases 01–10:** **`INR 0 / $0`**

| ID | Category | Severity | Phase 06A Status | Description & Mitigation |
|---|---|---|---|---|
| R-08 | Host Storage / Memory | **Mitigated via Deferral** | **Deferred — Future Native Infrastructure** | All 6 local open-weight models deferred per Owner Decision; zero large weights installed locally. |
| R-11 | Supabase Env | **Resolved Locally** | **Verified Standalone Supabase** | `SUPABASE_SERVICE_ROLE_KEY`, `OPENROUTER_API_KEY`, `FAL_KEY`, and `RAZORPAY_*` keys now present in gitignored `.env.local` (still ensure all server keys are added to Vercel Project Settings). |
| R-12–R-15 | Vault SSRF, Series Budget Caps, Comment Automations, Agent Least Privilege | **Mitigated in Code** | **Enforced & Tested** | Enforced via Phase 07 suites (`tests/phase07/phase07-ecosystem.test.ts`). |
| R-16 | Vercel Serverless FFmpeg Timeout | **Open for Prod Setup** | **Documented Strategy (`RENDER_WORKER_URL`)** | `evaluateApiFirstEngineAvailability` flags `FlowRender` as `"Configuration required"` on Vercel until dedicated `RENDER_WORKER_URL` & `RENDER_WORKER_TOKEN` are provisioned off-serverless. |
| R-17 | Missing STT & Optional Discovery Keys | **Open (Truthful Status)** | **Documented** | `STT_PROVIDER`, `GEMINI_API_KEY` (direct), `PIXABAY_API_KEY`, and `YOUTUBE_API_KEY` are currently not configured in `.env.local`; engines honestly expose availability indicators instead of claiming live support. |
| R-18 | Live Social OAuth / App Review | **Gated Safely (Mock Only)** | **Enforced in Phase 08** | Live YouTube/Meta/TikTok/X posting & analytics require official App Review & OAuth credentials; Phase 08 runs safely in mock mode (`0` live posts, `0` live DMs/comments) with duplicate-post idempotency & exact-hash approval locks. |
| R-19 | Razorpay Tampering / Double Credit Grants | **Mitigated in Code** | **Enforced & Tested in Phase 09** | `buildAuthorizedRazorpayOrderQuote` rejects paise tampering (`amount_tampering_detected`); constant-time HMAC-SHA256 verification + `createPaymentReconciliationStore()` deduplicates browser callback + webhook replay on shared `orderId`. |
| R-20 | Admin Privilege Escalation / Secret Leakage / Runaway AI Spend | **Mitigated in Code & SQL** | **Enforced & Hardened in Phase 10** | Server-side `admin-actions.functions.ts` (`DEF-01` fixed), 5 separated admin roles, anti-self-role escalation, secret redaction, `prevent_audit_mutation()`, & spend circuit breakers (`$0.50/gen`, `$25/day`). |
| R-21 | Webhook Timing Attacks, SSRF Image Refs & Missing Security Headers | **Mitigated in Code** | **Verified Fixed in Phase 10** | `timingSafeSecretMatch` (`DEF-02`), SSR HTTPS/private-IP guard in `/api/generate-image` (`DEF-04`), HTTP defense headers in `src/server.ts` (`DEF-03`). |
| R-22 | Offline Dependency Vulnerability Scan (`npm audit`) & Pending Production Worker | **Open Pre-Launch Actions** | **Documented Blockers** | Run online `npm audit`, provision `RENDER_WORKER_URL`, apply Supabase migrations `000100..000400`, and approve `$1.00` Smoke-Test Cap (`REAL-API-SMOKE-TEST-PLAN.md`). |
