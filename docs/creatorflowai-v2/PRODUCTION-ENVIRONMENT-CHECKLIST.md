# CreatorFlowAI V2 — Production & Preview Environment Checklist (Stage 12B)

> Never store secret values in git, documentation, or screenshots. Never prefix server secrets (`SUPABASE_SERVICE_ROLE_KEY`, `OPENROUTER_API_KEY`, `FAL_KEY`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`, `PUBLISH_CRON_SECRET`, `RENDER_WORKER_TOKEN`) with `VITE_`.

## 1. Vercel Project Settings -> Environment Variables Matrix

| Variable | Exposure | Preview Value Source | Production Value Source | Mandatory? |
|---|---|---|---|---|
| `VITE_SUPABASE_URL` | Public (Client Build) | Same Supabase URL (or staging project URL) | `https://xjqbhktzhhivbpgnqwgm.supabase.co` | **Yes** |
| `VITE_SUPABASE_PROJECT_ID` | Public (Client Build) | Matching project ref | `xjqbhktzhhivbpgnqwgm` | **Yes** |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Public (Client Build) | Matching publishable/`anon` key | Production publishable/`anon` key | **Yes** |
| `SUPABASE_URL` | Server-Only | Same as `VITE_SUPABASE_URL` | Same as `VITE_SUPABASE_URL` | **Yes** |
| `SUPABASE_PUBLISHABLE_KEY` | Server-Only | Same as `VITE_SUPABASE_PUBLISHABLE_KEY` | Same as `VITE_SUPABASE_PUBLISHABLE_KEY` | **Yes** |
| `SUPABASE_SERVICE_ROLE_KEY` | **Server-Only Secret** | Staging/Dev `service_role` key | Production `service_role` key | **Yes** |
| `OPENROUTER_API_KEY` | **Server-Only Secret** | Test/Capped OpenRouter key | Budget-capped OpenRouter key | **Yes** |
| `FAL_KEY` | **Server-Only Secret** | `fal.ai` Test/Capped key | Budget-capped `fal.ai` key | **Yes** |
| `RAZORPAY_KEY_ID` | Server / Public Key ID | **Test Mode Key ID (`rzp_test_*`)** | **Test until Stage 12F** -> Live (`rzp_live_*`) | **Yes** |
| `RAZORPAY_KEY_SECRET` | **Server-Only Secret** | Test Mode Secret | Live Secret (Stage 12F only) | **Yes** |
| `RAZORPAY_WEBHOOK_SECRET` | **Server-Only Secret** | Staging Webhook Secret | Production Webhook Secret | **Yes** |
| `PUBLISH_CRON_SECRET` | **Server-Only Secret** | `>=32` char random hex | Separate `>=32` char random hex | **Yes** |
| `APP_URL` | Server | Vercel Preview URL | `https://creator-flow-ai-lake.vercel.app` (or custom domain) | **Yes** |
| `PIXABAY_API_KEY` | **Server-Only Secret** | `.env.local` key | Production Pixabay key | Optional |
| `RENDER_WORKER_URL` | Server | Staging Render Worker HTTPS URL | Production Render Worker HTTPS URL | **Yes for Video Prod** |
| `RENDER_WORKER_TOKEN` | **Server-Only Secret** | Staging worker Bearer token | Production worker Bearer token | **Yes for Video Prod** |
| `USE_MOCK_AI` | Server Flag | `"true"` for `$0` preview UI tests, else unset | **MUST BE `"false"` / UNSET** | Strict Guard |
| `NATIVE_AI_WORKER_URL` | Deferred | **UNSET** | **DO NOT SET TO LOCALHOST** | Deferred |

## 2. Deployment Hygiene & Supabase Auth Pre-Flight

- [x] `.vercelignore` added locally excluding `.env.local`, `.local-artifacts/`, `docs/`, `tests/`, `scripts/`, `design-references/`, `*.log`, `*.bak`.
- [ ] Run `npx vercel login` + `npx vercel link` locally (not yet executed; awaits owner approval).
- [ ] Configure Supabase **Authentication -> URL Configuration -> Redirect URLs** with:
  - `https://<preview-url>/auth-callback`, `https://<preview-url>/reset-password`, `https://*.vercel.app`
  - `https://creator-flow-ai-lake.vercel.app/auth-callback`, `https://creator-flow-ai-lake.vercel.app/reset-password`
  - Production custom domain callbacks (when DNS active).
- [ ] Configure Google OAuth Authorized Origins & Redirect URI (`https://xjqbhktzhhivbpgnqwgm.supabase.co/auth/v1/callback`).
- [ ] Configure Supabase Custom SMTP provider before opening public account registration.
