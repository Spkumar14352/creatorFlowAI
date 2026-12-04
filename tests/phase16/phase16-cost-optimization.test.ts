import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import {
  PROVIDER_PRICING_DISCREPANCY_REGISTER,
  assertServerGenerationCostSafety,
  auditPromptTokenOptimization,
  buildAiModelIntelligenceRegistry,
  buildCustomerCostPreview,
  checkChargeableExposureGuard,
  compare60sVideoStrategyCosts,
  computeMultilingualCostComparison,
  createProviderReliabilityGuard,
  createScopedAssetReuseRegistry,
} from "../../src/lib/production/model-intelligence.ts";
import {
  BENCHMARK_CATEGORY_WEIGHTS,
  CONTROLLED_LIVE_BENCHMARK_PROPOSAL,
  CONTROLLED_REPLACEMENT_BENCHMARK_PROPOSAL,
  SELECTIVE_NATIVE_MIGRATION_ROADMAP,
  analyzeSubscriptionProfitability,
  createModelBenchmarkSuite,
  simulateNativeMigrationEconomics,
} from "../../src/lib/production/model-benchmarking.ts";
import { MOTION_MODELS, motionClipCredits } from "../../src/lib/motion-clips.ts";
import { routeProductionEngine } from "../../src/lib/production/engine-router.ts";
import { updateSceneSelectively, convertScriptToStoryboardScenes, createInitialScriptDocument } from "../../src/lib/production/studio-models.ts";
import { InMemoryCreditLedger } from "../../src/lib/production/credit-integrity.ts";
import { CREDIT_FLOOR_USD, MARKUP } from "../../src/lib/model-catalog.ts";

const ROOT = resolve(process.cwd());

test("Scenario A & Pricing Discrepancy Audit (§35, §8): 60s Strategy Cost Comparison & MiniMax 5.6s Floor Guard", () => {
  // Pricing Discrepancy audit records MiniMax 3.5s -> 5.6s floor & blocks unpriced exposure
  const disc1 = PROVIDER_PRICING_DISCREPANCY_REGISTER.find((d) => d.id === "DISC-01");
  assert.ok(disc1);
  assert.equal(disc1.verifiedBillingReality.includes("5.6s"), true);

  const registry = buildAiModelIntelligenceRegistry({ envPresent: { OPENROUTER_API_KEY: true, FAL_KEY: true } });
  const qwen = registry.find((m) => m.modelId === "flowwriter-qwen-native");
  assert.ok(qwen);
  assert.equal(qwen.lifecycleStatus, "Deferred native inference");

  // 60s video strategy comparison: Economy <= Smart Hybrid < Cinematic
  const strategies = compare60sVideoStrategyCosts({ durationSec: 60, scenesCount: 12 });
  assert.equal(strategies.length, 3);
  const econ = strategies.find((s) => s.strategy === "economy")!;
  const hybrid = strategies.find((s) => s.strategy === "hybrid_pro")!;
  const cine = strategies.find((s) => s.strategy === "full_cinematic")!;
  assert.equal(econ.generatedMotionClipsCount, 0);
  assert.equal(hybrid.estimatedProviderMicroUsd > econ.estimatedProviderMicroUsd, true);
  assert.equal(cine.estimatedProviderMicroUsd > hybrid.estimatedProviderMicroUsd, true);

  // Customer cost preview hides confidential provider margins
  const preview = buildCustomerCostPreview({
    strategy: "economy",
    selectedModelId: "flowwriter-mock",
    operation: "60s Story Draft",
    estimatedCredits: econ.estimatedCustomerCredits,
    availableCredits: 500,
    reusableAssetsAvailable: 2,
  });
  assert.equal(preview.exposesConfidentialProviderMargins, false);
});

test("Scenario B & Asset Reuse (§35, §§14, 16, 17): 5-Scene Selective Regeneration, Scoped Cache & Citation-Safe Prompt Optimization", async () => {
  const doc = createInitialScriptDocument({ projectId: "p16", title: "5-Scene Project", primaryLanguage: "en" });
  while (doc.scenes.length < 5) {
    doc.scenes.push({ ...doc.scenes[0], id: `sc_${doc.scenes.length + 1}`, sceneNumber: doc.scenes.length + 1 });
  }
  const scenes = convertScriptToStoryboardScenes(doc);
  const origSiblingHashes = [scenes[0], scenes[1], scenes[3], scenes[4]].map((s) => s.snapshotHash);
  const origTargetHash = scenes[2].snapshotHash;

  const updatedScenes = updateSceneSelectively(scenes, scenes[2].id, {
    imagePrompt: "Updated crisp macro camera motion over notebook",
  });
  assert.notEqual(updatedScenes[2].snapshotHash, origTargetHash);
  assert.deepEqual(
    [updatedScenes[0], updatedScenes[1], updatedScenes[3], updatedScenes[4]].map((s) => s.snapshotHash),
    origSiblingHashes,
  );

  const ledger = new InMemoryCreditLedger({ creator_1: 100 });
  const rsv = await ledger.reserve({ userId: "creator_1", amount: 5, action: "selective_scene_regen", idempotencyKey: "regen_sc3" });
  assert.equal(rsv.ok, true);
  assert.equal(ledger.getBalance("creator_1"), 95);

  // Scoped cache prevents cross-workspace leaks, honors revocation & forceFresh
  const reuse = createScopedAssetReuseRegistry();
  const key = reuse.put({
    workspaceId: "ws_1",
    inputHash: "h_scene_3",
    modelId: "fal-ai/flux/schnell",
    modelVersion: "v1",
    promptVersion: "p2",
    assetRef: "/vault/sc3.png",
    avoidedMicroUsd: 4000,
  });
  assert.equal(reuse.lookup({ requestingWorkspaceId: "ws_2", inputHash: "h_scene_3", modelId: "fal-ai/flux/schnell", modelVersion: "v1", promptVersion: "p2" }).hit, false);
  assert.equal(reuse.lookup({ requestingWorkspaceId: "ws_1", inputHash: "h_scene_3", modelId: "fal-ai/flux/schnell", modelVersion: "v1", promptVersion: "p2", forceFreshGeneration: true }).hit, false);
  reuse.revoke(key);
  assert.equal(reuse.lookup({ requestingWorkspaceId: "ws_1", inputHash: "h_scene_3", modelId: "fal-ai/flux/schnell", modelVersion: "v1", promptVersion: "p2" }).hit, false);

  const tokCheck = auditPromptTokenOptimization({
    rawPrompt: "System instructions repeat... Source data study 2026 [1] https://example.org/data repeated metadata...",
    compactTemplatePrompt: "Study 2026 [1] https://example.org/data concise structure",
  });
  assert.equal(tokCheck.citationsPreserved, true);
  assert.equal(tokCheck.tokensReduced > 0, true);
});

test("Scenario C (§35, §15): Multilingual Master Cost Allocation Prevents Visual Double Counting", () => {
  const res = computeMultilingualCostComparison({
    sharedMasterVisualMicroUsd: 400_000,
    perLanguageAudioAndTranslateMicroUsd: { en: 40_000, te: 55_000, hi: 50_000 },
    perLanguageRenderMicroUsd: 5_000,
  });
  assert.equal(res.doubleCountingVisualsPrevented, true);
  assert.equal(res.sharedMasterTotalMicroUsd, 560_000);
  assert.equal(res.duplicatedVisualTotalMicroUsd, 1_360_000);
  assert.equal(res.avoidedVisualRegenerationMicroUsd, 800_000);
});

test("Scenario D, E & F (§35, §§11, 21): Engine Router V2, Missing Pricing Block & Provider Circuit Breaker", () => {
  // Missing pricing exposure blocks execution cleanly
  const unpriced = checkChargeableExposureGuard({
    modelId: "experimental/unpriced-preview",
    unitPriceUsd: null,
    units: 1,
    maxAuthorizedMicroUsd: 500_000,
  });
  assert.equal(unpriced.allowed, false);

  // Router blocks model whose verified pricing is unknown
  const blockedRouter = routeProductionEngine(
    {
      capability: "text_generation",
      productionMode: "premium_api",
      qualityStrategy: "economy",
      language: "en",
      preferredModelId: "experimental/unpriced-preview",
      userTier: "pro",
    },
    {
      envPresent: { OPENROUTER_API_KEY: true },
      hasNvidiaGpu: false,
      availableVramGb: 0,
      hasFfmpeg: true,
      allowLiveExternalApis: true,
      allowMockEngines: false,
      modelPricingKnown: { "openai/gpt-5.5": false, "google/gemini-2.5-flash": false },
    },
  );
  assert.equal(blockedRouter.ok, false);

  // Scenario F — Uncertain completion opens circuit breaker & blocks silent retries/fallbacks
  const rel = createProviderReliabilityGuard(3);
  const f1 = rel.recordFailure({ provider: "OpenRouter", timedOut: true, uncertainCompletion: true, failedExpenseMicroUsd: 25_000 });
  assert.equal(f1.circuitOpen, true);
  assert.equal(f1.autoRetryBlocked, true);
  assert.equal(f1.silentProviderFallbackBlocked, true);

  const circuitBlocked = routeProductionEngine(
    {
      capability: "scriptwriting",
      productionMode: "premium_api",
      qualityStrategy: "economy",
      language: "te",
      userTier: "pro",
    },
    {
      envPresent: { OPENROUTER_API_KEY: true },
      hasNvidiaGpu: false,
      availableVramGb: 0,
      hasFfmpeg: true,
      allowLiveExternalApis: true,
      allowMockEngines: false,
      openCircuitProviders: { OpenRouter: true },
    },
  );
  assert.equal(circuitBlocked.ok, false);
});

test("Scenario G, H, I & J (§35, §§18–29): Benchmarks, Migration Break-Even, Profitability & Emergency Budget Stop", async () => {
  // Scenario G — Category-weighted Benchmark Suite (explicitly labeled mock)
  assert.equal(Math.abs(Object.values(BENCHMARK_CATEGORY_WEIGHTS.scriptwriting).reduce((a, b) => a + b, 0) - 1) < 0.001, true);
  const suite = createModelBenchmarkSuite();
  const run = suite.recordRun({
    testCaseName: "Telugu Hook JSON",
    category: "scriptwriting",
    modelId: "flowwriter-mock",
    modelVersion: "phase03",
    configurationSummary: "INR 0 offline mock",
    language: "te",
    processingMs: 18,
    technicalValidationPassed: true,
    humanQualityRating1To5: 4,
    dimensions: { outputAccuracy: 4, promptAdherence: 4, creativeQuality: 4, languageQuality: 4, technicalValidity: 5, reliability: 5, speed: 5, costEfficiency: 5 },
    estimatedMicroUsd: 0,
    confirmedMicroUsd: 0,
    isSimulatedOrMock: true,
  });
  assert.equal(run.isSimulatedOrMock, true);
  assert.equal((run.weightedCategoryScore ?? 0) > 4, true);
  assert.equal(CONTROLLED_LIVE_BENCHMARK_PROPOSAL.status, "awaiting_owner_approval");

  // Scenario H — Migration Simulator & Zero-Volume Safety
  const zeroVol = simulateNativeMigrationEconomics({
    monthlyGenerations: 0,
    avgApiCostPerTaskUsd: 0.05,
    replaceableSharePct: 50,
    nativeFixedWorkerMonthlyUsd: 60,
    nativeVariablePerTaskUsd: 0.01,
    storageAndBandwidthMonthlyUsd: 10,
    maintenanceMonthlyUsd: 10,
    retryWastePct: 0,
  });
  assert.equal(zeroVol.hypothetical, true);
  assert.equal(zeroVol.activatesInfrastructure, false);
  assert.equal(zeroVol.profitableMigrationAtVolume, false);

  const highVol = simulateNativeMigrationEconomics({
    monthlyGenerations: 5000,
    avgApiCostPerTaskUsd: 0.08,
    replaceableSharePct: 60,
    nativeFixedWorkerMonthlyUsd: 45,
    nativeVariablePerTaskUsd: 0.012,
    storageAndBandwidthMonthlyUsd: 8,
    maintenanceMonthlyUsd: 10,
    retryWastePct: 4,
  });
  assert.equal(highVol.profitableMigrationAtVolume, true);
  assert.equal(SELECTIVE_NATIVE_MIGRATION_ROADMAP.length, 6);

  // Scenario I — Subscription Profitability (preserves CREDIT_FLOOR_USD & MARKUP)
  const prof = analyzeSubscriptionProfitability([
    { customerId: "c_avg", planCode: "creator", isFixtureData: true, monthlySubscriptionRevenueUsd: 19, creditsConsumed: 500, directProviderCostUsd: 3.2, renderAndStorageUsd: 0.5, gatewayFeeUsd: 0.4, refundsUsd: 0 },
    { customerId: "c_heavy", planCode: "creator", isFixtureData: true, monthlySubscriptionRevenueUsd: 19, creditsConsumed: 2200, directProviderCostUsd: 21.5, renderAndStorageUsd: 1.5, gatewayFeeUsd: 0.4, refundsUsd: 0 },
  ]);
  assert.equal(prof.mutatesLivePrices, false);
  assert.equal(prof.mutatesPurchasedEntitlements, false);
  assert.equal(prof.lossMakingCustomerIds.includes("c_heavy"), true);
  assert.equal(CREDIT_FLOOR_USD, 0.0108);
  assert.equal(MARKUP, 2.0);

  // Scenario J & Migration SQL check
  const budgetLedger = new InMemoryCreditLedger({ u_org: 20 });
  const okReserve = await budgetLedger.reserve({ userId: "u_org", amount: 15, action: "wf_a", idempotencyKey: "wf_1", projectBudgetRemaining: 15 });
  const overBudget = await budgetLedger.reserve({ userId: "u_org", amount: 5, action: "wf_a_extra", idempotencyKey: "wf_2", projectBudgetRemaining: 0 });
  assert.equal(okReserve.ok, true);
  assert.equal(overBudget.ok, false);

  const sql = readFileSync(resolve(ROOT, "supabase/migrations/20261202000700_phase16_cost_benchmarks.sql"), "utf8");
  assert.equal(sql.includes("ENABLE ROW LEVEL SECURITY"), true);
  assert.equal(sql.includes("ai_model_benchmarks"), true);
});

test("Server Integration, Corrected MiniMax 768P Pricing, Gitignore & Replacement Proposal (§§2, 3, 5, 6)", () => {
  // 1. MiniMax H3 768P Nov 16 standard rate ($0.040/s * 5.6s = $0.224 -> 42 credits)
  assert.equal(MOTION_MODELS.standard.usdPerSecond, 0.04);
  assert.equal(motionClipCredits("standard", 3.5), 42);

  // 2. Server preflight guard blocks missing pricing & over-budget exposure
  const missingPrice = assertServerGenerationCostSafety({
    provider: "test-provider",
    modelId: "experimental/unpriced-preview",
    unitPriceUsd: null,
    units: 1,
  });
  assert.equal(missingPrice.allowed, false);
  const overCap = assertServerGenerationCostSafety({
    provider: "test-provider",
    modelId: "fal-ai/kling-video",
    unitPriceUsd: 0.7,
    units: 1,
  });
  assert.equal(overCap.allowed, false);

  // 3. Actual API server routes enforce assertServerGenerationCostSafety
  for (const relPath of [
    "src/routes/api/generate-image.ts",
    "src/routes/api/generate-video-clip.ts",
    "src/routes/api/tts.ts",
    "src/lib/model-studio.functions.ts",
  ]) {
    const src = readFileSync(resolve(ROOT, relPath), "utf8");
    assert.equal(src.includes("assertServerGenerationCostSafety"), true, `${relPath} must wire Phase 16 server safety guard`);
  }

  // 4. .gitignore blocks bare .env and nested **/.env while keeping !.env.example
  const gitignore = readFileSync(resolve(ROOT, ".gitignore"), "utf8");
  assert.equal(/(^|\r?\n)\.env(\r?\n|$)/.test(gitignore), true);
  assert.equal(gitignore.includes("**/.env"), true);
  assert.equal(gitignore.includes("!.env.example"), true);

  // 5. Replacement benchmark proposal awaits owner approval & stays <= $0.45
  assert.equal(CONTROLLED_REPLACEMENT_BENCHMARK_PROPOSAL.status, "awaiting_owner_approval");
  const revSum = CONTROLLED_REPLACEMENT_BENCHMARK_PROPOSAL.cases.reduce((s, c) => s + c.estUsd, 0);
  assert.equal(revSum <= CONTROLLED_REPLACEMENT_BENCHMARK_PROPOSAL.maxTotalAuthorizedUsd, true);
});
