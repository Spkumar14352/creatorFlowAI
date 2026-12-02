# CreatorFlowAI V2 — System Architecture (Phase 03 Foundation)

**Last Updated:** 2026-12-02  
**Branch:** `feature/creatorflowai-v2`

## 1. End-to-End Modular Request & Production Flow

CreatorFlowAI preserves its modular TanStack Start + React + Supabase + Server Functions architecture (no unnecessary microservices):

```text
CreatorFlowAI UI (Screens 01–04 & future 05–25)
  → Application Services (project-workspace.ts, engines/flow-writer.ts)
  → Authentication & Authorization (requireSupabaseAuth, PlanGate, HIDDEN_PATHS)
  → Production Workflow Service (src/lib/production/workflow-orchestrator.ts)
  → Intelligent Engine Router (src/lib/production/engine-router.ts)
  → Capability & Model Catalog (src/lib/production/model-catalog.ts + engine-registry.ts)
  → Cost Estimation Engine (src/lib/production/cost-estimator.ts + credit-costs.ts)
  → Atomic Credit Reservation (src/lib/production/credit-integrity.ts + reserve_credits RPC)
  → Durable Production Job Queue (src/lib/production/job-queue.ts + generation_jobs)
  → Native Worker (FlowRender FFmpeg CPU) / Mock Adapter / External Provider Wrapper
  → Output Validation & Probe (FFprobe + validateMediaAssetCandidate)
  → Private Media Asset Storage & Lineage (media-assets.ts + generated_assets)
  → Credit Settlement / Refund (finalize_credits / refund_credits_by_ledger)
  → Project & Dashboard Status Update
```

## 2. Clean Client vs. Server Boundary
- **Client-safe production modules (`src/lib/production/index.ts`)**: `contracts.ts`, `model-catalog.ts`, `engine-registry.ts`, `engine-router.ts`, `cost-estimator.ts`, `credit-integrity.ts`, `media-assets.ts`, `adapters.ts`, `job-queue.ts`, `workflow-orchestrator.ts`, `studio-models.ts`, `flow-editor.ts`, `flow-subtitle.ts`, `flow-graphics.ts`, `flow-audio-client.ts`. Contain **no** secret keys or Node.js-only binaries.
- **Server-only workers (`*.server.ts`)**: `flow-render.server.ts`, `flow-audio.server.ts`, `flow-render-storyboard.server.ts`, `providers/registry.server.ts`, `ai-gateway.server.ts`, `fal.server.ts`, `transcode.server.ts`, `credits-guard.server.ts`, `social-publish.server.ts`. Credentials remain strictly inside server `process.env`.

## 3. Decoupled Production Axes
1. **Production Mode (Engine Sourcing & Billing Policy):** `native` | `smart_hybrid` | `premium_api`
2. **Quality Strategy (Composition Tier):** `economy` (images + pan/zoom + FFmpeg) | `hybrid_pro` (mixed stills + key motion clips) | `full_cinematic` (full AI video where supported)
