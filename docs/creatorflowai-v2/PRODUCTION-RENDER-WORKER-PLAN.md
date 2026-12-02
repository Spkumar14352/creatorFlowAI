# CreatorFlowAI V2 — Production Render Worker Plan (Vercel-Compatible)

**Verified Local Engine:** `src/lib/production/flow-render.server.ts` + FFmpeg 9.0 + FFprobe (`53,114` B H.264/AAC verified in Phase 08)

## Production Worker Requirements for Vercel Hosting
1. **Why Offload Is Mandatory:** Vercel serverless/edge functions have execution duration ceilings and ephemeral `/tmp` limits unsuitable for multi-minute 1080p MP4 renders, LUFS audio mixing, and >100 MB bulk ZIP assembly.
2. **Production Architecture (`RENDER_WORKER_URL` + `RENDER_WORKER_TOKEN`):** Deploy a stateless Node + FFmpeg 9 container worker (e.g., Cloud Run / Fly.io / VPS) polling Supabase `render_jobs` or accepting signed worker requests over HTTPS.
3. **Host Independence:** Vercel deployments must NEVER reference developer `127.0.0.1` ports; no paid cloud render cluster was provisioned in Phase 08 (`INR 0` spend).
