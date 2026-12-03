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
| **DISC-01** | `minimax/h3-max-turbo/image-to-video` (`fal.ai`) | `3.5s * $0.01875/s = $0.0656/clip` | Observed billing floor `~$0.105/clip` across `21 x 3.5s = $2.20` (`minBilledSeconds = 5.6s`, up to `+0.7s` overshoot) | High | Bill `max(requestedSec, 5.6s)` before credit reservation |
| **DISC-02** | `minimax/h3-max-turbo` & `fal-ai/kling-video` | Defined outside `UNIFIED_MODEL_CATALOG` | Kling fixed `[5, 10]s` vs MiniMax `5.6s` floor vs Seedance linear pricing | Medium | Unified into `buildAiModelIntelligenceRegistry` |
| **DISC-03** | `google/gemini-2.5-flash` & `claude-sonnet-4` (`OpenRouter`) | Uncapped retry token estimates | Unbounded retries / prompt bloat expand cost | Medium | Enforce context caps + block auto-retry on `uncertainCompletion` |
| **DISC-04** | `STT_PROVIDER` (Unconfigured) | Risk of assuming `$0` when absent | Missing key disables automated audio STT | Low | Report pricing/capability unavailable cleanly (never `$0`) |

## 4. Admin Visibility
Inspectable in Screen 28 Admin AI Cost & Benchmarking Suite ([`AdminAiCostIntelligenceSuite.tsx`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/components/admin/AdminAiCostIntelligenceSuite.tsx)) under **Pricing Discrepancy Audit** and **Model Intelligence**.
