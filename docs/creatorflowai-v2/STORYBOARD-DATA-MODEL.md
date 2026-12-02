# CreatorFlowAI V2 — Storyboard & Blueprint Data Model (Screen 08)

**Route:** [`src/routes/_authenticated/storyboard.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/routes/_authenticated/storyboard.tsx)  
**Shared Models:** `StoryboardScene`, `MediaVariation`, `ProductionBlueprintExport` in [`src/lib/production/studio-models.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/studio-models.ts)

## 1. Three-Panel Architecture & Dependency Invalidation
- **Left Panel (Navigator):** Chapter & shot navigation, add/duplicate/delete (with confirmation), accessible Up/Down keyboard reordering (`moveScene` keeps stable `sc_*` IDs so reordering never triggers media regeneration).
- **Center Panel (Preview & Variation Comparison):** Renders missing-asset, in-progress, failed, user-uploaded local media, and clearly labeled Mock outputs with multi-variation selection.
- **Right Panel (Properties & Selective Generation):** Edits image/video/negative prompts, camera angle/movement/shot/lighting, duration, characters, Engine Router policy, and snapshot-hashed job execution (`snapshotHash`).
- **Selective Invalidation:** `updateSceneSelectively` marks `outdatedAssets = true` and `status = "review_required"` **only** on the modified scene; all unrelated approved sibling scenes preserve their assets and approval stamps.
- **Blueprint Export:** Outputs structured `ProductionBlueprintExport` JSON ready for Phase 05 Timeline Editor & `FlowRender`.
