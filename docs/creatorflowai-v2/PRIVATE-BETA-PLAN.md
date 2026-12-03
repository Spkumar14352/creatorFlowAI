# CreatorFlowAI V2 — Controlled Private Beta Plan (Stage 12E)

**Execution Status:** **PLANNED — PENDING STAGING/PROD PREREQUISITES (Stages 12C & 12D)**  
**Target Cohort:** `3–5` invited creators (mixed English, Telugu & Hindi workflows)

---

## 1. Entry Prerequisites Before Inviting First Beta User

- [ ] Stage 12C Preview & Stage 12D Production deployed cleanly on Vercel (`/pricing` `DEF-11` passing live).
- [ ] Additive Supabase migrations `20261202000100..0400` applied after pre-migration `pg_dump`.
- [ ] `$1.00 / ₹85` Capped Real-API Smoke Test completed cleanly.
- [ ] Custom SMTP enabled in Supabase Auth for signup confirmations and password resets.
- [ ] Remote Render Worker (`RENDER_WORKER_URL`) running, OR video export clearly capped/disabled inside beta invite scope if worker deployment is deferred.
- [ ] Spending Circuit Breaker active (`$0.50/gen`, `$25/day`, `$250/mo` max caps).

## 2. Controlled Beta Guardrails

- **Access Control:** Keep Razorpay in Test Mode or grant manual Starter/Creator beta coupon allocations via Screen 25 Admin (`admin-actions.functions.ts`) rather than opening unrestricted public credit card billing.
- **Daily Telemetry Review:** Monitor `generation_jobs` failure rate, credit refund ratio, `/api/*` HTTP 5xx logs, and daily provider spend.
- **Feedback Loop:** Collect creator reports via `/help` owner-scoped tickets before lifting beta cap to Stage 12F Public Commercial Launch.
