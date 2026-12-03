# CreatorFlowAI V2 — Production Infrastructure Register (Stage 12B)

**Last Audited:** 2026-12-03  
**Audit Method:** Direct local file/CLI inspection (`Get-ChildItem`, `vercel --version`, `.env`/`.env.local` key-name audit; secret values NEVER read or logged).

| Layer | Current Target / Identifier | Observed State | Required Owner Action |
|---|---|---|---|
| **Local Workspace** | `d:\Work\Non-Project\APP\creatorFlowAI` (`feature/creatorflowai-v2`) | Clean TanStack Start + Vite 8 + Nitro build (`5.52s`), `63/63` tests PASS | Commit local Stage 12A/12B changes locally; push only when approved |
| **GitHub Repository** | `https://github.com/Spkumar14352/creatorflowai-v2` | Remote exists from earlier phases; **NOT pushed** in Phase 12 (`INR 0` local stop) | Approve push or deploy directly from CLI after linking |
| **Vercel CLI & Project Link** | `https://creator-flow-ai-lake.vercel.app/` | `vercel --version` exited 1 (`not installed`); `.vercel/project.json` absent locally; live site still runs pre-fix code | Run `npx vercel login` & `npx vercel link` inside workspace; configure Vercel Env Vars |
| **Supabase Backend** | Project Ref `xjqbhktzhhivbpgnqwgm` (`https://xjqbhktzhhivbpgnqwgm.supabase.co`) | `.env` & `.env.local` keys present (`URL`, `PUBLISHABLE_KEY`, `SERVICE_ROLE_KEY`); baseline + Phases 03–09 SQL migrations authored locally | Apply `20261202000100..0400` when approved; verify PITR backup tier & custom SMTP |
| **Remote Render Worker** | `RENDER_WORKER_URL` / `RENDER_WORKER_TOKEN` | **Not Provisioned** (`FFmpeg 9.0` verified locally only) | Choose & provision Cloud Run / Fly.io / VPS Docker container before public video launch |
| **AI Providers (API-First)** | `OPENROUTER_API_KEY`, `FAL_KEY`, `PIXABAY_API_KEY` | Keys verified present in `.env.local` (NOT spent; `INR 0`) | Replicate keys into Vercel Server Env; approve `$1.00` Smoke Test |
| **Commercial Payments** | Razorpay (`RAZORPAY_KEY_ID`, `KEY_SECRET`, `WEBHOOK_SECRET`) | Keys verified present in `.env.local` (Test Mode only) | Replicate Test keys for Stage 12C Preview; obtain KYC/GST & Live keys only for Stage 12F |
| **Custom Domain & DNS** | Proposed: `creatorflowai.prodxstore.com` (fallback `creator-flow-ai-lake.vercel.app`) | Custom domain DNS unconfigured in local checks | Configure Vercel Domain DNS, TLS & Supabase Auth Redirect URLs when ready |
