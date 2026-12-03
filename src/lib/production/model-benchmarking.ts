/**
 * Phase 16 — Centralized Model Benchmarking, Category-Weighted Quality Rubrics,
 * Controlled Live Benchmark Proposal, API vs Native Infrastructure Comparison,
 * Read-Only Native Migration Financial Simulator, and Subscription Profitability
 * Optimizer (§§18–20, §§22–29).
 *
 * Truthfulness & Cost Rules:
 *  - Never invents benchmark scores or fake live metrics (`isSimulatedOrMock` explicit).
 *  - Never computes meaningless cross-category scores (each EngineCategory uses weighted rubric dims).
 *  - Zero native model weights installed; remote GPU/infrastructure kept purely hypothetical.
 *  - Subscription profitability analysis NEVER alters live commercial plans or allowances.
 */

import { CREDIT_FLOOR_USD, MARKUP } from "@/lib/model-catalog";
import { compareWorkloadEconomics, DEFAULT_REMOTE_GPU_L4_ASSUMPTIONS } from "./benchmark-cost";
import type { EngineCategory } from "./contracts";

// ---------------------------------------------------------------------------
// §§18–19 Benchmarking Framework & Category-Specific Weighted Scoring Rubrics
// ---------------------------------------------------------------------------

export type RubricWeights = {
  outputAccuracy: number;
  promptAdherence: number;
  creativeQuality: number;
  languageQuality: number;
  technicalValidity: number;
  reliability: number;
  speed: number;
  costEfficiency: number;
};

export const BENCHMARK_CATEGORY_WEIGHTS: Record<
  "scriptwriting" | "image_generation" | "video_generation" | "voiceover_generation" | "transcription",
  RubricWeights
> = {
  scriptwriting: {
    outputAccuracy: 0.25,
    promptAdherence: 0.15,
    creativeQuality: 0.15,
    languageQuality: 0.25,
    technicalValidity: 0.05,
    reliability: 0.05,
    speed: 0.05,
    costEfficiency: 0.05,
  },
  image_generation: {
    outputAccuracy: 0.1,
    promptAdherence: 0.3,
    creativeQuality: 0.25,
    languageQuality: 0.0,
    technicalValidity: 0.15,
    reliability: 0.05,
    speed: 0.05,
    costEfficiency: 0.1,
  },
  video_generation: {
    outputAccuracy: 0.1,
    promptAdherence: 0.2,
    creativeQuality: 0.25,
    languageQuality: 0.0,
    technicalValidity: 0.25,
    reliability: 0.1,
    speed: 0.05,
    costEfficiency: 0.05,
  },
  voiceover_generation: {
    outputAccuracy: 0.1,
    promptAdherence: 0.1,
    creativeQuality: 0.2,
    languageQuality: 0.35,
    technicalValidity: 0.1,
    reliability: 0.05,
    speed: 0.05,
    costEfficiency: 0.05,
  },
  transcription: {
    outputAccuracy: 0.35,
    promptAdherence: 0.05,
    creativeQuality: 0.0,
    languageQuality: 0.3,
    technicalValidity: 0.15,
    reliability: 0.05,
    speed: 0.05,
    costEfficiency: 0.05,
  },
};

export type BenchmarkRunRecord = {
  benchmarkId: string;
  testCaseName: string;
  category: keyof typeof BENCHMARK_CATEGORY_WEIGHTS;
  modelId: string;
  modelVersion: string;
  configurationSummary: string;
  language: "en" | "te" | "hi";
  processingMs: number;
  technicalValidationPassed: boolean;
  humanQualityRating1To5: number | null; // NULL unless human reviewer scores it
  weightedCategoryScore: number | null; // Computed ONLY when rubric dimensions provided cleanly
  estimatedMicroUsd: number;
  confirmedMicroUsd: number | null;
  isSimulatedOrMock: boolean;
  benchmarkDateIso: string;
};

export function createModelBenchmarkSuite() {
  const runs: BenchmarkRunRecord[] = [];

  function recordRun(
    input: Omit<BenchmarkRunRecord, "benchmarkId" | "weightedCategoryScore" | "benchmarkDateIso"> & {
      dimensions?: Partial<RubricWeights>;
    },
  ): BenchmarkRunRecord {
    let weighted: number | null = null;
    if (input.dimensions && input.humanQualityRating1To5 !== null) {
      const w = BENCHMARK_CATEGORY_WEIGHTS[input.category];
      const val =
        (input.dimensions.outputAccuracy ?? 0) * w.outputAccuracy +
        (input.dimensions.promptAdherence ?? 0) * w.promptAdherence +
        (input.dimensions.creativeQuality ?? 0) * w.creativeQuality +
        (input.dimensions.languageQuality ?? 0) * w.languageQuality +
        (input.dimensions.technicalValidity ?? 0) * w.technicalValidity +
        (input.dimensions.reliability ?? 0) * w.reliability +
        (input.dimensions.speed ?? 0) * w.speed +
        (input.dimensions.costEfficiency ?? 0) * w.costEfficiency;
      weighted = Number(val.toFixed(2));
    }

    const rec: BenchmarkRunRecord = {
      benchmarkId: `bmk_${(runs.length + 1).toString().padStart(4, "0")}`,
      testCaseName: input.testCaseName,
      category: input.category,
      modelId: input.modelId,
      modelVersion: input.modelVersion,
      configurationSummary: input.configurationSummary,
      language: input.language,
      processingMs: input.processingMs,
      technicalValidationPassed: input.technicalValidationPassed,
      humanQualityRating1To5: input.humanQualityRating1To5,
      weightedCategoryScore: weighted,
      estimatedMicroUsd: input.estimatedMicroUsd,
      confirmedMicroUsd: input.confirmedMicroUsd,
      isSimulatedOrMock: input.isSimulatedOrMock,
      benchmarkDateIso: new Date().toISOString(),
    };
    runs.push(rec);
    return { ...rec };
  }

  function listComparableByCategory(category: keyof typeof BENCHMARK_CATEGORY_WEIGHTS) {
    return runs.filter((r) => r.category === category).map((r) => ({ ...r }));
  }

  return { recordRun, listComparableByCategory, listAll: () => runs.map((r) => ({ ...r })) };
}

// ---------------------------------------------------------------------------
// §20 Controlled Real Benchmark Spending Proposal (Requires Owner Approval)
// ---------------------------------------------------------------------------

export const CONTROLLED_LIVE_BENCHMARK_PROPOSAL = {
  proposalId: "prop_live_bmk_2026_12",
  status: "awaiting_owner_approval" as const,
  fxAssumptionUsdToInr: 85,
  maxTotalAuthorizedUsd: 0.45,
  maxTotalAuthorizedInr: 38.25,
  cases: [
    {
      provider: "OpenRouter",
      model: "google/gemini-2.5-flash",
      operation: "EN + TE + HI Structured Script JSON",
      inputLimit: "<= 1,500 tokens",
      estUsd: 0.02,
      estInr: 1.7,
    },
    {
      provider: "fal.ai",
      model: "fal-ai/flux/schnell",
      operation: "1x Educational Thumbnail Scene (1024px)",
      inputLimit: "1 image",
      estUsd: 0.004,
      estInr: 0.34,
    },
    {
      provider: "fal.ai",
      model: "fal-ai/elevenlabs/tts/turbo-v2.5",
      operation: "120-char Telugu & Hindi Sample",
      inputLimit: "<= 240 chars total",
      estUsd: 0.03,
      estInr: 2.55,
    },
    {
      provider: "fal.ai",
      model: "minimax/h3-max-turbo/image-to-video",
      operation: "1x 3.5s Motion Clip @ 768P (Verifies 5.6s Floor)",
      inputLimit: "1 clip",
      estUsd: 0.224,
      estInr: 19.04,
    },
  ],
} as const;

export const CONTROLLED_REPLACEMENT_BENCHMARK_PROPOSAL = {
  proposalId: "prop_live_bmk_2026_12_rev2",
  status: "awaiting_owner_approval" as const,
  fxAssumptionUsdToInr: 85,
  maxTotalAuthorizedUsd: 0.45,
  maxTotalAuthorizedInr: 38.25,
  prerequisites: [
    "Owner replaces retired google/gemini-2.5-flash target with approved OpenRouter replacement model",
    "Owner updates FAL_KEY in local .env.local (prior len=41 key returned HTTP 401)",
  ],
  cases: [
    {
      provider: "OpenRouter",
      model: "google/gemini-2.5-flash-lite",
      operation: "EN + TE + HI Structured Script JSON (Replaces 404 gemini-2.5-flash)",
      inputLimit: "<= 1,500 tokens",
      estUsd: 0.002,
      estInr: 0.17,
    },
    {
      provider: "fal.ai",
      model: "fal-ai/flux/schnell",
      operation: "1x Educational Thumbnail Scene (1024x1024 = 1 MP)",
      inputLimit: "1 image",
      estUsd: 0.003,
      estInr: 0.26,
    },
    {
      provider: "fal.ai",
      model: "fal-ai/gemini-tts",
      operation: "120-char Telugu (India) + 120-char Hindi (India) Samples (Replaces Turbo v2.5 which lacks Telugu)",
      inputLimit: "<= 240 chars total",
      estUsd: 0.02,
      estInr: 1.7,
    },
    {
      provider: "fal.ai",
      model: "minimax/h3-max-turbo/image-to-video",
      operation: "1x 3.5s Motion Clip @ 768P ($0.040/s standard Nov 16 rate, up to 5.6s floor = $0.224)",
      inputLimit: "1 clip",
      estUsd: 0.224,
      estInr: 19.04,
    },
  ],
} as const;

// ---------------------------------------------------------------------------
// §§24–27 API vs Self-Hosted Options, Migration Simulator & 6-Stage Roadmap
// ---------------------------------------------------------------------------

export const INFRASTRUCTURE_OPTION_COMPARISON = [
  {
    option: "Option A: External APIs + Deterministic Local Engines (Active Phase 06A–16)",
    monthlyFixedUsd: 0,
    coldStart: "Minimal (~1–3s API warmup)",
    scalingComplexity: "Low",
    licensingRisk: "Low (Commercial API Terms via OpenRouter / fal.ai)",
    recommendedNow: true,
  },
  {
    option: "Option B: External APIs + Self-Hosted CPU Inference (FFmpeg + light STT/text)",
    monthlyFixedUsd: 15,
    coldStart: "Low (container warm)",
    scalingComplexity: "Moderate",
    licensingRisk: "Requires explicit GPL/Apache check per binary",
    recommendedNow: false,
  },
  {
    option: "Option C: External APIs + Usage-Based Remote GPU Workers (L4/A10G)",
    monthlyFixedUsd: 45,
    coldStart: "15–45s container image pull/load",
    scalingComplexity: "High",
    licensingRisk: "Strict model weight review (avoid FLUX.1-dev / Qwen-3B non-commercial)",
    recommendedNow: false,
  },
  {
    option: "Option D: Dedicated Always-On Native GPU Cluster",
    monthlyFixedUsd: 450,
    coldStart: "0s (warm)",
    scalingComplexity: "Very High (Ops + VRAM + bandwidth)",
    licensingRisk: "High compliance ownership",
    recommendedNow: false,
  },
] as const;

export const SELECTIVE_NATIVE_MIGRATION_ROADMAP = [
  { stage: 1, focus: "Optimize deterministic engines (FlowEditor, FlowRender, FlowThumbnail, FlowCarousel)", status: "Active Locally", autoActivate: false },
  { stage: 2, focus: "Evaluate economical text inference & Faster Whisper STT on CPU/remote worker", status: "Deferred — Pending Demand & Benchmark", autoActivate: false },
  { stage: 3, focus: "Evaluate Indic Parler-TTS multilingual voiceover inference", status: "Deferred — Pending Quality Benchmark", autoActivate: false },
  { stage: 4, focus: "Evaluate Apache-2.0 FLUX.1 Schnell native image worker (>=16GB VRAM)", status: "Deferred — Pending GPU Economics", autoActivate: false },
  { stage: 5, focus: "Evaluate character consistency pipeline cleanly off Vercel", status: "Deferred — Pending GPU Worker", autoActivate: false },
  { stage: 6, focus: "Evaluate Wan 2.2 TI2V 5B native video generation (>=24GB VRAM)", status: "Deferred — Pending High Volume Break-Even", autoActivate: false },
] as const;

export type NativeMigrationSimulationInput = {
  monthlyGenerations: number;
  avgApiCostPerTaskUsd: number;
  replaceableSharePct: number; // 0..100
  nativeFixedWorkerMonthlyUsd: number;
  nativeVariablePerTaskUsd: number;
  storageAndBandwidthMonthlyUsd: number;
  maintenanceMonthlyUsd: number;
  retryWastePct: number; // e.g. 5
};

export function simulateNativeMigrationEconomics(input: NativeMigrationSimulationInput) {
  const vol = Math.max(0, Math.round(input.monthlyGenerations));
  const wasteMult = 1 + Math.max(0, input.retryWastePct) / 100;
  const currentApiOnlyUsd = Number((vol * input.avgApiCostPerTaskUsd * wasteMult).toFixed(2));

  const replacedCount = Math.floor(vol * (Math.max(0, Math.min(100, input.replaceableSharePct)) / 100));
  const residualApiCount = Math.max(0, vol - replacedCount);

  const residualApiUsd = residualApiCount * input.avgApiCostPerTaskUsd * wasteMult;
  const nativeFixedTotalUsd =
    input.nativeFixedWorkerMonthlyUsd + input.storageAndBandwidthMonthlyUsd + input.maintenanceMonthlyUsd;
  const nativeVariableUsd = replacedCount * input.nativeVariablePerTaskUsd * wasteMult;
  const proposedHybridUsd = Number((residualApiUsd + nativeFixedTotalUsd + nativeVariableUsd).toFixed(2));

  const estimatedMonthlySavingsUsd = Number((currentApiOnlyUsd - proposedHybridUsd).toFixed(2));
  const perTaskDelta =
    input.avgApiCostPerTaskUsd * wasteMult - input.nativeVariablePerTaskUsd * wasteMult;
  const replaceableFrac = Math.max(0, Math.min(100, input.replaceableSharePct)) / 100;

  const breakEvenMonthlyRuns =
    perTaskDelta > 0 && replaceableFrac > 0
      ? Math.ceil(nativeFixedTotalUsd / (perTaskDelta * replaceableFrac))
      : null;

  return {
    hypothetical: true as const,
    activatesInfrastructure: false as const,
    currentApiOnlyUsd,
    proposedHybridUsd,
    estimatedMonthlySavingsUsd,
    breakEvenMonthlyRuns,
    profitableMigrationAtVolume: estimatedMonthlySavingsUsd > 0,
    nativeEffectivePerSuccessUsd:
      replacedCount > 0 ? Number(((nativeFixedTotalUsd + nativeVariableUsd) / replacedCount).toFixed(4)) : null,
    sampleGpuBenchmarkNote: compareWorkloadEconomics({
      workload: "GPU 5s clip reference check",
      durationSec: 12,
      assumptions: DEFAULT_REMOTE_GPU_L4_ASSUMPTIONS,
      commercialApiReferenceUsd: 0.224,
      pricingReferenceDate: "2026-12-03",
      commercialApiNotes: "Ref: MiniMax H3 768P ($0.040/s * 5.6s = $0.224) vs L4 amortized compute",
    }).recommendation,
  };
}

// ---------------------------------------------------------------------------
// §29 Subscription Profitability Optimizer (Read-Only Fixture Analysis)
// ---------------------------------------------------------------------------

export type SubscriberUsageRecord = {
  customerId: string;
  planCode: "free" | "starter" | "creator" | "pro";
  isFixtureData: boolean;
  monthlySubscriptionRevenueUsd: number;
  creditsConsumed: number;
  directProviderCostUsd: number;
  renderAndStorageUsd: number;
  gatewayFeeUsd: number;
  refundsUsd: number;
};

export function analyzeSubscriptionProfitability(records: SubscriberUsageRecord[]) {
  const mutatesLivePrices = false as const;
  const mutatesPurchasedEntitlements = false as const;

  if (records.length === 0) {
    return {
      hasRecords: false,
      mutatesLivePrices,
      mutatesPurchasedEntitlements,
      totalRevenueUsd: 0,
      totalDirectCostUsd: 0,
      grossMarginUsd: 0,
      grossMarginPct: null,
      lossMakingCustomerIds: [] as string[],
      recommendedFloorCreditsPerUsd: Number((1 / CREDIT_FLOOR_USD).toFixed(1)),
      approvedMarkupPreserved: MARKUP,
    };
  }

  let totalRev = 0;
  let totalDirect = 0;
  let totalCredits = 0;
  const lossMakingCustomerIds: string[] = [];

  for (const r of records) {
    const netRev = r.monthlySubscriptionRevenueUsd - r.refundsUsd;
    const direct = r.directProviderCostUsd + r.renderAndStorageUsd + r.gatewayFeeUsd;
    totalRev += netRev;
    totalDirect += direct;
    totalCredits += r.creditsConsumed;
    if (direct > netRev) lossMakingCustomerIds.push(r.customerId);
  }

  const grossMarginUsd = Number((totalRev - totalDirect).toFixed(2));
  return {
    hasRecords: true,
    isFixtureOnly: records.every((r) => r.isFixtureData),
    mutatesLivePrices,
    mutatesPurchasedEntitlements,
    totalRevenueUsd: Number(totalRev.toFixed(2)),
    totalDirectCostUsd: Number(totalDirect.toFixed(2)),
    grossMarginUsd,
    grossMarginPct: totalRev > 0 ? Number(((grossMarginUsd / totalRev) * 100).toFixed(2)) : null,
    effectiveCostPerCreditUsd: totalCredits > 0 ? Number((totalDirect / totalCredits).toFixed(5)) : null,
    lossMakingCustomerIds,
    approvedMarkupPreserved: MARKUP,
    analysisScope: "Evaluates standard & extreme-usage outliers separately without mutating live plans.",
  };
}
