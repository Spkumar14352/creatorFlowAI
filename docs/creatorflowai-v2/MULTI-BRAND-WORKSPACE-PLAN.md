# CreatorFlowAI V2 — Multi-Brand Workspace Plan (Phase 17)

**Last Updated:** 2026-12-03  
**Source:** `saveBrandKit`, `bindBrandSnapshotToProject`, `getProjectBoundBrandSnapshot` in [`enterprise-collaboration.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/enterprise-collaboration.ts)

## Brand Versioning Integrity
- Every Brand Kit tracks `version` and `snapshotHash` (`orgId`, `workspaceId`, `clientId`, logo, primary/secondary colors, typography, brandVoice, preferredStyle, intro/outro, watermark, templates, preferredNarration, defaultLanguages).
- Calling `bindBrandSnapshotToProject(projectId, brandKitId)` freezes an immutable historical snapshot so updating a Brand Kit (`v1 -> v2`) preserves legacy projects cleanly without retrospective overwriting.
