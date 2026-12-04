# CreatorFlowAI V2 — Environment Variable Register (§22)

> **Security Rule:** Values are NEVER logged. Presence below reflects exact key-name audit of gitignored `.env.local` on 2026-12-02 and source consumers verified in `src/`.

| Variable Name | Purpose & Actual Consumer(s) | Visibility | Required / Optional | `.env.local` Status | Vercel Production Requirement |
|---|---|---|---|---|---|
| `VITE_SUPABASE_URL` | Browser Supabase client (`src/integrations/supabase/client.ts`) | **Public (`VITE_`)** | Required | **Present** | Set in Vercel Env Vars |
| `VITE_SUPABASE_PROJECT_ID` | Supabase project identifier | **Public (`VITE_`)** | Required | **Present** | Set in Vercel Env Vars |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | Browser `anon`/publishable key (`client.ts`) | **Public (`VITE_`)** | Required | **Present** | Set in Vercel Env Vars |
| `SUPABASE_URL` | Server Supabase URL (`client.server.ts`, `auth-middleware.ts`) | **Server-Only** | Required | **Present** | Set in Vercel Server Env |
| `SUPABASE_PUBLISHABLE_KEY` | Server auth client (`auth-middleware.ts`, `route-auth.server.ts`) | **Server-Only** | Required | **Present** | Set in Vercel Server Env |
| `SUPABASE_SERVICE_ROLE_KEY` | Privileged RPCs, webhooks, admin mutations (`client.server.ts`, `admin-actions.functions.ts`) | **Server-Only Secret** | **Required** | **Present** | **Required** in Vercel Server Env |
| `SUPABASE_SECRET_KEY` | Optional fallback (`sb_secret_*`) in `client.server.ts` | **Server-Only Secret** | Optional | Absent (using Service Role) | Optional fallback |
| `OPENROUTER_API_KEY` | FlowWriter, FlowResearch, FlowTranslate, Publish Kit | **Server-Only Secret** | Required for AI text | **Present** | Required for Text AI |
| `AI_MODEL_MAP` | Optional JSON override map | **Server-Only** | Optional | Absent (defaults active) | Optional |
| `FAL_KEY` | FlowImage (`generate-image.ts`), FlowMotion (`generate-video-clip.ts`), FlowVoice (`tts.ts`) | **Server-Only Secret** | Required for cloud media AI | **Present (`len=41`, no `:`, returned `HTTP 401` on `2026-12-03`)** | Replace with valid `key_id:key_secret` key in `.env.local` & Vercel |
| `PIXABAY_API_KEY` | Royalty-free stock search | **Server-Only Secret** | Optional | **Empty/Placeholder (`len=2`)** | Optional |
| `RAZORPAY_KEY_ID` | Razorpay Checkout Key ID | Server/Public config | Required for billing | **Empty/Placeholder (`len=2` — DB settings fallback supported)** | Must use Test Mode (`rzp_test_*`) until Stage 12F |
| `RAZORPAY_KEY_SECRET` | Razorpay server orders & checkout HMAC verify (`razorpay.functions.ts`) | **Server-Only Secret** | Required for billing | **Empty/Placeholder (`len=2`)** | Required (Server-Only) |
| `RAZORPAY_WEBHOOK_SECRET` | Razorpay webhook HMAC verification (`/api/public/webhooks/razorpay`) | **Server-Only Secret** | Required for billing | **Empty/Placeholder (`len=2`)** | Required (Server-Only) |
| `PUBLISH_CRON_SECRET` | Authenticates `agents-scheduler.ts` & `publish-scheduled.ts` cron hooks (`timingSafeSecretMatch`) | **Server-Only Secret** | Required for Vercel crons | Absent (falls back to Supabase Vault RPC) | Configure `>= 16` chars in Vercel & Vault |
| `RENDER_WORKER_URL` / `RENDER_WORKER_TOKEN` | Off-serverless FlowRender FFmpeg worker (`flow-render.server.ts`) | **Server-Only** | **Required for Prod Video** | Absent (runs locally) | **Mandatory** before Prod Video Launch |
| `YOUTUBE_API_KEY` / `GEMINI_API_KEY` / `STT_PROVIDER` | Live YouTube discovery, direct Gemini, automated STT | **Server-Only** | Optional / Missing | Absent | Leave unset until configured |
| `NATIVE_AI_WORKER_URL` | Deferred local GPU node | **Server-Only** | Deferred (Phase 06A) | Absent | Do **NOT** point Vercel to localhost |
