# CreatorFlowAI V2 — Remote Worker & Vercel Architecture Plan (§22)

1. **Web Hosting (Vercel):** Hosts Vite + TanStack Start SSR (`src/server.ts`), auth (`requireSupabaseAuth`), `PlanGate`, credit ledger (`reserve_credits` / `finalize_credits`), and enqueues async jobs into Postgres (`public.generation_jobs`). Never loads local AI models or calls developer `127.0.0.1`!
2. **Database & Storage (Supabase):** Stores project records, durable job queue leases (`lease_owner`, `lease_expires_at`), and private signed media storage objects.
3. **Separate Stateless Compute Workers:**
   - **CPU Worker (Cloud Run / Fly.io):** Node + FFmpeg 9 + `faster-whisper` small int8 for `FlowRender`, `FlowAudio`, and CPU STT.
   - **GPU Worker (L4 24GB / A100 40GB):** Python worker running verified Apache 2.0 weights (`Qwen2.5-7B/14B`, `Indic Parler-TTS`, `FLUX.1-schnell`, `Wan2.2`) polling jobs via authenticated outbound HTTPS worker requests (`assertSafeRemoteWorkerConfig` bearer token >=16 chars).
4. **Phase 06 Provisioning Status:** Architecture & contracts built; **0 remote cloud workers provisioned (`INR 0` spend)**.
