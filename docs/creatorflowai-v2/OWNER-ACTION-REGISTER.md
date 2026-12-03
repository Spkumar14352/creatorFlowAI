# CreatorFlowAI V2 — Consolidated Owner Action Register (Pre-Stage 12C to 12F)

> Stages 12A and 12B stopped strictly at **`INR 0 / $0` additional spend**. Every external or paid boundary below requires explicit owner execution or approval.

| Priority | Action ID | Stage Gate | Exact Action Required by Owner | Why Required |
|---|---|---|---|---|
| **P0** | `OWN-01` | Stage 12B | Install/run `npx vercel login` and `npx vercel link` inside `d:\Work\Non-Project\APP\creatorFlowAI` | Local `.vercel/project.json` and global `vercel` CLI are not linked yet |
| **P0** | `OWN-02` | Stage 12B | Populate Vercel **Preview** & **Production** Env Vars (`VITE_SUPABASE_*` + server-only `SUPABASE_SERVICE_ROLE_KEY`, `PUBLISH_CRON_SECRET`, `OPENROUTER_API_KEY`, `FAL_KEY`, `RAZORPAY_*`) | Prevents `DEF-11` server env errors & powers Auth/Billing/AI routes |
| **P0** | `OWN-03` | Stage 12C | Take manual `pg_dump` backup in Supabase, then approve applying `20261202000100..0400` migrations (`DEF-07`) | Activates Phases 03–09 tables, strict RLS & append-only audit triggers in live DB |
| **P0** | `OWN-04` | Stage 12C | Approve executing Stage 12C Preview Deploy (`npx vercel`) & testing `/pricing`, `/auth`, `/help` live | Confirms `DEF-11` & `DEF-12` fixes on real Vercel serverless runtime |
| **P1** | `OWN-05` | Stage 12C | Approve Capped Real-API Smoke Test (`<= $1.00 / ₹85` hard ceiling) | Verifies live OpenRouter, `fal.ai`, ElevenLabs-via-fal, Pixabay & Razorpay Test Mode |
| **P1** | `OWN-06` | Stage 12D | Provision external Node + FFmpeg 9 Render Worker (`RENDER_WORKER_URL`, `RENDER_WORKER_TOKEN`) (`DEF-06`) | Mandatory outside Vercel serverless limits for >10s 1080p MP4 renders |
| **P1** | `OWN-07` | Stage 12D | Configure Supabase Auth **Custom SMTP** + **Redirect URLs** (`/auth-callback`, `/reset-password`) & **Google OAuth** origins | Enables reliable signup verification emails & password recovery links |
| **P1** | `OWN-08` | Stage 12D | Approve Legal Policies (`/terms`, `/privacy`, `/refund-policy`) & enter business GSTIN/SAC invoice details | Required compliance before charging public commercial customers |
| **P1** | `OWN-09` | Stage 12D | Review Supabase Pro PITR backups & Vercel Commercial plan before **Stage 12D Prod Deploy (`npx vercel --prod`)** | Data loss & SLA protection |
| **P2** | `OWN-10` | Stage 12E/12F | Provide 3–5 Private Beta emails (12E); complete Razorpay Live KYC & switch `rzp_live_*` keys ONLY for Stage 12F | Controlled risk-free rollout |
