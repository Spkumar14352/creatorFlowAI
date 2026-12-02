# CreatorFlowAI V2 — 25-Module Inventory

| # | Target Module | Existing Route(s) | Key Components / Services | Phase 04 Status | Notes |
|---|---|---|---|---|---|
| 01 | Main Dashboard | `/_authenticated/dashboard` | `dashboard.tsx`, `app-shell.tsx` | V2 Complete (Static Verified; Auth Browser Pending) | Phase 01 |
| 02 | Create New Project | `/_authenticated/create` | `create.tsx`, `project-workspace.ts` | V2 Complete (Static Verified; Auth Browser Pending) | Phase 02 + Phase 03 Router |
| 03 | Projects Workspace | `/_authenticated/projects`, `/videos` | `projects.index.tsx`, `project-workspace.ts` | V2 Complete (Static Verified; Auth Browser Pending) | Phase 02 |
| 04 | AI Assistant | `/_authenticated/assistant` | `assistant.tsx`, `flow-writer.ts` | V2 Complete (Mock Verified; Auth Browser Pending) | Phase 02 + Phase 03 DAG |
| 05 | AI Video Studio | `/_authenticated/videos` | `videos.tsx`, `ai-video-studio-v2.tsx`, `video-agents.ts` | **V2 Complete (Mock Verified; Auth Browser Pending)** | Preserves classic live flow + V2 12-stage studio & Engine Router |
| 06 | Documentary Studio | `/_authenticated/documentary` | `documentary.tsx`, `studio-models.ts` | **V2 Complete (Mock Verified; Auth Browser Pending)** | Provenance citations, chapters, AI-reconstruction tagging |
| 07 | Script & Story Editor | `/_authenticated/script-editor` | `script-editor.tsx`, `studio-models.ts` | **V2 Complete (Mock Verified; Auth Browser Pending)** | EN/TE/HI Unicode, versions, exact hash approval, Accept/Reject AI |
| 08 | Storyboard & Blueprint | `/_authenticated/storyboard` | `storyboard.tsx`, `studio-models.ts` | **V2 Complete (Mock & 3-Scene PoC Verified; Auth Browser Pending)** | 3-panel navigator/preview/properties, selective regen, Blueprint export |
| 09 | Timeline Editor | `/_authenticated/studio/$rawId` | `TimelineEditor.tsx`, `render-timeline.ts` | Planned (Phase 05) | Phase 05 upgrade |
| 10 | Image Studio | `/_authenticated/images` | `images.tsx`, `image-studio-v2.tsx`, `local-image-ops.ts` | **V2 Complete (Local Canvas + Mock Verified; Auth Browser Pending)** | Preserves live `/api/generate-image` + 0-credit deterministic edits |
| 11 | Character Studio | `/_authenticated/characters` | `characters.tsx`, `character-bible.ts`, `studio-models.ts` | **V2 Complete (Mock Verified; Auth Browser Pending)** | 9-view ref sheet, cross-project usage, consent & deletion protection |
| 12–15 | Thumbnail, Carousel, Audio, Subtitle | `/thumbnails`, `/carousels`, `/captions` | Existing components | Baseline / Planned Phase 05 | Phase 05 |
| 16–19, 23 | Research, Library, Templates, Series, Agents | `/research`, `/library`, `/templates`, `/series`, `/agents` | Existing components | Baseline / Planned Phase 07 | `HIDDEN_PATHS` preserved |
| 20–22 | Queue, Publishing, Analytics | `/calendar`, `/connections`, `/analytics` | Existing components + Phase 03 queue | Baseline / Planned Phase 08 | Phase 08 |
| 24–25 | Pricing/Billing/Settings, Admin | `/pricing`, `/billing`, `/settings`, `/admin*` | Razorpay + Admin routes | Baseline / Planned Phase 09 | Untouched commercial logic |
