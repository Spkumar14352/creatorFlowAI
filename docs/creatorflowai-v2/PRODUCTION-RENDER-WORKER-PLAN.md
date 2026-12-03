# CreatorFlowAI V2 — Production Render Worker Plan (Vercel-Compatible, Stage 12B)

**Verified Local Engine:** `src/lib/production/flow-render.server.ts` + FFmpeg 9.0 + FFprobe (tested cleanly across Phase 08 & Phase 10 `12` media artifacts at `INR 0`)  
**Current Infrastructure Status (`DEF-06`):** **Local Only — External Cloud Render Worker NOT Yet Provisioned**

---

## 1. Why Offloading From Vercel Serverless Is Mandatory

- Vercel serverless/Nitro functions have execution duration ceilings (typically 10s–60s depending on plan) and limited ephemeral `/tmp` storage unsuitable for multi-scene 1080p H.264/AAC encoding, LUFS audio normalization, subtitle burn-in, and >100 MB bulk ZIP assembly.
- Vercel deployments must NEVER reference developer loopback ports (`127.0.0.1` / `localhost`).

## 2. Production Worker Architecture (`RENDER_WORKER_URL` + `RENDER_WORKER_TOKEN`)

1. **Container Runtime:** Stateless Node 22 + FFmpeg 9.0 Docker service hosted on **Google Cloud Run** (scale-to-zero `~$0–$8/mo` low volume), **Fly.io**, or a dedicated VPS (`2–4 vCPU`, `4 GB RAM`).
2. **Authentication & Transport Security:** HTTPS-only endpoint verified with constant-time Bearer `RENDER_WORKER_TOKEN` (`>=32` bytes), strict SSRF allowlisting against private IP ranges, and ephemeral scratch cleanup on completion.
3. **Storage Streaming:** Reads source stems/scenes via short-lived Supabase Storage signed URLs and uploads final FFprobe-verified `.mp4` artifacts directly back to Supabase private storage buckets before updating `generation_jobs`.
4. **Failure & Credit Safety:** Stale worker leases (`worker_lease_expires_at`) automatically reclaim expired jobs and refund reserved credits cleanly (`credits-guard.server.ts`).

## 3. Private Beta Fallback Option (Stage 12E Only)

If Stage 12C/12E starts before provisioning the external worker: disable long >10s FFmpeg MP4 renders for Vercel users (browser deterministic PNG/JPEG/SVG/PDF/ZIP/PCM-WAV studios remain 100% functional cleanly without `RENDER_WORKER_URL`).
