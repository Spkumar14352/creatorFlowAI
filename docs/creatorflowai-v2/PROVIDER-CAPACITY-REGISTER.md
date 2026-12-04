# CreatorFlowAI V2 — Provider Capacity & Circuit Breaker Register

**Code Reference:** [`infrastructure-scaling.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/infrastructure-scaling.ts) (`PROVIDER_CAPACITY_REGISTER`)

| Provider | Primary Role | Observed Local Status (2026-12-03/04) | Circuit State & Fallback Policy (`strictNoSilentCostEscalation: true`) |
|---|---|---|---|
| OpenRouter | Multilingual scripts & prompts | Funded (`$9.40`); `google/gemini-2.5-flash` slug returned HTTP 404 | `closed` (degrade only to equal-or-lower-cost verified model or local mock; never silently upsell) |
| fal.ai | Images & video clips | `.env.local` `FAL_KEY` (`len=41`, no `:`) returned HTTP 401 | `open` until valid owner `FAL_KEY` supplied; local free/mock flows remain operational |
| ElevenLabs | Optional neural voice dubs | Unconfigured locally | `half_open` — falls back cleanly to local FFmpeg preview without unauthorized charges |
| FFmpeg CPU Pool | Local/Worker render composition | Verified locally (`ffmpeg-static` + `ffprobe`) | `closed` — `$0` external API cost; queue backpressure protects host CPU |
| Supabase | Postgres DB, Auth, RLS, Storage | Active (`7` active public `pricing_plans` verified) | `closed` — jittered retries on reads, strict idempotency on mutations |
| Razorpay | INR checkout & webhooks | Test/Live keys empty in `.env.local` | `open` — payment verification rejects unverified/missing HMAC webhook signatures |
