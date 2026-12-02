# CreatorFlowAI V2 — Documentary Production Architecture (Screen 06)

**Route:** [`src/routes/_authenticated/documentary.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/routes/_authenticated/documentary.tsx)  
**Shared Models:** `DocumentaryProjectState`, `DocumentaryChapter`, `ResearchSourceItem` in [`src/lib/production/studio-models.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/studio-models.ts)

## 1. Key Structural Safeguards
- **Shared Project Persistence:** Reuses `public.projects` (`content_type = "documentary"`, storing `documentary_state` in `projects.metadata` + `cf:studio:documentary:` local fallback). Zero separate documentary backend.
- **Factual vs. Fiction Separation:** Toggles explicit factual/citation mode vs. `mythology` storytelling.
- **Source Provenance Tags:** Every citation tracks `verified_source` | `user_provided` | `ai_suggestion` | `unverified_claim`, retrieval date, SSRF-validated URL (`assertSafeExternalMediaUrl`), and `factCheckStatus`.
- **AI Reconstruction Labeling:** Per-chapter `isAiReconstruction` explicitly distinguishes synthetic visualizations from archival material.
- **Chapter-Level Generation:** `generateMockChapterScenes` modifies only the selected chapter's `scenes[]`, preserving all unaffected chapters and assets.
- **Repurposing Destinations:** Links directly to built `/repurpose`, `/carousels`, `/thumbnails`, `/seo`, and `/script-editor`; marks full multi-track Timeline assembly explicitly as Planned (Phase 05).
