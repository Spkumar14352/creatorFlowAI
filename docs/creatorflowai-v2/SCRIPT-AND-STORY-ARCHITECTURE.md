# CreatorFlowAI V2 — Script & Story Editor Architecture (Screen 07)

**Route:** [`src/routes/_authenticated/script-editor.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/routes/_authenticated/script-editor.tsx)  
**Shared Models:** `ScriptDocument`, `ScriptVersionSnapshot`, `LocalizedScriptTrack`, `ScriptSceneBlock` in [`src/lib/production/studio-models.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/studio-models.ts)

## 1. Editing, Multilingual & Versioning Integrity
- **Unicode Regional Typography:** Styled with Noto Sans / Noto Sans Telugu / Noto Sans Devanagari fallback stack for English, **Telugu (`తెలుగు`)**, and **Hindi (`हिन्दी`)**.
- **Non-Destructive Localization:** Translations populate separate `localizedTracks["en" | "te" | "hi"]` (`scriptBody`, `narrationVersion`, `subtitleVersion`, `pronunciationGuidance`) and **never overwrite** the approved original script.
- **Exact-Version Approval Hash:** `approveExactScriptVersion` locks `approvedVersionId` + `approvedContentHash`. Any edit triggers `downstreamNeedsReview: true` and clears stale approval until reviewed again. `restoreScriptVersion` restores any historical snapshot cleanly.
- **Human-Reviewed AI Actions:** AI Writing Assistant previews suggestions in a review card with explicit **Accept** / **Reject** before touching user script text.
- **Script → Storyboard Conversion:** `convertScriptToStoryboardScenes` preserves stable `sc_*` IDs across the Storyboard Editor (`/storyboard`).
