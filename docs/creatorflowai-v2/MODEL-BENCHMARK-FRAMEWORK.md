# CreatorFlowAI V2 — Model Benchmark Framework (Phase 16)

**Last Updated:** 2026-12-03  
**Source Module:** [`src/lib/production/model-benchmarking.ts`](file:///d:/Work/Non-Project/APP/creatorFlowAI/src/lib/production/model-benchmarking.ts)  
**SQL Draft Table:** `public.ai_model_benchmarks` in [`20261202000700_phase16_cost_benchmarks.sql`](file:///d:/Work/Non-Project/APP/creatorFlowAI/supabase/migrations/20261202000700_phase16_cost_benchmarks.sql)

## 1. Honest Benchmark Integrity Rules
- No fabricated quality scores, invented latency numbers, or simulated benchmarks presented as real API performance.
- Every `BenchmarkRunRecord` explicitly records `isSimulatedOrMock: boolean`, `humanQualityRating1To5: number | null`, `estimatedMicroUsd`, and `confirmedMicroUsd: number | null`.
- `weightedCategoryScore` remains `null` unless both `dimensions` and `humanQualityRating1To5` are explicitly supplied (missing dimensions default to `0` if dimensions object is passed with partial fields).
- Cross-category comparisons are intentionally avoided: `listComparableByCategory(category)` compares only models serving the same production category.

## 2. Category-Weighted Rubrics (`BENCHMARK_CATEGORY_WEIGHTS`)
| Dimension | Scriptwriting | Image Gen | Video Gen | Voiceover Gen | Transcription |
|---|---|---|---|---|---|
| **Output Accuracy** | 0.25 | 0.10 | 0.10 | 0.10 | 0.35 |
| **Prompt Adherence** | 0.15 | 0.30 | 0.20 | 0.10 | 0.05 |
| **Creative Quality** | 0.15 | 0.25 | 0.25 | 0.20 | 0.00 |
| **Language Quality** | 0.25 | 0.00 | 0.00 | 0.35 | 0.30 |
| **Technical Validity** | 0.05 | 0.15 | 0.25 | 0.10 | 0.15 |
| **Reliability** | 0.05 | 0.05 | 0.10 | 0.05 | 0.05 |
| **Speed** | 0.05 | 0.05 | 0.05 | 0.05 | 0.05 |
| **Cost Efficiency** | 0.05 | 0.10 | 0.05 | 0.05 | 0.05 |

Every category row sums cleanly to `1.00`.

## 3. Current Phase 16 Benchmark Status
- Automated benchmark harness & category comparison verified in Scenarios E & I at **`INR 0 / $0`** using explicit fixture records (`isSimulatedOrMock: true`).
- Live provider micro-benchmarks remain **blocked awaiting owner approval** under [`CONTROLLED-BENCHMARK-PLAN.md`](file:///d:/Work/Non-Project/APP/creatorFlowAI/docs/creatorflowai-v2/CONTROLLED-BENCHMARK-PLAN.md).
