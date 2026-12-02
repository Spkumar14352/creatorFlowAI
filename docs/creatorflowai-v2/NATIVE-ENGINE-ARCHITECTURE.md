# CreatorFlowAI V2 — Proposed Native Engine Architecture

**Parent Brand:** ProdXStore  
**Principle:** Deterministic CPU/FFmpeg/Canvas engines (`FlowEditor`, `FlowRender`, `FlowAudio`, `FlowSubtitle` deterministic cues/burn-in, `FlowThumbnail`, `FlowCarousel`) run locally with verified media outputs at `INR 0` API spend, while unprovisioned GPU AI inference models remain honestly marked `mock_only`, `requires_hardware`, or `planned`.

| Engine | Primary Capabilities | Architecture & Runtime Foundation | Local Hardware Notes | Current Phase 05 Status |
|---|---|---|---|---|
| `FlowWriter` | Text generation, scripts, outlines, SEO | `src/lib/engines/flow-writer.ts` + `MockEngineAdapter`; future Qwen | Qwen2.5-14B needs >=16GB VRAM | `mock_only` (EN/TE/HI verified) |
| `FlowResearch` | Research summaries, citations | Wraps `youtube-research.server.ts` + OpenRouter contract | CPU / HTTP | `existing_unverified` |
| `FlowImage` | Text-to-image, ref edits, upscaling | ComfyUI / Diffusers contract (`FLUX.1 Schnell`) | Requires >=16GB VRAM GPU | `requires_hardware` |
| `FlowMotion` | Text-to-video, image-to-video | Video worker contract (`Wan 2.2 TI2V-5B`) | Requires >=24GB VRAM GPU | `planned` |
| `FlowCharacter` | Character identity references & poses | Wraps `character-bible.ts` + `characters` DB | Awaits `FlowImage` GPU worker | `planned` |
| `FlowVoice` | EN / TE / HI TTS narration | Future Indic Parler-TTS worker + `VOICE_LIBRARY_CATALOG` | Requires >=8GB VRAM GPU | `planned` |
| `FlowAudio` | Trimming, normalization, music/SFX mixing | `src/lib/production/flow-audio-client.ts` + `flow-audio.server.ts` (FFmpeg `amix`/`loudnorm`/ducking) | **Verified locally on CPU** | **`adapter_implemented` (Artifact E Verified)** |
| `FlowSubtitle` | SRT/VTT/ASS parse, validate, burn-in, future Whisper | `src/lib/production/flow-subtitle.ts` + FFmpeg `libass`; future `faster-whisper` | Deterministic CPU active; STT needs worker | **`adapter_implemented` (Artifact F Verified)** |
| `FlowTranslate` | Script & subtitle localization (EN/TE/HI) | Shared localization contract (`createMultilingualSubtitleTracks`) | CPU / LLM adapter | `mock_only` |
| `FlowEditor` | Non-destructive versioned multi-track composition | `src/lib/production/flow-editor.ts` + `TimelineEditorWorkspace.tsx` | **Verified locally on CPU** | **`adapter_implemented` (Artifact A/B Verified)** |
| `FlowRender` | Multi-scene H.264/AAC MP4 compose, transitions, burn-in & FFprobe QA | `src/lib/production/flow-render.server.ts` (`spawn` arg-array safe) | **Verified locally on CPU** | **`adapter_implemented` (Artifacts A–D Verified)** |
| `FlowThumbnail` | Layer thumbnail composition & PNG/JPG/WebP export | `src/lib/production/flow-graphics.ts` + `ThumbnailV2Workspace.tsx` | **Verified locally on CPU** | **`adapter_implemented` (Artifact C Verified)** |
| `FlowCarousel` | Multi-slide composition + PNG/PDF/ZIP export | `src/lib/production/flow-graphics.ts` + `CarouselV2Workspace.tsx` + `jsPDF`/`JSZip` | **Verified locally on CPU** | **`adapter_implemented` (Artifact D Verified)** |
| `FlowAutomation` | Durable DAG workflow & recovery orchestration | `src/lib/production/workflow-orchestrator.ts` + `job-queue.ts` | Runs on Node/Postgres | `adapter_implemented` |
| `FlowPublish` | Approval-locked social scheduling & publish | `social-publish.server.ts` + SSRF-guarded URL checks | HTTP / OAuth | `existing_unverified` |
