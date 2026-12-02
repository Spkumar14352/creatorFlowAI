# CreatorFlowAI V2 — Native Engine Architecture (Phase 06 Update)

Updated unified architecture across all Phase 03–06 modules in `src/lib/production/`:

1. **Hardware & Registry Layer:** `hardware-profiler.server.ts`, `model-manager.ts`, `engine-registry.ts`, `native-runtime.functions.ts`
2. **Router & FinOps Layer:** `engine-router.ts` (`routeWithRuntimeTelemetry` + commercial license guard), `cost-estimator.ts`, `benchmark-cost.ts`, `credit-integrity.ts`
3. **Controlled Execution Layer:** `native-worker.server.ts`, `workers/native-worker.mjs`, `workers/python-ai-worker/worker.py`, `job-queue.ts`, `workflow-orchestrator.ts`
4. **Native Engine Adapters:**
   - Language & Research: `flow-writer-ollama.server.ts`, `flow-translate.ts` / `.server.ts`, `flow-research.ts`
   - Audio & Subtitles: `flow-voice.ts`, `flow-audio.server.ts`, `flow-subtitle.ts`, `flow-subtitle-stt.server.ts`
   - Visuals & Video: `flow-image.ts`, `flow-character.ts`, `flow-motion.ts`, `flow-editor.ts`, `flow-render.server.ts`, `flow-graphics.ts`

For per-engine details see dedicated docs (`FLOWWRITER-ARCHITECTURE.md` through `FLOWMOTION-ARCHITECTURE.md`) and `ENGINE-CAPABILITY-MATRIX.md`.
