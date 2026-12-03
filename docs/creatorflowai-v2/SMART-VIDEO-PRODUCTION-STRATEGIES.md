# CreatorFlowAI V2 — Smart Video Production Strategies (Phase 16)

**Last Updated:** 2026-12-03  
**Source Module:** [`src/lib/production/model-intelligence.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/model-intelligence.ts#L250-L341)

## 1. 60-Second Video Cost Matrix (`compare60sVideoStrategyCosts`)
For a `60s` (`12`-scene, `840`-char narration) project, `compare60sVideoStrategyCosts` models three transparent tiers using verified billing floors (`stdFloorUsd = 0.01875 * 5.6 = $0.105/clip` for MiniMax H3 Turbo; `premFloorUsd = 0.07 * 5 = $0.35/clip` for Kling v2.5 Turbo Pro; `$0.004` Flux Schnell still; `$0.10 / 1k chars` voiceover; `$0.005` baseline):

| Strategy Tier | Stills | AI Motion Clips | Motion Billing Rule | Characteristics & Cost Profile |
|---|---|---|---|---|
| **Economy** (`economy`) | Up to 6 (`min(scenesCount, 6)`) | **`0`** | Deterministic Ken Burns / FFmpeg transitions (`0s` AI motion) | Lowest cost (`$0` generative motion spend); ideal for educational & slide-led shorts |
| **Smart Hybrid** (`hybrid_pro`) | All scenes (`scenesCount`) | Key beats (`keyMomentClipCount`) | Bills `5.6s` floor per MiniMax H3 motion clip (`DISC-01` guarded) | Selective AI motion on key narrative beats paired with deterministic still pacing |
| **Cinematic** (`full_cinematic`) | All scenes (`scenesCount`) | All scenes (`scenesCount`) | Bills `5s` fixed duration per Kling v2.5 Turbo Pro clip | Highest variable spend; strictly gated behind explicit customer budget ceiling |

## 2. Scene-Level Selective Regeneration (`updateSceneSelectively`)
Editing scene prompts, images, or durations mutates only the target scene `snapshotHash` while preserving untouched sibling scene hashes and assets — eliminating full-video re-renders during iterative edits.

## 3. Multilingual Shared Visual Master (`computeMultilingualCostComparison`)
Across `en`, `te`, and `hi` outputs, CreatorFlowAI renders the visual master track once (`sharedMasterVisualMicroUsd`) and pays only incremental per-language audio translation + localized TTS + FFmpeg track muxing:
- **Shared-Master Total:** `sharedMasterVisualMicroUsd + sum(perLanguageAudioAndTranslateMicroUsd[lang] + perLanguageRenderMicroUsd)`
- **Avoided Duplicate Visual Cost:** `2 * sharedMasterVisualMicroUsd` (verified `doubleCountingVisualsPrevented: true`).
