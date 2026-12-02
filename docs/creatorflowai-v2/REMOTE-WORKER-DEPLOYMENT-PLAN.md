# CreatorFlowAI V2 — Remote Worker & Vercel Rendering Strategy (Phase 06A Update)

1. **Vercel Web Runtime (`src/server.ts` + API Routes):**
   - Runs authentication (`requireSupabaseAuth`), `PlanGate`, cost estimation, credit reservation (`reserve_credits`), synchronous short API calls (`OpenRouter`, `fal.ai` image/TTS submit), and async polling (`/api/video-clip-status`).
   - Does **NOT** bundle AI weights or call developer `127.0.0.1` addresses.
2. **Video Rendering Offload Strategy (`RENDER_WORKER_URL` + `RENDER_WORKER_TOKEN`):**
   - Because Vercel serverless functions have execution time and ephemeral disk ceilings unsuitable for multi-scene 1080p H.264/AAC FFmpeg composition (`FlowRender` / `/api/transcode-video`), production deployments require an isolated HTTP container/worker (e.g., Cloud Run / Fly.io / VPS running FFmpeg 9.0 + `libass`) authenticated by bearer token (`>=16` chars).
   - Local development continues using local CPU FFmpeg 9.0 seamlessly (`Native processing available`).
3. **Future GPU Inference Workers:**
   - Reserved strictly for post-API-first scaling (`Qwen 2.5 7B`, `Indic Parler-TTS`, `FLUX.1-schnell`, `Wan 2.2`); **0 paid remote servers provisioned in Phase 06A (`INR 0` spend)**.
