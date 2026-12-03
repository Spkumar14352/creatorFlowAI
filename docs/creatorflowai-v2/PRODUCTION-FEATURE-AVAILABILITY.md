# CreatorFlowAI V2 — Production Feature Availability Matrix (§32)

| Feature / Studio | Classification | Rationale / Current Constraint |
|---|---|---|
| **Timeline Editor (`FlowEditor`) & Non-Destructive Projects** | **Operational and Verified** | Local state/persistence, undo/redo, scene split/trim, Raw Visual Master workflows tested & passing |
| **Thumbnail & Carousel Graphics (`FlowGraphics` SVG/PNG/JPG/PDF/ZIP)** | **Operational and Verified** | Deterministic rendering verified (Artifacts 08–11 + ZIP package) with heuristic readability disclaimer |
| **Subtitle Editor (`SRT` / `VTT` / `ASS`)** | **Operational and Verified** | EN/TE/HI Unicode editing & overlap fixer verified |
| **Full HD MP4 Composition (`FlowRender`)** | **Awaiting Production Infrastructure (Local Verified)** | FFmpeg/FFprobe works locally (Artifacts 01–03), but SaaS Vercel launch requires provisioning `RENDER_WORKER_URL` |
| **Script / Research Text AI (`OpenRouter`), Cloud Image (`flux/schnell`, `nano-banana`), Video Clips, Multilingual TTS (`ElevenLabs`)** | **Awaiting Paid Smoke-Test Approval** | Adapters implemented & keys present in `.env.local`; held at `INR 0` until Smoke Test A–E budget (`max $1.00`) is approved |
| **Razorpay Pack & Plan Checkout / Webhooks** | **Available with Limitations (Offline Verified)** | Server quote, HMAC-SHA256, and double-grant defense verified locally; live Test-Mode checkout awaits staging test |
| **Credits Wallet, Spend Breakers & Admin FinOps/RBAC** | **Operational (DB Migration Pending Apply)** | Engines verified; apply SQL migrations `000100..000400` in Supabase to activate DB triggers/audit table |
| **Social Publishing (`YouTube`, `Instagram`, `Facebook`, `LinkedIn`) & Comment Automation** | **Mock Only / Awaiting Platform Approval** | Exact-version approval & idempotency work in mock mode; real OAuth publishing & Meta/Google App Reviews pending |
| **Analytics Dashboard** | **Mock / Sample & Internal FinOps Only** | Live platform metrics return `unavailable` cleanly until official social tokens are verified |
| **Automated Audio Speech-to-Text (`STT`)** | **Configuration Required / Unavailable** | `STT_PROVIDER` unset; manual SRT/VTT import/editing active |
| **Local Heavy Open-Weight Models (6 weights)** | **Deferred** | Deferred per Phase 06A Owner Decision (`Deferred — Future Native Infrastructure`) |
| **Marketplace (`/marketplace`)** | **Disabled / Hidden** | Preserved intentionally hidden behind `HIDDEN_PATHS` |
| **Public Site (`/`), Features (`/features`), Pricing (`/pricing`), Help Center (`/help`), Auth & Recovery (`/auth`, `/forgot-password`, `/reset-password`), Legal (`/terms`, `/privacy`, `/refund-policy`), Onboarding (`/onboarding`)** | **Operational and Verified (Staging Emails & Owner Legal Review Pending)** | Screens 26–33 built, unit tested (`60/60`), & verified on `localhost:8081`; custom SMTP templates & owner legal/entity sign-off pending prior to launch |
