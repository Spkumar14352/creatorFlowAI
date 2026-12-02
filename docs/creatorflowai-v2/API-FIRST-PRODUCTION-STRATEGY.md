# CreatorFlowAI V2 — Phase 06A: API-First Production Strategy & Native-Ready Architecture

**Date:** 2026-12-02  
**Owner Decision:** Defer local open-weight AI model installations (**Deferred — Future Native Infrastructure**). Operate **API-first, native-ready, cost-controlled, and Vercel-compatible** using existing configured external APIs (`OpenRouter` + `fal.ai`) alongside CreatorFlowAI's deterministic media engines (`FlowEditor`, `FlowRender`, `FlowAudio`, `FlowThumbnail`, `FlowCarousel`, deterministic `FlowSubtitle`, `FlowAutomation`).

## 1. Strategic Architecture
```text
Creator Studios (Screens 01–19, 23)
  ├── Deterministic Zero-Spend Path ──▶ FlowEditor, FlowAudio, FlowThumbnail, FlowCarousel, FlowSubtitle editing, FlowAutomation
  ├── Configured API-First Inference ─▶ OpenRouter (FlowWriter, FlowResearch, FlowTranslate)
  │                                  └─ fal.ai (FlowImage, FlowMotion, FlowCharacter, FlowVoice EN/TE/HI)
  └── Deferred Native Worker Interface ─▶ Preserved cleanly via EngineRouter & ModelManager (status: Deferred — Future Native Infrastructure)
```

## 2. Controlled Paid API Smoke-Test Proposal (Requires Owner Approval Before Running)
- **Automated CI / Development Tests:** Strictly `INR 0` via mocked fetch/provider adapters (`tests/phase06/phase06a-api-first.test.ts` + `scripts/run-phase07-tests.mjs`).
- **Optional Live Smoke Verification (Estimated Total Cost: ~$0.08–$0.15 / ₹7–₹13):**
  1. OpenRouter `google/gemini-2.5-flash`: 1 short JSON script prompt (~1k tokens) — est. `<$0.002`.
  2. fal.ai `fal-ai/flux/schnell`: 1 image (1024x1024) — est. `~$0.003–$0.015`.
  3. fal.ai `fal-ai/elevenlabs/tts/turbo-v2.5`: 1 short English/Telugu sample (<150 chars) — est. `~$0.02`.
  4. fal.ai `bytedance/seedance-2.0/fast/text-to-video`: Optional 5s clip only if explicitly approved (`~$1.21`).
- **Status:** NOT executed without explicit owner authorization (`INR 0` spent).

## 3. Triggers for Future Native AI Migration
1. Monthly external OpenRouter + `fal.ai` spend sustains above break-even dedicated GPU lease threshold (~₹25,000–₹40,000/month).
2. Sufficient queued volume (`>= 40–60%` continuous GPU worker utilization) across image/TTS/video workloads.
3. Proven license clearance (`Apache 2.0` / `MIT`) + measurable quality parity in EN/TE/HI benchmarks.
4. Vercel-safe isolated HTTPS compute workers provisioned (`assertSafeRemoteWorkerConfig`), never pointing production to developer `localhost`.
