# CreatorFlowAI V2 — Workflow Orchestration & Reusable Visual Master

**Implementation Module:** `src/lib/production/workflow-orchestrator.ts`  
**Asset Pipeline Module:** `src/lib/production/media-assets.ts`

## 1. Task-Based DAG Orchestration (No Uncontrolled Continuous Agents)
Rather than running 25 autonomous background loops, production executes a dependency-verified task graph:

`Research (opt)` → `Script [Approval Gate]` → `Storyboard` → `[Images ∥ Voiceover]` → `Motion Clips (opt)` → `Audio Mix` → `Subtitles` → `FlowRender [Human Approval Gate]` → `Thumbnail` → `Approval-Locked Publishing`

### Operational Controls
- **Sequential + Parallel Scheduling:** `getReadyWorkflowSteps` schedules independent branches in parallel (e.g., `images` and `voiceover` both unlock once `script` is approved and `storyboard` completes).
- **Pause / Resume / Cancel:** Halts downstream scheduling cleanly without losing completed upstream assets.
- **Retry & Asset Reuse:** `retryWorkflowStep` recovers failed stages; `reuseCompletedAssetForStep` binds previously generated outputs without re-spending credits.
- **Mandatory Human Approval Checkpoints:** `script`, `render`, and `publishing` steps enforce `requiresApproval: true` (`awaiting_approval` state), blocking downstream execution until `approveWorkflowCheckpoint` records approver identity and timestamp.

## 2. Reusable Raw Visual Master Lineage
```text
One rawVisualMasterAssetId (e.g., visuals-only timeline / images)
  ├── English Branch (en) → Narration + Subtitles + Branding → Final EN MP4
  ├── Telugu Branch  (te) → Narration + Subtitles + Branding → Final TE MP4
  └── Hindi Branch   (hi) → Narration + Subtitles + Branding → Final HI MP4
```
`attachVisualMasterBranch` enforces reuse of `rawVisualMasterAssetId` and explicitly calculates audio/visual duration alignment (`matched`, `extend_hold`, `trim_audio`) without re-generating visuals.

*Truthfulness note:* Phase 03 establishes and tests the DAG, lineage contracts, and a single-clip local FFmpeg PoC; full multi-language end-to-end auto-dubbing renders remain planned for Phases 05–06.
