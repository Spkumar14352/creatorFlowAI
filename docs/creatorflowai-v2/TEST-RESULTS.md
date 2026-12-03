# CreatorFlowAI V2 — Verification & Test Results (Phase 16 Owner Security & Live Audit Update)

**Last Updated:** 2026-12-03  
**Branch:** `feature/creatorflowai-v2` (local baseline commit `49ffe9f`, uncommitted security/integration/doc updates pending owner sign-off before commit/push)  
**Execution Environment:** Windows Local Workstation, Node.js, Vite + Nitro, FFmpeg + FFprobe  
**Actual Live API Benchmark Expenditure:** **`$0.0000 USD` (`₹0.00 INR`) — `$0.4500` (`100%`) of Approved Cap Unspent**

| Check | Exact Command / Tool | Outcome | Counts / Timing / Notes |
|---|---|---|---|
| **TypeScript Whole-Repo Check** | `.\node_modules\.bin\tsc.cmd --noEmit` | **PASS (`exit 0`)** | Verified cleanly after wiring `motion-clips.ts` (`768P` `$0.040/s`), `model-intelligence.ts` (`assertServerGenerationCostSafety`), `model-benchmarking.ts`, and 4 server API/function routes. |
| **Targeted Semantic ESLint** | `node ./node_modules/eslint.js --quiet --rule "prettier/prettier: off"` on all 8 modified source/test files | **PASS (`exit 0`)** | Zero semantic lint errors. |
| **Vite + Nitro Production Build** | `node ./node_modules/vite/bin/vite.js build` | **PASS (`exit 0`)** | Built cleanly in **`1.75s`** (`✓ built in 1.75s`; Nitro server `.output/server/index.mjs` `104.89 kB`). Verified `dist/server/server.js` absent in Nitro wrangler preset (`vite preview` requires Vite SSR preset, whereas Vite dev SSR runs cleanly). |
| **Full Phases 03–16 Automated Suite** | `node scripts/run-phase16-tests.mjs` | **PASS (`exit 0`)** | **`83` tests · `83` passed · `0` failed · `0` skipped · `5519.3668ms`**. Includes Scenarios A–J + new server route integration, `.gitignore` `.env` block, `768P` MiniMax `42`-credit floor, and `rev2` proposal tests. |
| **Public Pricing Regression (Local SSR + Anon Supabase REST)** | `GET /pricing` on local Vite dev server (`127.0.0.1:4181`) & `GET /rest/v1/pricing_plans?active=eq.true` | **PASS (`HTTP 200`)** | Local SSR returned `STATUS=200 HAS_PLAN_NAMES=true HAS_CONFIG_ERR=false`; anonymous Supabase returned `7` active plans (`starter $9`, `creator $19`, `pro $39`, lifetime plans `$35/$79/$149`). Live `https://creator-flow-ai-lake.vercel.app/pricing` remains unverified/unchanged until approved Stage 12C/12D redeploy. |
| **Approved Live Micro-Benchmark (`prop_live_bmk_2026_12`)** | OpenRouter + `queue.fal.run` sequential probes | **BLOCKED AT PROVIDER (`$0.00` SPENT)** | 1) OpenRouter `google/gemini-2.5-flash` returned **`HTTP 404`** ("no provider serves this model anymore"; account `$9.39950613` untouched). 2) `.env.local` `FAL_KEY` (`len=41`, no `:`) returned **`HTTP 401`** on `fal-ai/flux/schnell` (`$0.00`). 3) ElevenLabs `turbo-v2.5` confirmed to **exclude Telugu (`te`)** (Telugu call skipped cleanly; replacement `fal-ai/gemini-tts` + `google/gemini-2.5-flash-lite` proposed in `prop_live_bmk_2026_12_rev2`). |
