# CreatorFlowAI V2 — Distributed Worker Architecture & Contracts

**Code Reference:** [`infrastructure-scaling.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/infrastructure-scaling.ts) (`createDistributedWorkerRegistry`, `verifyWorkerScopeToken`, `validateSignedArtifactTransfer`)  
**Draft SQL:** [`20261202000900_phase18_scaling_indexes_workers.sql`](file:///d:/Work/Non-Project/APP/creatorFlowAI/supabase/migrations/20261202000900_phase18_scaling_indexes_workers.sql) (`production_workers`)

## 1. Worker Specializations
- `ffmpeg_cpu_render` — Video composition, audio muxing, subtitle burn-in, thumbnails (stateless CPU container).
- `ai_api_orchestrator` — Multi-step external LLM / image / voice API dispatch & polling.
- `transcription_audio` — Subtitle alignment & speech-to-text workloads.
- `social_publish_webhook` — Signed post delivery after explicit human approval verification.
- `gpu_native_ai` — Deferred future GPU runtime for FLUX / Wan / Indic Parler-TTS weights.

## 2. Security & Least-Privilege Boundaries
- **Scoped Token Enforcement:** `issueScopedToken` & `verifyWorkerScopeToken` explicitly block any token carrying `admin:*` or `wallet:mutate` privileges. Tokens are bound to a single `workerId`, expiry timestamp, and minimum capability scope (`job:claim`, `artifact:upload_scoped`).
- **Signed Artifact Integrity:** `validateSignedArtifactTransfer` rejects disallowed MIME types, empty or >500 MB uploads, and SHA-256 hash mismatches before registration.
- **Stale Worker Reclaim:** `reclaimOfflineWorkers` marks nodes offline when `nowMs - lastHeartbeatMs > heartbeatTimeoutMs`, pairing with `reclaimExpiredLeases` so crashed workers do not strand queued jobs.
