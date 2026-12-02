# CreatorFlowAI V2 — Implementation Tracker

**Last Updated:** 2026-12-02  
**Branch:** `feature/creatorflowai-v2` (from `main` `a6d8969`)

Statuses: `Not Started` | `Planned` | `In Progress` | `Baseline Existing` | `V2 Complete` | `Verified` | `Blocked`

## Milestone Phases

| Phase | Name | Status | Notes |
|---|---|---|---|
| 00 | Baseline Audit, Safe Branch & Plan | **Done** | Branch `feature/creatorflowai-v2` active. |
| 01 | Shared Design System, Themes, Shell & Screen 01 | **V2 Complete (Static Verified; Auth Browser Pending)** | Commit `cf702c0` (17 files). Live auth UI capture awaits user login. |
| 02 | Core Creator Workspace (Screens 02, 03, 04) | **V2 Complete (Static Verified; Auth Browser Pending)** | Commit `4d6b0dd`. Added `/create`, `/projects`, `/assistant`, `flow-writer.ts`, `project-workspace.ts`. |
| **03** | **Production Foundation & Intelligent Engine Router** | **Complete Within Agreed Scope (Static + 13/13 Unit/PoC Tests Pass)** | Engine contracts, unified Model Catalog, 15-engine Registry, Native/Smart Hybrid/Premium Router, Cost Estimator, Credit Ledger, Durable Queue, Workflow DAG + Visual Master, Media Validation + SSRF fix, **Real Local `FlowRender` FFmpeg PoC**, Screens 01–04 integration, additive migration draft. |
| 04 | AI Content Production Studios (Screens 05–08, 10, 11) | **Next Milestone (Pending Owner Review)** | Awaiting Phase 03 sign-off. |
| 05–10 | Editing/Timeline, Native GPU Engines, Content Management, Queue/Publishing, Commercial & E2E | Planned | Sequenced per `DEVELOPMENT-ROADMAP.md`. |

## Native Engine Roadmap Status (15 Engines)

| Engine | Primary File / Contract | Actual Phase 03 Status | Verification |
|---|---|---|---|
| `FlowRender` | `src/lib/production/flow-render.server.ts` | **`adapter_implemented`** | **Verified** via real FFmpeg 9.0 + FFprobe 640×360 H.264/AAC MP4 render (`36,975` bytes, `2s`) |
| `FlowAudio` | `src/lib/production/engine-registry.ts` (`MusicPicker`, `SfxEditor`) | **`adapter_implemented`** | Registry & mux path via FFmpeg CPU ready |
| `FlowAutomation` | `workflow-orchestrator.ts` + `job-queue.ts` | **`adapter_implemented`** | **Verified** by unit + E2E DAG & queue tests |
| `FlowWriter` | `src/lib/engines/flow-writer.ts` + `adapters.ts` | **`mock_only`** | **Verified** in EN/TE/HI mock tests (`INR 0`); Qwen 14B awaits GPU |
| `FlowTranslate` | `engine-registry.ts` | **`mock_only`** | Contract registered; mock EN/TE/HI support |
| `FlowEditor` | `render-timeline.ts`, `TimelineEditor.tsx` | **`existing_unverified`** | Contract linked |
| `FlowThumbnail` | `thumbnail-director.ts` | **`existing_unverified`** | Contract linked |
| `FlowCarousel` | `carousel-compose.ts` | **`existing_unverified`** | Contract linked |
| `FlowResearch` | `youtube-research.server.ts` | **`existing_unverified`** | Requires `YOUTUBE_API_KEY` |
| `FlowPublish` | `social-publish.server.ts` (SSRF guard added) | **`existing_unverified`** | Human approval locked + SSRF protected |
| `FlowImage` | `model-catalog.ts` (`flux.1-schnell`) | **`requires_hardware`** | Requires >=16GB CUDA VRAM GPU worker |
| `FlowMotion` | `model-catalog.ts` (`wan-2.2`) | **`planned`** | Requires >=24GB CUDA VRAM GPU worker |
| `FlowCharacter` | `character-bible.ts` | **`planned`** | Awaits GPU image reference worker |
| `FlowVoice` | `model-catalog.ts` (`indic-parler-tts`) | **`planned`** | Priority EN/TE/HI; awaits GPU worker |
| `FlowSubtitle` | `SubtitleEditor.tsx`, `subtitle_versions` | **`planned`** | Awaits Whisper/STT (`STT_PROVIDER`) |
