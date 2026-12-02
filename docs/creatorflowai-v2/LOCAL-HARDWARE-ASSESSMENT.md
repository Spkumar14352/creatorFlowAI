# CreatorFlowAI V2 — Local Hardware Capability Assessment

**Assessment Date:** 2026-12-02  
**Collection Method:** Read-only local commands (`node os/fs.statfsSync`, `ffmpeg -version`, `ffprobe -version`, `python --version`, `Get-Command`).

## 1. Detected Local Hardware & Tools

| Component | Detected Value |
|---|---|
| **Operating System** | Windows `10.0.26300` (`win32`, `x64`) |
| **CPU** | `13th Gen Intel(R) Core(TM) i7-1355U` (`12` logical processors) |
| **System RAM** | `31.69 GB` total (`3.75 GB` free at time of probe) |
| **Dedicated NVIDIA GPU / CUDA VRAM** | **None detected** (`nvidia-smi` unavailable; `Get-CimInstance` restricted by sandbox, ultrabook i7-1355U iGPU only) |
| **Disk (`D:`)** | `14.66 GiB` free (`3,841,782 × 4,096` bytes free of `~276.94 GiB` total) |
| **Node.js** | `v22.14.0` |
| **Python** | `3.15.2` |
| **FFmpeg / FFprobe** | **`ffmpeg 9.0-full_build-www.gyan.dev`** + **`ffprobe 9.0`** in PATH (`WinGet`), plus `ffmpeg-static ^5.3.0` |
| **Docker** | Not detected on PATH |

## 2. Workload Suitability & Operational Separation

### A. CPU Rendering & App Orchestration (**Feasible Locally**)
- **FlowRender / FlowAudio (CPU):** Verified working locally. Rendered a 640×360 H.264/AAC MP4 PoC in ~1.7s using `ffmpeg` and validated via `ffprobe`. Full 1080p multi-minute videos are slower on ultrabook CPU than GPU NVENC, so long jobs require async queue execution and worker leases.
- **FlowEditor / FlowThumbnail / FlowCarousel / FlowAutomation:** Lightweight CPU/browser workloads well within local capacity.

### B. GPU-Based AI Inference (**Insufficient Locally — Use Mocks Locally + Remote GPU Workers Later**)
- **LLM (`FlowWriter` Qwen 14B/32B):** Requires ~16–24 GB VRAM + large weight downloads (exceeds current `14.66 GiB` free `D:` disk and has no CUDA GPU).
- **Image Diffusion (`FlowImage` FLUX.1) & Video (`FlowMotion` Wan 2.2):** Requires 16–24 GB VRAM CUDA GPU. Unsupported locally.
- **TTS / STT (`FlowVoice` Indic Parler-TTS, `FlowSubtitle` large-v3):** Heavy models require GPU workers; only `whisper` `tiny`/`base` CPU experiments would fit later with additional disk headroom.

## 3. Future Deployment Options (Documented Only — Zero Provisioning)
- **Media Workers:** Containerized Node + FFmpeg stateless workers (Cloud Run / Fly.io / ECS) for `FlowRender` & `FlowAudio`.
- **Self-Hosted GPU Inference Workers:** On-demand L4 (24GB VRAM) or A100 (40–80GB VRAM) workers (Modal / RunPod / Vertex / ECS GPU) invoked strictly via Engine Router contracts with cost telemetry — recognizing GPU hosting incurs real compute costs, never zero operating cost.
