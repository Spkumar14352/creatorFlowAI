# CreatorFlowAI V2 — Final Truthful Feature Availability Matrix

| Feature / Capability | Truthful Classification | Underlying Implementation / Evidence |
|---|---|---|
| Public Website, `/pricing` SSR & 7 Active Plans | **Integration verified** | Anonymous Supabase REST query + local Playwright multi-viewport QA |
| Auth, Onboarding, Recovery & Help Center | **Locally implemented and verified** | Route components + `phase11-public-experience.test.ts`; live custom SMTP awaits owner (`OWN-07`) |
| Script, Documentary, Storyboard & Image Studio Editors | **Locally implemented and verified** | Deterministic editing, content-hash invalidation, version restore (`phase04/studios.test.ts`) |
| FlowAudio, FlowSubtitle (EN/TE/HI), FlowThumbnail, FlowCarousel | **Locally implemented and verified** | Real pure PCM WAV, UTF-8 SRT/VTT/ASS, SVG/PNG canvas composition (`phase05-engines.test.ts`) |
| FlowRender (FFmpeg H.264/AAC Composition + FFprobe) | **Locally implemented and verified** | Real MP4 EN/TE/HI output verified via `ffprobe` (`phase18-platform-scale.test.ts`) |
| Remote Render Worker (`RENDER_WORKER_URL`) | **Awaiting infrastructure** | Token/contract ready (`infrastructure-scaling.ts`); remote container not provisioned yet (`DEF-06`) |
| OpenRouter Text Generation (`ai-provider.ts`) | **Configuration required** | Valid funded key locally (`$9.40`), but `google/gemini-2.5-flash` slug returned HTTP `404` on 2026-12-03 |
| fal.ai Image & Video APIs | **Configuration required** | Adapter implemented; local `.env.local` `FAL_KEY` (`len=41`, no `:`) returned HTTP `401` |
| Native Local GPU Inference (`FlowImage`, `FlowMotion`, `FlowVoice`) | **Deferred** | Weights intentionally not downloaded (`16–24GB VRAM` required); local ultrabook lacks GPU |
| Multi-Tenant Orgs, 12-Role RBAC, Client Portal (`/review/$token`), Shared Wallet | **Locally implemented and verified** | `phase17-enterprise.test.ts` + Playwright `/review/demo-client-a`; SQL `000800` draft awaits DB push |
| Fair Scheduler, Dry-Run Scaling, Storage Safety & Emergency Controls | **Locally implemented and verified** | `phase18-platform-scale.test.ts` (`94/94` PASS) + Screen 25 UI; SQL `000900` draft awaits DB push |
| Razorpay Live Checkout, Subscriptions & Webhooks | **Configuration required** | Code + HMAC verification ready; local keys empty; live KYC awaits Stage 12F |
| Automated Social OAuth Auto-Publishing | **Mock only / Configuration required** | Mock + approval gates verified (`phase15`); YouTube/Meta OAuth app review credentials pending owner |
