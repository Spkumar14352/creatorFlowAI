# CreatorFlowAI V2 — Multilingual Production Plan (EN · తెలుగు · हिन्दी)

## 1. Single Visual Master → Localized Scripts, Narration & Subtitles
```text
Approved Project Visuals / rawVisualMaster (Generated Once)
  ├── English (en)  → Localized Script Track → Voiceover → Subtitles → Final EN MP4
  ├── Telugu  (te)  → Natural Spoken తెలుగు  → Voiceover → Subtitles → Final TE MP4
  └── Hindi   (hi)  → Natural Spoken हिन्दी  → Voiceover → Subtitles → Final HI MP4
```

## 2. Phase 04 Implementation Status
- **Implemented:** `LocalizedScriptTrack` (separate tracks + pronunciation notes without overwriting original scripts), Telugu/Hindi/English Unicode fonts & mock planner (`FlowWriter`), and `attachVisualMasterBranch` (`trim_audio` / `extend_hold` / `matched` duration sync contracts), plus local 3-scene FFmpeg `visual-master.mp4` + audio mux PoC (`three-scene-story.mp4`).
- **Planned (Phases 05–06):** Automated Indic Parler-TTS (`FlowVoice`), `faster-whisper` timed captions (`FlowSubtitle`), and multi-language timeline export batching in Screen 09.
