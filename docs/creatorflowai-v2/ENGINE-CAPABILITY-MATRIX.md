# CreatorFlowAI V2 — Native Engine Capability Matrix (Separate Verification States)

| Engine | Adapter Implemented | Mock Tested | Runtime Installed | Model Installed | Actual Inference Verified | Output Quality Reviewed | Benchmark Completed | Production Ready |
|---|---|---|---|---|---|---|---|---|
| `FlowWriter` | Yes (`flow-writer-ollama.server.ts`) | Yes | Yes (`ollama 0.40.18`) | Only `qwen2.5:3b` (`license_restricted`) | **Blocked** (Host `CPU_REPACK` OOM / `C:` full) | Pending | Latency error telemetry captured | **No** |
| `FlowTranslate` | Yes (`flow-translate.ts` + `.server.ts`) | Yes (glossary/citations/review) | Yes (shares Ollama) | `qwen2.5:3b` (`license_restricted`) | **Blocked** (Host `CPU_REPACK` OOM) | Pending | Pending | **No** |
| `FlowResearch` | Yes (`flow-research.ts`) | Yes (provenance-tagged) | Yes (deterministic + Ollama optional) | Offline organizer active | Deterministic verified; LLM pending | Verified deterministic | N/A | Beta (offline organizer) |
| `FlowVoice` | Yes (`flow-voice.ts`) | Yes (segmentation + consent guard) | **No** (CUDA/Parler absent) | **No** | **Blocked (`requires_hardware`)** | Pending | Pending | **No** |
| `FlowSubtitle` (STT) | Yes (`flow-subtitle-stt.server.ts`) | Yes (WER/CER + FFmpeg extract) | **No** (`faster_whisper` absent) | **No** | **Blocked (`runtime_not_installed`)** | Phase 05 SRT/VTT/ASS verified | Pending | Deterministic Yes; STT **No** |
| `FlowImage` | Yes (`flow-image.ts`) | Yes (allowlist/VRAM gate) | **No** (ComfyUI offline) | **No** | **Blocked (`requires_hardware`)** | Pending | Pending | **No** |
| `FlowCharacter` | Yes (`flow-character.ts`) | Yes (multi-angle plan, no fake %) | **No** (`FlowImage` dep) | **No** | **Blocked (`requires_hardware`)** | Pending | Pending | **No** |
| `FlowMotion` | Yes (`flow-motion.ts`) | Yes (Economy fallback explicit) | **No** (Wan 2.2 needs 24GB VRAM) | **No** | **Blocked (`requires_hardware`)** | Pending | Pending | **No** |
| `FlowEditor` | Yes (`flow-editor.ts`) | Yes | Yes (TS/Node) | N/A | **Verified (Phase 05 & Artifact H)** | Yes | Yes | **Yes** |
| `FlowRender` | Yes (`flow-render.server.ts`) | N/A | Yes (`FFmpeg 9.0`) | Built-in CPU | **Verified (Artifact H `77,888` B MP4)** | Yes (`ffprobe` H.264/AAC) | Yes (`~2.9s`) | **Yes** |
| `FlowAudio` | Yes (`flow-audio.server.ts`) | Yes | Yes (`FFmpeg 9.0` + WAV) | Built-in CPU | **Verified (`pcm_s16le` + MP3)** | Yes | Yes | **Yes** |
| `FlowThumbnail` | Yes (`flow-graphics.ts`) | Yes | Yes (SVG/Canvas/FFmpeg) | Built-in CPU | **Verified (Phase 05 Artifact C)** | Yes | Yes | **Yes** |
| `FlowCarousel` | Yes (`flow-graphics.ts`) | Yes | Yes (`jsPDF`/`JSZip`/FFmpeg) | Built-in CPU | **Verified (Phase 05 Artifact D)** | Yes | Yes | **Yes** |
