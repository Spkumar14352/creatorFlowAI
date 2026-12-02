# CreatorFlowAI V2 — System Architecture (Phase 03–07)

**Last Updated:** 2026-12-02  
**Branch:** `feature/creatorflowai-v2`

## 1. End-to-End Modular Request & Production Flow

```text
CreatorFlowAI UI (Screens 01–19, 23)
  → Application & Phase 07 Managers (Virtual Vault, Content Series, Content Factory, Media Library DAM, Templates/BrandKit)
  → Authentication & Authorization (requireSupabaseAuth, PlanGate, HIDDEN_PATHS [/marketplace])
  → FlowAutomation V2 DAG & Prebuilt Workflows A–J (cycle/budget guarded) + 25-Agent Control Center (least privilege)
  → Human Approval Center (exact artifactHash verification & automatic invalidation on edit)
  → Intelligent Engine Router + Cost Estimation + Atomic Credit Ledger + Job Queue
  → Native CPU/FFmpeg Workers & Mock Sandboxes (comment delivery simulator; 0 external API spend)
  → Shell Notifications & Ecosystem Store
```

## 2. Clean Client vs. Server Boundary
- **Client-safe modules (`src/lib/production/index.ts`)**: All Phase 03–06 contracts/engines plus Phase 07 `virtual-vault.ts`, `research-seo-engine.ts`, `media-library-manager.ts`, `templates-brand-manager.ts`, `human-approvals.ts`, `content-series-engine.ts`, `content-factory.ts`, `flow-automation-v2.ts`, `comment-automation.ts`, `agent-control-center.ts`, `notifications-store.ts`, `phase07-workspace-store.ts`.
- **Server-only workers (`*.server.ts`)**: Keep `SUPABASE_SERVICE_ROLE_KEY`, external provider keys, FFmpeg/Ollama binaries strictly out of client bundles.
