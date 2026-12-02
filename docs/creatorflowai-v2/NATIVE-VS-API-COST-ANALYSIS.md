# CreatorFlowAI V2 — Native vs. Commercial API Cost Analysis (§20)

Implemented in [`src/lib/production/benchmark-cost.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/benchmark-cost.ts). Native inference is **never treated as $0**; every estimate adds electricity, hardware amortization, and overhead.

| Workload | Native Assumptions | Estimated Native Compute Cost | External API Reference (2026-12-01) | FinOps Conclusion |
|---|---|---|---|---|
| **FFmpeg 720p Render (6s composition)** | 45W local CPU ($0.10/kWh) + $0.12/hr laptop amortization + 15% overhead | **`$0.000239` / job** | ~$0.15 managed render worker unit | Self-hosted FFmpeg CPU/container workers deliver >99% cost savings on steady volume. |
| **Ollama Local Script Gen (15s CPU)** | 45W local CPU + $0.12/hr amortization + 15% overhead | **`$0.000597` / call** | ~$0.002 (`gemini-2.5-flash` via OpenRouter ~2k tokens) | Commercial OpenRouter API remains cheaper & far faster until dedicated high-RAM host/GPU handles Apache 2.0 7B models. |
| **Remote L4 GPU Inference** | 300W + $0.78/hr L4 GPU + 20% overhead | **`~$0.00027 / sec`** active GPU | Metered fal.ai image/video | Self-hosted L4 GPUs only beat serverless APIs above moderate continuous utilization. |
