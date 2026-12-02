# CreatorFlowAI V2 — Model & License Registry (`model-manager.ts`)

| Internal ID | Official Name | Publisher | Exact License | Commercial SaaS Allowed? | Local Status | Hardware Target |
|---|---|---|---|---|---|---|
| `ollama:qwen2.5:3b` | `Qwen/Qwen2.5-3B-Instruct` | Alibaba Qwen Team | **`qwen_research_non_commercial`** | **NO (Blocked by License Guard)** | Installed (`1.9 GB`, RAM OOM locally) | Dev Evaluation Only (Blocked Prod) |
| `ollama:qwen2.5:1.5b` | `Qwen/Qwen2.5-1.5B-Instruct` | Alibaba Qwen Team | `apache_2_0` | **Yes** | `awaiting_approval` (`1.0 GB`) | CPU (`>=4 GB` free RAM) |
| `ollama:qwen2.5:7b` | `Qwen/Qwen2.5-7B-Instruct` | Alibaba Qwen Team | `apache_2_0` | **Yes** | `awaiting_approval` (`4.7 GB`) | GPU (`>=6 GB` VRAM) or high-RAM CPU |
| `faster-whisper:small` | `Systran/faster-whisper-small` | OpenAI / SYSTRAN | `mit` | **Yes** | `awaiting_approval` (`0.5 GB`) | CPU (`int8`) / GPU |
| `ai4bharat:indic-parler-tts` | `ai4bharat/indic-parler-tts` | AI4Bharat | `apache_2_0` | **Yes** (subject to consent rules) | `incompatible` locally (`3.6 GB`) | Remote GPU (`>=8 GB` VRAM) |
| `bfl:flux.1-schnell` | `black-forest-labs/FLUX.1-schnell` | Black Forest Labs | `apache_2_0` | **Yes** | `incompatible` locally (`23.8 GB`) | Remote GPU (`>=16 GB` VRAM) |
| `bfl:flux.1-dev-blocked` | `black-forest-labs/FLUX.1-dev` | Black Forest Labs | **`flux_dev_non_commercial`** | **NO (Blocked by License Guard)** | `license_restricted` | Prohibited in Commercial SaaS |
| `wan-ai:wan2.2-ti2v-5b` | `Wan-AI/Wan2.2-TI2V-5B` | Alibaba Wan Team | `apache_2_0` | **Yes** | `incompatible` locally (`18.0 GB`) | Remote GPU (`>=24 GB` VRAM) |
| `creatorflow:ffmpeg-9-cpu` | `FFmpeg 9.0 + libass/libx264` | FFmpeg Project | `gpl_lgpl_subprocess` | **Yes** (isolated subprocess) | **`ready`** (`0.14 GB`) | Local CPU / Container Worker |
