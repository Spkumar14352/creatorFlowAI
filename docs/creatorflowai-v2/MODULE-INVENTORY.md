# CreatorFlowAI V2 — 25-Module Inventory

| # | Target Module | Existing Route(s) | Key Components / Services | Phase 05 Status | Notes |
|---|---|---|---|---|---|
| 01 | Main Dashboard | `/_authenticated/dashboard` | `dashboard.tsx`, `app-shell.tsx` | V2 Complete (Static Verified; Auth Browser Pending) | Phase 01 |
| 02 | Create New Project | `/_authenticated/create` | `create.tsx`, `project-workspace.ts` | V2 Complete (Static Verified; Auth Browser Pending) | Phase 02 + Phase 03 Router |
| 03 | Projects Workspace | `/_authenticated/projects`, `/videos` | `projects.index.tsx`, `project-workspace.ts` | V2 Complete (Static Verified; Auth Browser Pending) | Phase 02 |
| 04 | AI Assistant | `/_authenticated/assistant` | `assistant.tsx`, `flow-writer.ts` | V2 Complete (Mock Verified; Auth Browser Pending) | Phase 02 + Phase 03 DAG |
| 05 | AI Video Studio | `/_authenticated/videos` | `videos.tsx`, `ai-video-studio-v2.tsx`, `video-agents.ts` | V2 Complete (Mock Verified; Auth Browser Pending) | Preserves classic live flow + V2 12-stage studio & Engine Router |
| 06 | Documentary Studio | `/_authenticated/documentary` | `documentary.tsx`, `studio-models.ts` | V2 Complete (Mock Verified; Auth Browser Pending) | Provenance citations, chapters, AI-reconstruction tagging |
| 07 | Script & Story Editor | `/_authenticated/script-editor` | `script-editor.tsx`, `studio-models.ts` | V2 Complete (Mock Verified; Auth Browser Pending) | EN/TE/HI Unicode, versions, exact hash approval, Accept/Reject AI |
| 08 | Storyboard & Blueprint | `/_authenticated/storyboard` | `storyboard.tsx`, `studio-models.ts` | V2 Complete (Mock & 3-Scene PoC Verified) | 3-panel navigator/preview/properties, selective regen, Blueprint export |
| **09** | **Timeline Editor** | `/_authenticated/timeline`, `/_authenticated/studio/$rawId` | `TimelineEditorWorkspace.tsx`, `flow-editor.ts`, `flow-render.server.ts` | **V2 Complete (Artifacts A & B FFprobe Verified)** | Multi-track editing, Undo/Redo, Raw Master EN/TE/HI localization |
| 10 | Image Studio | `/_authenticated/images` | `images.tsx`, `image-studio-v2.tsx`, `local-image-ops.ts` | V2 Complete (Local Canvas + Mock Verified) | Preserves live `/api/generate-image` + 0-credit deterministic edits |
| 11 | Character Studio | `/_authenticated/characters` | `characters.tsx`, `character-bible.ts`, `studio-models.ts` | V2 Complete (Mock Verified) | 9-view ref sheet, cross-project usage, consent & deletion protection |
| **12** | **Thumbnail Studio** | `/_authenticated/thumbnails` | `thumbnails.tsx`, `ThumbnailV2Workspace.tsx`, `flow-graphics.ts` | **V2 Complete (Artifact C PNG/JPG Verified)** | Layer canvas, EN/TE/HI typography, mobile preview, heuristic score disclaimer |
| **13** | **Carousel Studio** | `/_authenticated/carousels`, `/create/carousel` | `carousels.tsx`, `CarouselV2Workspace.tsx`, `flow-graphics.ts` | **V2 Complete (Artifact D PNG/PDF Verified)** | Shared graphics engine, slide add/dup/reorder, PNG/PDF/ZIP export |
| **14** | **Voiceover & Audio Studio** | `/_authenticated/audio-studio` | `audio-studio.tsx`, `flow-audio-client.ts`, `flow-audio.server.ts` | **V2 Complete (Artifact E WAV/MP3 Verified)** | EN/TE/HI voice catalog, ducking, fades, `-16 LUFS`, WAV/MP3/AAC export |
| **15** | **Subtitle Studio** | `/_authenticated/subtitles` | `subtitles.tsx`, `flow-subtitle.ts`, `subtitle-style-presets.ts` | **V2 Complete (Artifact F SRT/VTT/ASS + Burn-In)** | Independent EN/TE/HI tracks, overlap fixer, honest STT boundary |
| 16–19, 23 | Research, Library, Templates, Series, Agents | `/research`, `/library`, `/templates`, `/series`, `/agents` | Existing components | Baseline / Planned Phase 07 | `HIDDEN_PATHS` preserved |
| 20–22 | Queue, Publishing, Analytics | `/calendar`, `/connections`, `/analytics` | Existing components + Phase 03 queue | Baseline / Planned Phase 08 | Phase 08 |
| 24–25 | Pricing/Billing/Settings, Admin | `/pricing`, `/billing`, `/settings`, `/admin*` | Razorpay + Admin routes | Baseline / Planned Phase 09 | Untouched commercial logic |
