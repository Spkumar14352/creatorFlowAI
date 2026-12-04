# CreatorFlowAI V2 — Controlled Benchmark Plan & Live Audit Result (Phase 16)

**Last Updated:** 2026-12-03  
**Original Proposal ID:** `prop_live_bmk_2026_12` (Approved `$0.45 USD` one-time limit)  
**Actual Live API Spend Across Verification:** **`$0.0000 USD` (`₹0.00 INR`) — `$0.4500` (`100%`) Remaining**  
**Replacement Proposal ID:** `prop_live_bmk_2026_12_rev2` (**`awaiting_owner_approval`**, `maxTotalAuthorizedUsd: 0.45`)  
**Source Definition:** `CONTROLLED_REPLACEMENT_BENCHMARK_PROPOSAL` in [`src/lib/production/model-benchmarking.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/model-benchmarking.ts)

## 1. Execution & Safeguard Findings (`prop_live_bmk_2026_12`)
1. **OpenRouter Account Verified (`GET /api/v1/credits`):** `$10.00` credits loaded, `$0.60049387` historical usage, **`$9.39950613` remaining** (0-cost check). Calling approved `google/gemini-2.5-flash` returned **`HTTP 404` (`google/gemini-2.5-flash is no longer available on OpenRouter: no provider serves this model anymore`)**. Zero retries or unapproved model substitutions executed; OpenRouter balance delta = **`$0.0000`**.
2. **fal.ai Account Auth Blocked (`HTTP 401`):** Both `GET /v1/models/pricing` and `POST https://queue.fal.run/fal-ai/flux/schnell` rejected `.env.local`'s `FAL_KEY` (`length=41`, no `:`) with **`HTTP 401` (`Authentication is required`)**. **`$0.0000` billed**, 0 retries.
3. **Multilingual Voice Pre-Flight Check (`DISC-06`):** Verified from ElevenLabs documentation, `fal.ai` OpenAPI schema, and `src/lib/languages.ts` that `fal-ai/elevenlabs/tts/turbo-v2.5` supports **Hindi (`hi`)** among 32 languages and **excludes Telugu (`te`)**. Telugu was intentionally skipped (no wasted credits). `fal-ai/gemini-tts` OpenAPI schema natively lists `"Telugu (India)"` and `"Hindi (India)"`.
4. **MiniMax H3 Pricing Correction (`DISC-01`):** Verified live OpenAPI schema (`resolution: ["480P", "768P", "1080P"]`, default `"768P"`, `duration` overshoot up to `+0.7s`) and November 16, 2026 standard rates (`480P: $0.025/s`, `768P: $0.040/s`, `1080P: $0.080/s`). Updated `src/lib/motion-clips.ts` (`usdPerSecond = 0.04` for active `768P`, `5.6s` floor = **`$0.224/clip`**, `42` credits).

## 2. Replacement Benchmark Proposal (`prop_live_bmk_2026_12_rev2` — Awaiting Owner Approval)
Requires owner to: (a) approve OpenRouter replacement model + `fal-ai/gemini-tts`, and (b) place a valid `key_id:key_secret` `FAL_KEY` into gitignored `.env.local`:

| # | Provider | Model | Operation & Input Limit | Est. USD | Est. INR |
|---|---|---|---|---|---|
| 1 | OpenRouter | `google/gemini-2.5-flash-lite` | EN + TE + HI JSON (`<= 1,500 tokens`; replaces retired 404 `gemini-2.5-flash`) | `$0.002` | `₹0.17` |
| 2 | fal.ai | `fal-ai/flux/schnell` | 1x `1024x1024` (1 MP) Educational Thumbnail (`$0.003/MP`) | `$0.003` | `₹0.26` |
| 3 | fal.ai | `fal-ai/gemini-tts` | `<= 120`-char Telugu (India) + `<= 120`-char Hindi (India) Samples | `$0.020` | `₹1.70` |
| 4 | fal.ai | `minimax/h3-max-turbo/image-to-video` | 1x `3.5s` Motion Clip @ `768P` (`$0.040/s` standard rate; up to `5.6s` = `$0.224`) | `$0.224` | `₹19.04` |

- **Recalculated Maximum Estimated Sum:** **`$0.249 USD` (`₹21.17 INR`)**, strictly bounded inside **`$0.45 USD` (`₹38.25 INR`)**.
