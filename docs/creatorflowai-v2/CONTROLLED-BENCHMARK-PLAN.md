# CreatorFlowAI V2 — Controlled Benchmark Plan (Phase 16)

**Last Updated:** 2026-12-03  
**Proposal ID:** `prop_live_bmk_2026_12`  
**Status:** **`awaiting_owner_approval`** (Zero live billable benchmark calls executed in Phase 16)  
**Source Definition:** `CONTROLLED_LIVE_BENCHMARK_PROPOSAL` in [`src/lib/production/model-benchmarking.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/model-benchmarking.ts#L162-L202)

## 1. Authorized Budget Ceiling
- **Maximum Total Cap:** **`$0.45 USD` / `₹38.25 INR`** (calculated at `fxAssumptionUsdToInr = 85`).
- **Pre-Execution Guardrails:** Runs must pass `checkChargeableExposureGuard()` and respect spend circuit breakers; actual provider invoices are reconciled into `confirmed_micro_usd` on `public.ai_model_benchmarks`.

## 2. Proposed Minimal Live Micro-Benchmark Matrix
| # | Provider | Model | Operation & Input Limit | Est. USD | Est. INR |
|---|---|---|---|---|---|
| 1 | OpenRouter | `google/gemini-2.5-flash` | EN + TE + HI Structured Script JSON (`<= 1,500 tokens`) | `$0.02` | `₹1.70` |
| 2 | fal.ai | `fal-ai/flux/schnell` | 1x Educational Thumbnail Scene (`1024px`, `1 image`) | `$0.004` | `₹0.34` |
| 3 | fal.ai | `fal-ai/elevenlabs/tts/turbo-v2.5` | 120-char Telugu & Hindi Sample (`<= 240 chars total`) | `$0.03` | `₹2.55` |
| 4 | fal.ai | `minimax/h3-max-turbo/image-to-video` | 1x 3.5s Motion Clip (Verifies `DISC-01` `5.6s` Floor) | `$0.11` | `₹9.35` |

- Sum of core 4 baseline sample items: **`$0.164 USD` (`₹13.94 INR`)**, leaving headroom under the strict `$0.45 / ₹38.25` hard ceiling for an optional retry or comparison sample without crossing cap.
- Execution remains strictly **paused** until explicit owner approval in Admin UI (`Controlled Benchmark Plan` tab) or CLI sign-off.
