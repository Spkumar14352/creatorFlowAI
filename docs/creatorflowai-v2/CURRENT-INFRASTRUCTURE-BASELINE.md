# CreatorFlowAI V2 — Current Infrastructure Baseline (Phase 18)

**Last Verified:** 2026-12-04 (`feature/creatorflowai-v2`)  
**Code Reference:** [`infrastructure-scaling.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/infrastructure-scaling.ts) (`CURRENT_INFRASTRUCTURE_BASELINE`)

## 1. Baseline Components & Truthful Local State

| Layer | Current Component / Provider | Verified Status | Bottleneck at Commercial Scale |
|---|---|---|---|
| Web & SSR Frontend + API Routes | TanStack Start / React 19 + Nitro (auto-detecting Vercel on Vercel deploys) | Locally implemented and verified (`vite build` exit `0`) | Vercel serverless timeout & memory limits block long synchronous media encodes |
| Database & Auth | Supabase PostgreSQL + RLS + Supabase Auth | Integration verified (`7` active public `pricing_plans`) | High-volume tables (`generation_jobs`, `credit_ledger`, `usage_metering_records`) require Phase 18 composite indexes (`000900`) |
| Background Queue & Scheduler | `ProductionJobQueue` + Phase 18 Fair Multi-Tenant Scheduler + `/api/cron/*` | Locally implemented and verified | In-memory queue state resets across serverless restarts until persistent worker table (`production_workers`) is applied |
| CPU Media Rendering | Local `ffmpeg-static` + `ffprobe` (`flow-render.server.ts`, `flow-render-storyboard.server.ts`) & remote worker contract | Locally implemented and verified | Single-node CPU saturates on concurrent 1080p renders without dedicated remote worker (`RENDER_WORKER_URL`) |
| External AI Providers | OpenRouter + fal.ai + ElevenLabs + Pixabay + Engine Router | Configuration required | OpenRouter funded (`$9.40`), `google/gemini-2.5-flash` slug 404 on Dec 3, local `FAL_KEY` HTTP 401, empty `RAZORPAY_*` & `PIXABAY_API_KEY` |
| Native GPU Models | Mock adapters locally; FlowImage / FlowMotion / FlowVoice / FlowWriter contracts | Deferred (`$0` Phase 18 spend) | Zero local CUDA GPU; heavy weights (16–24GB VRAM) intentionally withheld |
| Object Storage & CDN | Supabase Storage signed URLs + Phase 18 dry-run lifecycle | Locally implemented and verified | Requires retention separation (`failed_temp` / unreferenced drafts vs protected uploads) and future R2 CDN at 500GB+/mo egress |
| Observability & Emergency Switches | `ErrorIntelligence`, `OpsAlertEngine`, `createEmergencyOperationsController` | Locally implemented and verified | Needs live Supabase persistence (`platform_emergency_controls`, `ops_alert_events`) via migration push |

## 2. Immediate Critical Code Repair Completed in Phase 18
- Repaired pre-existing React Hook violation in [`billing.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/routes/_authenticated/billing.tsx#L25-L42) (`BillingErrorBoundary` extracted from inline anonymous `errorComponent`).
