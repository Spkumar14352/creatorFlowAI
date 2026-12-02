# CreatorFlowAI V2 — Local Hardware Capability Assessment (Phase 06 Refresh)

**Assessment Date:** 2026-12-02  
**Collection Method:** Live read-only Node OS/FS probe (`hardware-profiler.server.ts`), `Win32_VideoController`, `ollama list`, `python` package discovery, `ffmpeg -version`.

## 1. Detected Local Hardware & Tools
| Component | Detected Value |
|---|---|
| **OS** | Windows `10.0.26300` (`win32`, `x64`) |
| **CPU** | `13th Gen Intel(R) Core(TM) i7-1355U` (`12` logical processors) |
| **System RAM** | `31.69 GiB` (`34.03 GB` SI) total · **`2.05–2.32 GB` free** during active development |
| **GPU / VRAM** | `Intel(R) Iris(R) Xe Graphics` (`AdapterRAM: ~2 GB` shared driver buffer, DirectML-capable); **NVIDIA CUDA GPU: None (`nvidia-smi` unavailable)** |
| **Storage (`C:`)** | **`0–0.25 GiB` free** / `198.86 GiB` total (**CRITICAL BOTTLENECK** — affects Windows virtual-memory commit & blocks C: downloads) |
| **Storage (`D:`)** | **`14.39 GiB` free** / `276.94 GiB` total |
| **Node / Python** | Node `v22.14.0` · Python `3.15.2` (`torch`, `faster_whisper`, `diffusers`, `parler_tts`, `onnxruntime`: **all `False`**) |
| **FFmpeg / FFprobe** | **`ffmpeg 9.0-full_build`** + **`ffprobe 9.0`** + `ffmpeg-static ^5.3.0` (**Verified OK**) |
| **Ollama / Local LLM** | **Ollama `0.40.18`** installed (`127.0.0.1:11434` reachable outside sandbox) with `qwen2.5:3b` (`1.9 GB`, `Qwen Research License`) |
| **llama.cpp / ComfyUI** | **Not installed** |

## 2. Measured Workload Suitability & Hardware Classification (§6)
- `flow-render`, `flow-audio`, `flow-editor`, `flow-thumbnail`, `flow-carousel`: **`suitable_local_cpu`** (verified locally).
- `flow-writer`, `flow-translate`, `flow-research`: **`requires_more_memory`** / **`suitable_quantized`** — `qwen2.5:3b` loaded attempt failed on live Ollama due to `ggml_backend_cpu_buffer_type_alloc_buffer: failed to allocate CPU_REPACK buffer (1.33 GB)` under low free RAM (`2.32 GB`) & `C:` virtual-memory saturation (`0.25 GiB` free), AND carries non-commercial `Qwen Research License`.
- `flow-subtitle` (STT): **`suitable_reduced_model`** (`faster-whisper` `small` int8 on CPU once isolated venv & disk cleanup approved).
- `flow-voice` (`Indic Parler-TTS`), `flow-image` (`FLUX.1-schnell`), `flow-character`, `flow-motion` (`Wan 2.2`): **`requires_remote_gpu`** (`>=8 GB` to `>=24 GB` CUDA VRAM).
