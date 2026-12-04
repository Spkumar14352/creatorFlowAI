# CreatorFlowAI V2 — Provider Pricing Register

**Strategy:** API-First · Native-Ready · Cost-Controlled  
**Conversion Floor Rule (`src/lib/model-catalog.ts`):** `credits = ceil(providerCostUsd × MARKUP / CREDIT_FLOOR_USD)` where `CREDIT_FLOOR_USD = 0.0108` and `MARKUP = 2.0`.

| Provider | Role | Configuration Status (`.env.local` Key Audit Only) | Billing Unit | Notes |
|---|---|---|---|---|
| **OpenRouter** (`google/gemini-2.5-flash` etc.) | Primary LLM, scriptwriting, SEO, strategy | **`OPENROUTER_API_KEY` valid (`$9.40` remaining); `google/gemini-2.5-flash` RETIRED (`HTTP 404` on 2026-12-03)** | `input_tokens` / `output_tokens` | Replacement candidates verified at `$0`: `google/gemini-2.5-flash-lite` (`$0.10/$0.40 per 1M`) or `google/gemini-3-flash-preview` (`$0.50/$3.00 per 1M`), awaiting owner approval |
| **fal.ai** | Cloud image generation, voiceover, motion clips | **`FAL_KEY` in `.env.local` rejected (`HTTP 401`, len=41, no `:`); owner key refresh needed** | Per MP / char / sec | Subject to `assertServerGenerationCostSafety` (`$0.50/gen` default cap & circuit breaker) |
| **FFmpeg Local CPU** (`FlowRender`) | Local MP4 compositing & FFprobe validation | Active locally; off-Vercel worker required (`RENDER_WORKER_URL`) in prod | `render_job` (compute sec) | `$0` external API fee locally; Vercel serverless timeouts require remote render container (`DEF-06`) |
| **Ollama / Native Heavy Weights (6 models)** | Future local GPU/CPU inference | **Deferred — Future Native Infrastructure** | Hardware amortization | Zero local weights installed |
| **Direct Gemini / STT / Pixabay** | Optional discovery / direct STT | Not configured (`GEMINI_API_KEY`, `STT_PROVIDER`, `PIXABAY_API_KEY` absent) | Per request | Engines truthfully surface unavailability / missing pricing |
| **`minimax/h3-max-turbo/image-to-video`** (`fal.ai`) | Motion clips (`MOTION_MODELS.standard`, app sends `768P`) | **Updated to Nov 16, 2026 Standard Rates (`$0.040/s` at `768P`)** | **`480P: $0.025/s` · `768P: $0.040/s` · `1080P: $0.080/s` (`5.6s` floor = `$0.224` at `768P`, `42` credits)** | Corrected from historical `$0.01875/s` (`$0.105`) promo assumption; output runs up to `+0.7s` longer |
| **`fal-ai/elevenlabs/tts/turbo-v2.5`** (`fal.ai`) | Multilingual Voice (`hi`, 32 langs; NO Telugu `te`) | Configured route `/api/tts`; **Telugu routes to `eleven-v3` (`2x`)** | `~$0.05/1k chars` (est.) | Does NOT support Telugu (`te`); `fal-ai/gemini-tts` verified candidate supporting Telugu & Hindi |
| **`fal-ai/kling-video/v2.5-turbo/pro/image-to-video`** | Premium motion (`MOTION_MODELS.premium`) | Fixed `[5, 10]s` tiers | **`$0.07/s` (`5s` floor = `$0.35/clip`)** | Strictly gated behind `"full_cinematic"` budget ceiling |

> Any provider returning absent billing metadata is logged as `reconciliationStatus = "unavailable"` (`estimatedMicroUsd = null`) — never coerced to `$0`. Unpriced models (`pricingKnown === false`, e.g. `experimental/unpriced-preview`) are blocked before chargeable routing (`routeProductionEngine`).
