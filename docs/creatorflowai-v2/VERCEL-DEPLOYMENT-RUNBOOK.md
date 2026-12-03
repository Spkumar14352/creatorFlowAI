# CreatorFlowAI V2 — Vercel Deployment Runbook (Stage 12B Prepared)

> **Execution Status:** Prepared for owner use. **Do NOT execute Preview (`Stage 12C`) or Production (`Stage 12D`) deployments without explicit owner approval.**

---

## Stage 12B — One-Time CLI & Environment Setup

1. Authenticate Vercel CLI without mutating git history:
   ```powershell
   npx vercel login
   npx vercel link
   ```
2. Verify `.vercelignore` excludes `.env.local`, `.local-artifacts/`, `docs/`, `tests/`, and `scripts/`.
3. Set Environment Variables inside Vercel Dashboard (or `npx vercel env add <KEY> preview` / `production`) matching `PRODUCTION-ENVIRONMENT-CHECKLIST.md`.
   - Confirm `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_SUPABASE_PROJECT_ID` are set for Preview & Production.
   - Confirm `SUPABASE_SERVICE_ROLE_KEY`, `OPENROUTER_API_KEY`, `FAL_KEY`, `RAZORPAY_*`, `PUBLISH_CRON_SECRET` are set in **Server Environment** (`never VITE_`).
4. Verify local build cleanliness sequentially before deploying:
   ```powershell
   .\node_modules\.bin\tsc.cmd --noEmit
   node ./node_modules/vite/bin/vite.js build
   node scripts/run-phase12-tests.mjs
   ```

## Stage 12C — Preview Deployment (Upon Explicit Approval)

```powershell
npx vercel
```
Capture exact Preview URL, then execute `PREVIEW-DEPLOYMENT-TEST-REPORT.md` checks:
- `/` (Home), `/features`, `/pricing` (verify `DEF-11` fix resolves Supabase plans with zero error toast), `/help`, `/auth`, `/forgot-password`, `/refund-policy`.
- Security headers check (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).

## Stage 12D — Production Deployment & Instant Rollback

Only after all 20 Launch Gates (`LAUNCH-GATE-STATUS.md`) pass:
```powershell
npx vercel --prod
```
**Emergency Rollback (< 60s):**
1. Open Vercel Dashboard -> Project -> **Deployments**.
2. Select previous verified immutable deployment -> **Promote to Production / Instant Rollback**.
3. Never rewrite published Git history (`AGENTS.md` Lovable sync protection).
