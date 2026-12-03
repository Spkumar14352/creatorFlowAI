# CreatorFlowAI V2 — Native Engine Readiness & Infrastructure Guardrails (Phase 16)

**Last Updated:** 2026-12-03  
**Current Execution Posture:** **API-First + Local Deterministic CPU — Native AI Weights Strictly Deferred (`0` Downloads)**  
**Source Modules:** [`src/lib/production/model-intelligence.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/model-intelligence.ts), [`src/lib/production/model-benchmarking.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/model-benchmarking.ts), [`src/lib/production/benchmark-cost.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/benchmark-cost.ts)

## 1. Deferred Native Weights Verification
Consistent with Phase 06A owner decisions and Phase 16 scope limits:
- **Zero local weights downloaded or installed** (`Qwen 2.5 1.5B/7B`, `Faster Whisper Small`, `Indic Parler-TTS`, `FLUX.1 Schnell`, `Wan 2.2 TI2V 5B` all remain tagged `"Deferred native inference"` in `buildAiModelIntelligenceRegistry()`).
- **Zero GPU rental or hardware spend incurred** (`INR 0 / $0`).

## 2. Licensing & Security Readiness Requirements Before Any Future Native Rollout
1. **Commercial Weight Audit:** Exclude non-commercial weight licenses (`FLUX.1-dev`, `Qwen-3B` non-commercial checkpoints) and verify Apache-2.0 / commercial-permissive provenance before containerizing workers.
2. **Remote Worker Security Boundary (Off-Vercel):** Any future Stage 2–6 native inference worker must reside off-Vercel behind authenticated signed requests (`RENDER_WORKER_URL` / `RENDER_WORKER_TOKEN` pattern), enforce private-IP/SSRF guards, isolate tenant job payloads, and store output artifacts only in scoped workspaces (`scoped_asset_reuse_cache` RLS `auth.uid() = user_id`).
3. **Cold-Start & Fallback Readiness:** Container pulls on remote GPU nodes (`15–45s` estimated under Option C) require explicit job queue lease timeouts and must never silently fail over to unbudgeted cloud APIs.
