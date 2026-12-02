# CreatorFlowAI V2 — Native Inference Benchmarks (Phase 06)

All measurements come from direct local execution on this machine (`Intel i7-1355U`, `C:` `0–0.25 GiB` free, `D:` `14.39 GiB` free, `2.05–2.32 GB` free RAM).

| Workload / Benchmark | Engine & Model | Status | Measured Result / Failure Telemetry |
|---|---|---|---|
| **Live Ollama Chat Inference** | `FlowWriter` + `ollama:qwen2.5:3b` (`http://127.0.0.1:11434`) | **BLOCKED (Host RAM / Pagefile OOM)** | HTTP `500`: `ggml_backend_cpu_buffer_type_alloc_buffer: failed to allocate buffer of size 1327104000 (CPU_REPACK)` due to `2.32 GB` free RAM & `C:` virtual-memory limit. |
| **Worker Health Check** | `workers/native-worker.mjs` (`127.0.0.1:8789/health`) | **PASS** | HTTP `200`, `hasFfmpeg: true`, `ollamaReachable: true`, `ollamaModels: ["qwen2.5:3b"]`. |
| **Python Capabilities Check** | `workers/python-ai-worker/worker.py --health-json` | **PASS** | Python `3.15.2`, `0` AI packages installed (clean base environment). |
| **FFmpeg STT Extraction** | `FlowSubtitle STT` (`extractAudioTrackForStt`) | **PASS (Extraction) / STT Blocked** | Extracted 16kHz mono PCM WAV; `faster-whisper` accurately reported `runtime_not_installed`. |
| **Artifact H End-to-End Video** | `FlowEditor` + `FlowAudio` + `FlowSubtitle` + `FlowRender` | **PASS (Real Verified MP4)** | Generated `1280×720` `h264/aac` MP4 (`77,888` bytes, `3s`) on `D:` in `2,911.23 ms`. |
