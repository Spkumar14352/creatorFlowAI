# FlowMotion Architecture (`src/lib/production/flow-motion.ts`)

- **Target Model:** `Wan-AI/Wan2.2-TI2V-5B` (Apache 2.0, `>=24 GB` VRAM CUDA GPU worker, max 10s scene clips).
- **Economy Fallback (`evaluateFlowMotionRouting`):** Transparently routes unavailable GPU hosts to `image_composition_fallback` (FFmpeg pan/zoom/xfade + audio/subtitles via `FlowRender`), explicitly marked `isGenerativeVideo: false`.
