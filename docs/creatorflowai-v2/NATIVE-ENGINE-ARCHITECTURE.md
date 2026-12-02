# CreatorFlowAI V2 — Native & API-First Engine Architecture (Phase 06A)

1. **API-First Strategy Layer:** `src/lib/production/api-first-strategy.ts`, `src/lib/production/api-provider-audit.server.ts`
2. **Router & FinOps Layer:** `src/lib/production/engine-router.ts` (preserves `native`, `smart_hybrid`, `premium_api` modes; blocks unauthorized paid fallback; enforces `deferred_native` protection), `cost-estimator.ts`, `credit-integrity.ts`, `benchmark-cost.ts`
3. **Model & License Governance:** `src/lib/production/model-manager.ts` marks all 6 heavy open-weight models cleanly as `"Deferred — Future Native Infrastructure"` while preserving `checkModelLicensePermission`.
4. **Deterministic Engines (Active Without External AI):** `flow-editor.ts`, `flow-render.server.ts`, `flow-audio.server.ts`, `flow-subtitle.ts`, `flow-graphics.ts`, `flow-automation-v2.ts`, `content-series-engine.ts`.
5. **External API Production Adapters:** OpenRouter (`ai-provider.ts`), fal.ai (`fal.server.ts`, `/api/generate-image`, `/api/generate-video-clip`, `/api/tts`), optional Pixabay & YouTube Research.
