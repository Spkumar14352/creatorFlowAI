# CreatorFlowAI V2 — Production Rendering Infrastructure Deployment Plan (§16)

> **Launch Classification:** **COMMERCIAL LAUNCH BLOCKER FOR FULL VIDEO PRODUCTION** until an external worker is provisioned (`RENDER_WORKER_URL`). Local personal PC execution is strictly unsuitable for production SaaS availability.

## 1. Current State Verified in Codebase
- `FlowRender` (`flow-render.server.ts`) and `/api/transcode-video` (`transcode.server.ts`) run FFmpeg locally via `ffmpeg-static` child processes (`renderTimelineComposition`, `renderFlowEditorComposition`).
- **Why Standard Vercel Serverless Functions Cannot Run Full Video Exports:** Standard Serverless timeouts and ephemeral memory/tmp bounds terminate multi-scene `libx264` composition or >100 MB bulk asset packaging (`evaluateApiFirstEngineAvailability` flags `FlowRender` accordingly when `RENDER_WORKER_URL` is absent).

## 2. Option Comparison for Production Deployment
| Option | Compatibility with Current Stack | Cost Model & Estimate (Directional) | Resource & Scaling | Security & Ops Fit | Recommendation |
|---|---|---|---|---|---|
| **Option A — Dedicated Container CPU Worker (Fly.io / Cloud Run / Render.com / Hetzner VPS + Docker)** | **100% Compatible** — runs exact existing `flow-render.server.ts` + `ffmpeg-static`/`ffprobe` Node service behind signed Bearer auth (`RENDER_WORKER_TOKEN`) | Fixed VM/Container (`~$10–$30/mo` VPS/Fly 2–4 vCPU; `~$0.002–$0.01/render` amortized) | Sustained CPU, local `/tmp` scratch, concurrent job worker leases, cancellable PIDs | Private HTTPS webhook/signed Supabase Storage upload/download; IP/token allowlisted | **RECOMMENDED FOR LAUNCH** |
| **Option B — Managed Cloud Rendering API (e.g., Shotstack / Creatomate)** | Requires new JSON-to-vendor adapter mapping | Usage-based (`~$0.05–$0.20+` per rendered minute) | Auto-scales cleanly; no VM maintenance | High marginal COGS risk against Creator `$19/mo` margins | Optional backup |
| **Option C — Vercel Functions Only** | Incompatible for real multi-scene HD MP4 renders | Included in Vercel Pro | Function max duration & RAM exhaustion on complex FFmpeg graphs | Unreliable timeouts & corrupted partial renders | **REJECTED for heavy video** |
| **Option D — Browser WASM/Canvas Capture Only** | Existing fallback (`transcode-video.ts`) | `$0` server CPU | Throttled by mobile RAM/tab sleep; fragile on mobile Safari | Acceptable only for lightweight single-slide graphics PNG/JPEG exports | **Keep for Graphics Only** |

## 3. Target Durable Worker Contract
1. Supabase `generation_jobs` acts as durable job queue (`queued` -> `claimed` with `worker_lease_expires_at` heartbeat -> `rendering` -> `uploading` -> `completed` / `failed`).
2. Worker pulls media strictly via short-lived signed Supabase Storage URLs, validates output via `probeMediaFile`, uploads final MP4 to private `renders` bucket, and updates job record with server credentials.
