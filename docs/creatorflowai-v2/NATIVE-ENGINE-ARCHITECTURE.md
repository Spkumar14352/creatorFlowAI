# CreatorFlowAI V2 — Proposed Native Engine Architecture

**Parent Brand:** ProdXStore  
**Principle:** Interfaces, adapters, and contracts are prepared in Phase 03, while engines requiring unprovisioned GPU inference or external models remain honestly marked `mock_only`, `requires_hardware`, or `planned` until tested with real model inference.

| Engine | Primary Capabilities | Architecture & Runtime Foundation | Local Hardware Notes | Current Phase 03 Status |
|---|---|---|---|---|
| `FlowWriter` | Text generation, scripts, outlines, SEO, production plans | `src/lib/engines/flow-writer.ts` + `MockEngineAdapter`; future Qwen via Ollama/vLLM/llama.cpp | Qwen2.5-14B requires >=16GB VRAM | `mock_only` (EN/TE/HI verified) |
| `FlowResearch` | Research summaries, source organization | Wraps `youtube-research.server.ts` + OpenRouter summary contract | CPU / HTTP | `existing_unverified` |
| `FlowImage` | Text-to-image, ref edits, upscaling | ComfyUI / Diffusers contract (`FLUX.1 Schnell`) | Requires >=16GB VRAM GPU | `requires_hardware` |
| `FlowMotion` | Text-to-video, image-to-video | Video worker contract (`Wan 2.2 TI2V-5B`) | Requires >=24GB VRAM GPU | `planned` |
| `FlowCharacter` | Character identity references & poses | Wraps `character-bible.ts` + `characters` DB | Awaits `FlowImage` GPU worker | `planned` |
| `FlowVoice` | EN / TE / HI TTS narration | Future Indic Parler-TTS worker; EN/TE/HI priority | Requires >=8GB VRAM GPU | `planned` |
| `FlowAudio` | Trimming, normalization, music/SFX mixing | FFmpeg + Web Audio contract (`MusicPicker`/`SfxEditor`) | Runs cleanly on local CPU | `adapter_implemented` |
| `FlowSubtitle` | Speech-to-text, VTT/SRT, burn-in | Future `faster-whisper` worker + `subtitle_versions` | GPU recommended (`tiny` on CPU) | `planned` |
| `FlowTranslate` | Script & subtitle localization (EN/TE/HI) | Shared text/caption localization contract | CPU / LLM adapter | `mock_only` |
| `FlowEditor` | Non-destructive timeline composition | Backed by `render-timeline.ts` & `TimelineEditor.tsx` | Runs in browser + CPU | `existing_unverified` |
| `FlowRender` | Real FFmpeg H.264/AAC MP4 render & FFprobe QA | `src/lib/production/flow-render.server.ts` (`spawn` arg-array safe) | **Verified locally on CPU** | **`adapter_implemented` (Verified via FFprobe PoC)** |
| `FlowThumbnail` | Canvas/layer thumbnail composition & branding | Backed by `thumbnail-director.ts` | Runs on CPU / browser | `existing_unverified` |
| `FlowCarousel` | Multi-slide composition + PNG/PDF/ZIP export | Backed by `carousel-compose.ts` | Runs in browser | `existing_unverified` |
| `FlowAutomation` | Durable DAG workflow & recovery orchestration | `src/lib/production/workflow-orchestrator.ts` + `job-queue.ts` | Runs on Node/Postgres | `adapter_implemented` |
| `FlowPublish` | Approval-locked social scheduling & publish | `social-publish.server.ts` + SSRF-guarded `assertSafeExternalMediaUrl` | HTTP / OAuth | `existing_unverified` |
