# CreatorFlowAI V2 — AI Model Intelligence Register (Phase 16)

**Last Updated:** 2026-12-03  
**Strategy:** API-First · Native-Ready · Cost-Controlled · Vercel-Compatible · Quality-Aware  
**Source Module:** [`src/lib/production/model-intelligence.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/model-intelligence.ts)  
**Catalog & Legacy Sources:** [`src/lib/production/model-catalog.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/model-catalog.ts), [`src/lib/motion-clips.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/motion-clips.ts), [`src/lib/model-catalog.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/model-catalog.ts)

## 1. Centralized Intelligence Coverage
`buildAiModelIntelligenceRegistry()` merges every entry from `UNIFIED_MODEL_CATALOG` and both video motion tiers from `MOTION_MODELS` (`minimax/h3-max-turbo/image-to-video` and `fal-ai/kling-video/v2.5-turbo/pro/image-to-video`) into a uniform `ModelIntelligenceRecord` shape using integer micro-USD (`1 USD = 1,000,000 micro-USD`) and preserving existing credit conversion rules (`CREDIT_FLOOR_USD = 0.0108`, `MARKUP = 2.0`).

## 2. Explicit Model Lifecycle States (`evaluateModelLifecycleStatus`)
No model is blindly reported active or free (`$0`). Statuses are computed dynamically from key presence, hardware flags, and benchmark verification:
- `API available and verified` — only set when credentials exist **and** the model ID appears in `liveVerifiedModelIds` (never claimed without live proof).
- `Awaiting benchmark` — credentials configured locally (e.g., `OPENROUTER_API_KEY`, `FAL_KEY`) or local deterministic CPU path pending Phase 16 live benchmark sign-off.
- `Configuration required` — external paid provider key missing in environment.
- `Mock tested` — deterministic mock adapter (`implementationStatus === "mock_only"`).
- `Deferred native inference` — deferred open-weight models (`Qwen 2.5 1.5B/7B`, `Faster Whisper Small`, `Indic Parler-TTS`, `FLUX.1 Schnell` local, `Wan 2.2 TI2V 5B`, etc.); **zero weights downloaded**.
- `Temporarily unavailable` / `Deprecated` / `Retired` — blocked from chargeable production routing.

## 3. Empirically Audited Discrepancy Register (`PROVIDER_PRICING_DISCREPANCY_REGISTER`)
| ID | Model / Provider | Legacy Assumption | Verified Billing Reality | Financial Risk | Remediation Rule |
|---|---|---|---|---|---|
| **DISC-01** | `minimax/h3-max-turbo/image-to-video` (`fal.ai`) | Historical promo/naive `$0.01875/s` (`$0.0656` or `$0.105` promo floor) | Standard Nov 16 2026 rates: `480P=$0.025/s`, `768P=$0.040/s`, `1080P=$0.080/s`; app sends `768P` + `+0.7s` overshoot => `5.6s * $0.040 = $0.224/clip` | High | Updated `motion-clips.ts` (`usdPerSecond = 0.04`, `minBilledSeconds = 5.6`, `42` credits) & server route preflight |
| **DISC-02** | `minimax/h3-max-turbo` & `fal-ai/kling-video` | Defined outside `UNIFIED_MODEL_CATALOG` | Kling fixed `[5, 10]s` vs MiniMax `5.6s` floor vs Seedance linear pricing | Medium | Unified into `buildAiModelIntelligenceRegistry` |
| **DISC-03** | `google/gemini-2.5-flash` & `claude-sonnet-4` (`OpenRouter`) | Uncapped retry token estimates | Unbounded retries / prompt bloat expand cost | Medium | Enforce context caps + `assertServerGenerationCostSafety` zero-retry on `uncertainCompletion` |
| **DISC-04** | `STT_PROVIDER` (Unconfigured) | Risk of assuming `$0` when absent | Missing key disables automated audio STT | Low | Report pricing/capability unavailable cleanly (never `$0`) |
| **DISC-05** | `google/gemini-2.5-flash` (`OpenRouter`) | Active production LLM default | **Live OpenRouter probe returned `HTTP 404`** ("no provider serves this model anymore") | **High** | Candidates: `google/gemini-2.5-flash-lite` (`$0.10/$0.40/1M`) or `google/gemini-3-flash-preview` (`$0.50/$3.00/1M`) awaiting owner approval |
| **DISC-06** | `fal-ai/elevenlabs/tts/turbo-v2.5` (`fal.ai`) | Draft benchmark included Telugu + Hindi | Supports Hindi (`hi`, 32 langs); **excludes Telugu (`te`)** (`eleven-v3` in `/api/tts`) | Medium | Skip Telugu on `turbo-v2.5`; propose `fal-ai/gemini-tts` (`prop_live_bmk_2026_12_rev2`) |

## 4. Admin Visibility
Inspectable in Screen 28 Admin AI Cost & Benchmarking Suite ([`AdminAiCostIntelligenceSuite.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/components/admin/AdminAiCostIntelligenceSuite.tsx)) under **Pricing Discrepancy Audit** and **Model Intelligence**.
