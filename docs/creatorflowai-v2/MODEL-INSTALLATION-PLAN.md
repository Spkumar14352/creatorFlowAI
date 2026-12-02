# CreatorFlowAI V2 — Controlled Model Installation Plan (Phase 06A Update)

**Status:** **DEFERRED BY OWNER DECISION — API-FIRST STRATEGY ACTIVE**

All local open-weight model downloads are **deferred**. Zero large AI models (`Qwen 2.5 1.5B/7B`, `Faster Whisper Small`, `Indic Parler-TTS`, `FLUX.1 Schnell`, `Wan 2.2 TI2V 5B`), Ollama pulls, ComfyUI installations, or GPU server rentals are permitted during Phase 06A.

| Model ID | Official Name | License | Target Engine | Phase 06A Registry Status | API-First Active Replacement |
|---|---|---|---|---|---|
| `ollama:qwen2.5:1.5b` | `Qwen/Qwen2.5-1.5B-Instruct` | Apache 2.0 | `FlowWriter` | **Deferred — Future Native Infrastructure** | OpenRouter (`google/gemini-2.5-flash`) |
| `ollama:qwen2.5:7b` | `Qwen/Qwen2.5-7B-Instruct` | Apache 2.0 | `FlowWriter` / `FlowTranslate` | **Deferred — Future Native Infrastructure** | OpenRouter (`google/gemini-2.5-flash`) |
| `faster-whisper:small` | `Systran/faster-whisper-small` | MIT | `FlowSubtitle` (STT) | **Deferred — Future Native Infrastructure** | Manual/Deterministic SRT/VTT/ASS editing (STT unconfigured) |
| `ai4bharat:indic-parler-tts` | `ai4bharat/indic-parler-tts` | Apache 2.0 | `FlowVoice` | **Deferred — Future Native Infrastructure** | fal.ai ElevenLabs Turbo v2.5 / Eleven v3 (`EN`, `TE`, `HI`) |
| `bfl:flux.1-schnell` | `black-forest-labs/FLUX.1-schnell` | Apache 2.0 | `FlowImage` | **Deferred — Future Native Infrastructure** | fal.ai `flux/schnell` & `nano-banana` |
| `wan-ai:wan2.2-ti2v-5b` | `Wan-AI/Wan2.2-TI2V-5B` | Apache 2.0 | `FlowMotion` | **Deferred — Future Native Infrastructure** | fal.ai `Seedance 2.0/2.5`, `Kling`, `Veo` |
| `ollama:qwen2.5:3b` | `Qwen/Qwen2.5-3B-Instruct` | Qwen Research (Non-Commercial) | `FlowWriter` | **Blocked (`license_restricted`)** | Never permitted in commercial SaaS |
| `bfl:flux.1-dev-blocked` | `black-forest-labs/FLUX.1-dev` | Non-Commercial | `FlowImage` | **Blocked (`license_restricted`)** | Never permitted in commercial SaaS |
| `creatorflow:ffmpeg-9-cpu` | `FFmpeg 9.0 + libass/libx264` | GPL/LGPL subprocess | `FlowRender` / `FlowAudio` | **Ready (Local CPU Dev)** | Offload to `RENDER_WORKER_URL` in Vercel Prod |
