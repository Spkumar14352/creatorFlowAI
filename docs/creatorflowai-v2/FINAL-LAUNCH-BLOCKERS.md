# CreatorFlowAI V2 — Final Consolidated Launch Blockers Register

All blockers below remain explicitly open for owner execution/approval — Phase 18 honored strict `INR 0 / $0` local boundaries.

| Blocker ID | Severity | Description | Required Owner Resolution |
|---|---|---|---|
| **BLK-01 (`DEF-06`)** | Critical | Long (>10s) 1080p FFmpeg video exports exceed Vercel serverless runtime limits | Provision external Node + FFmpeg worker (`RENDER_WORKER_URL`, `RENDER_WORKER_TOKEN`) |
| **BLK-02 (`DEF-07`)** | Critical | Draft migrations `20261202000100..20261202000900` exist locally only; `supabase`/Docker CLI absent locally | Take Supabase `pg_dump` backup, test in staging, apply migrations cleanly |
| **BLK-03 (`DEF-13`)** | High | Local `.env.local` `FAL_KEY` returned `HTTP 401`; `google/gemini-2.5-flash` slug returned `404` on OpenRouter | Rotate valid `FAL_KEY` (`id:secret`), select verified OpenRouter model slug, optionally approve `prop_live_bmk_2026_12_rev2` |
| **BLK-04 (`OWN-01/02`)** | High | Repo not linked to `.vercel/project.json`; live Vercel preview/prod env vars & server secrets not pushed since commit `60f13b2`/Phase 18 | Link Vercel (`npx vercel link`), set server/public env vars, run preview deployment |
| **BLK-05 (`OWN-07/10`)** | High | `RAZORPAY_*`, `PIXABAY_API_KEY`, custom Supabase SMTP, & OAuth credentials empty locally | Populate credentials, configure custom Auth SMTP & redirect URLs (`/auth-callback`, `/reset-password`), keep Razorpay test mode until Stage 12F |
| **BLK-06** | Medium | Offline sandbox blocked live online `npm audit` and hosted `creator-flow-ai-lake.vercel.app` Playwright verification after Phase 18 edits | Run `npm audit --omit=dev` locally with network access and re-run Playwright against staging URL |
