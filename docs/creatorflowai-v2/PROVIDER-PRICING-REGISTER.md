# CreatorFlowAI V2 — Provider Pricing Register

**Strategy:** API-First · Native-Ready · Cost-Controlled  
**Conversion Floor Rule (`src/lib/model-catalog.ts`):** `credits = ceil(providerCostUsd × MARKUP / CREDIT_FLOOR_USD)` where `CREDIT_FLOOR_USD = 0.0108` and `MARKUP = 2.0`.

| Provider | Role | Configuration Status (`.env.local` Key Audit Only) | Billing Unit | Notes |
|---|---|---|---|---|
| **OpenRouter** (`google/gemini-2.5-flash` etc.) | Primary LLM, scriptwriting, SEO, strategy | Configured (`OPENROUTER_API_KEY`) | `input_tokens` / `output_tokens` | Metered into `usage_metering_records` (`estimated` -> `confirmed` on invoice) |
| **fal.ai** | Cloud image generation, voiceover, motion clips | Configured (`FAL_KEY`) | Per image / sec / job | Subject to `checkSpendCircuitBreaker` caps (`$0.50/gen` default) |
| **FFmpeg Local CPU** (`FlowRender`) | Local MP4 compositing & FFprobe validation | Active locally; off-Vercel worker required (`RENDER_WORKER_URL`) in prod | `render_job` (compute sec) | `$0` external API fee locally; Vercel serverless >10s requires remote render worker |
| **Ollama / Native Heavy Weights (6 models)** | Future local GPU/CPU inference | **Deferred — Future Native Infrastructure** | Hardware amortization | Zero local weights installed per Phase 06A owner decision |
| **Direct Gemini / STT / Pixabay** | Optional discovery / direct STT | Not configured (`GEMINI_API_KEY`, `STT_PROVIDER`, `PIXABAY_API_KEY` absent) | Per request | Engines truthfully surface unavailability / missing pricing |

> Any provider returning absent billing metadata is logged as `reconciliationStatus = "unavailable"` (`estimatedMicroUsd = null`) — never coerced to `$0`.
