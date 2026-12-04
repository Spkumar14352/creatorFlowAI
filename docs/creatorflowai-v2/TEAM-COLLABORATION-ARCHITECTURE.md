# CreatorFlowAI V2 — Team Collaboration Architecture (Phase 17)

**Last Updated:** 2026-12-03  
**UI Sub-Screen:** `34H Team Task Board` inside [`TeamProjectCollabPanel.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/components/enterprise/TeamProjectCollabPanel.tsx) (mounted in [`projects.index.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/routes/_authenticated/projects.index.tsx))

## Integrated Task & Comment Model
- **14 Task Categories:** `research`, `scriptwriting`, `storyboard`, `image_generation`, `video_generation`, `narration`, `translation`, `subtitles`, `timeline_editing`, `thumbnail_design`, `quality_assurance`, `client_review`, `rendering`, `publishing_preparation`.
- **Financial Authority Separation:** `grantsFinancialAuthority: false` — task assignments never confer credit spending, purchase, or payout permissions.
- **Scoped Comments:** Tracks author, version hash, location (`project`, `script_paragraph`, `storyboard_scene`, `video_timestamp`, `timeline_clip`, `thumbnail_version`, `carousel_slide`, `subtitle_segment`, `final_media_artifact`), mentions, resolve/reopen, and `visibility: "internal_team" | "client_visible"`.
