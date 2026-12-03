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
| **`minimax/h3-max-turbo/image-to-video`** (`fal.ai`) | Motion clips (`MOTION_MODELS.standard`) | Configured (`FAL_KEY`) · Phase 16 `DISC-01` Audited | **`$0.01875/s` (`5.6s` minimum floor = `$0.105/clip`)** | Empirically observed `21 x 3.5s = $2.20` (`+0.7s` overshoot); Engine Router bills `max(sec, 5.6s)` |
| **`fal-ai/kling-video/v2.5-turbo/pro/image-to-video`** | Premium motion (`MOTION_MODELS.premium`) | Configured (`FAL_KEY`) · Fixed `[5, 10]s` tiers | **`$0.07/s` (`5s` floor = `$0.35/clip`)** | Strictly gated behind `"full_cinematic"` budget ceiling |

> Any provider returning absent billing metadata is logged as `reconciliationStatus = "unavailable"` (`estimatedMicroUsd = null`) — never coerced to `$0`. Unpriced models (`pricingKnown === false`, e.g. `experimental/unpriced-preview`) are blocked before chargeable routing (`routeProductionEngine`).
