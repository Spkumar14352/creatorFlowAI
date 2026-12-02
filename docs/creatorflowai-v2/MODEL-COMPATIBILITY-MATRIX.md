# CreatorFlowAI V2 — Model Compatibility Matrix

| Workload | Local CPU (i7-1355U, ~2.3 GB free RAM, C: full) | Local DirectML (Iris Xe ~2 GB shared) | Remote L4 GPU (24 GB VRAM) | Classification |
|---|---|---|---|---|
| `FlowRender` / `FlowAudio` (FFmpeg 9.0) | Verified (`~2.9s` / 3s 720p MP4) | N/A (x264 CPU fast) | Container CPU / NVENC | `suitable_local_cpu` |
| `FlowWriter` / `FlowTranslate` (`qwen2.5:1.5b` Apache 2.0) | Slow (`C:` cleanup + >=4 GB free RAM needed) | Unsupported in stock Ollama CPU | Fast (~60+ tok/s) | `requires_more_memory` / `suitable_quantized` |
| `FlowWriter` (`qwen2.5:3b`) | OOM on live host (`CPU_REPACK 1.33 GB` failed) & non-commercial license | N/A | N/A (license blocked prod) | `license_restricted` + `requires_more_memory` |
| `FlowSubtitle` (`faster-whisper small int8`) | Runs ~1–2x realtime on CPU once venv + `1.4 GB` free disk | N/A (CTranslate2 CPU/CUDA) | Fast (`<0.2x` RTF) | `suitable_reduced_model` |
| `FlowVoice` (`Indic Parler-TTS`) | Too slow | Unsupported (PyTorch CUDA needed) | Supported (<=8 GB VRAM) | `requires_remote_gpu` |
| `FlowImage` (`FLUX.1-schnell`) | Unsupported | Insufficient RAM/VRAM | Supported (`fp8`/`bf16`) | `requires_remote_gpu` |
| `FlowMotion` (`Wan 2.2 TI2V-5B`) | Unsupported | Unsupported | Heavy (~20–24 GB VRAM) | `requires_remote_gpu` |
