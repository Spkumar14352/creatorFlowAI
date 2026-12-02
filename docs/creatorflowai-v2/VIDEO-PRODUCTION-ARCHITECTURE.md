# CreatorFlowAI V2 — Video Production Architecture (Screen 05)

**Routes & Components:** [`src/routes/_authenticated/videos.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/routes/_authenticated/videos.tsx) + [`src/components/studios/ai-video-studio-v2.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/components/studios/ai-video-studio-v2.tsx)  
**Access Policy:** Protected by `PlanGate` (`videos` creator-tier rule in `src/lib/plan-access.ts`).

## 1. Studio Flow & Capabilities
- **Supported vs. Planned Formats:** Supports YouTube Long-form, YouTube Shorts, Instagram/Facebook Reels, TikTok, Cinematic, Educational, Tech Explainers, AI Tool Tutorials, Mythology, Animated Stories, Talking Object, Product Ads, E-Commerce Promos, and Faceless Videos. **AI Avatar** is explicitly marked **Planned** pending lip-sync + `FlowVoice` runtime.
- **Production Methods:** `Text-to-Video`, `Image-to-Video`, `Script-to-Video`, `Storyboard-to-Video`, `Reference-Based`, `Image Motion Composition (FFmpeg)`, and `Existing Footage`. Controls unsupported by the chosen engine (e.g. negative prompts on FFmpeg CPU) are hidden cleanly.
- **Quality Strategy vs. Engine Routing Separation:** `Economy` / `Hybrid Pro` / `Full Cinematic` remain independent of `Native` / `Smart Hybrid` / `Premium API` routing. `routeProductionEngine` prevents silent fallback to paid external APIs.
- **Preserved Live Generation Pipeline:** All existing `video-agents.ts` phases (`runPlanningPhase`, `runAssetGenerationPhase`, `runRenderPhase`), `video-job-store.ts`, `ProjectsSection`, and `ReviewGate` remain intact via `"Classic Guided Pipeline"` & `"Saved Videos & Jobs"`.
- **Phase 05 Timeline & Post-Production (`Screens 09, 14, 15`):** `/timeline` & `/studio/$rawId` (`TimelineEditorWorkspace.tsx` + `flow-editor.ts` + `flow-render.server.ts`), `/audio-studio`, and `/subtitles` reuse the single approved visual master for independent EN/TE/HI final MP4 renders without regenerating scenes.
