/**
 * Phase 16 — Centralized AI Model Intelligence Registry, Pricing Discrepancy Audit,
 * Multi-Level Production Cost Intelligence, Strategy Cost Comparison (Economy / Smart Hybrid / Cinematic),
 * Scene-Level Optimizer, Scoped Asset Reuse Registry, Prompt Token Optimizer,
 * and Provider Reliability Circuit Breakers (§§6–17, §21, §§31–32).
 *
 * Financial & Security Guardrails:
 *  - Preserves CREDIT_FLOOR_USD = 0.0108 and MARKUP = 2.0 untouched.
 *  - Performs cost accumulation strictly in integer micro-USD (1 USD = 1,000,000 micro-USD).
 *  - Never treats missing provider pricing (`null` / unknown) as $0; blocks billable runs cleanly.
 *  - Never marks external adapters "API available and verified" until actually live-verified.
 *  - Never strips research citations (`[1]`, `https://...`) during prompt optimization.
 *  - Blocks automatic retries when provider billing status is `uncertainCompletion === true`.
 */

import { CREDIT_FLOOR_USD, MARKUP } from "@/lib/model-catalog";
import { MOTION_MODELS, keyMomentClipCount } from "@/lib/motion-clips";
import type { EngineCategory, QualityStrategy } from "./contracts";
import { UNIFIED_MODEL_CATALOG, type CatalogModelEntry } from "./model-catalog";

export type ModelLifecycleStatus =
  | "API available and verified"
  | "Configuration required"
  | "Mock tested"
  | "Temporarily unavailable"
  | "Deferred native inference"
  | "Deprecated"
  | "Retired"
  | "Awaiting benchmark";

export type ModelIntelligenceRecord = {
  modelId: string;
  displayName: string;
  provider: string;
  modelVersion: string;
  engineCategory: EngineCategory;
  lifecycleStatus: ModelLifecycleStatus;
  billingUnit: string;
  providerPriceUsd: number | null;
  providerPriceMicroUsd: number | null;
  originalCurrency: "USD";
  pricingSource: string;
  effectiveDate: string;
  lastVerifiedDate: string;
  estimatedCustomerCreditsPerUnit: number | null;
  allowedPlans: string[];
  commercialLicensingStatus: string;
  supportedLanguages: string[];
  supportedResolutions: string[];
  maxDurationSec: number | null;
  lastLiveVerifiedIso: string | null;
};

export type PricingDiscrepancyFinding = {
  id: string;
  modelId: string;
  provider: string;
  legacyAssumption: string;
  verifiedBillingReality: string;
  financialRisk: "high" | "medium" | "low";
  remediationRule: string;
  verifiedDate: string;
};

/**
 * Empirically audited pricing discrepancies found in local adapters & catalogs (§8).
 */
export const PROVIDER_PRICING_DISCREPANCY_REGISTER: readonly PricingDiscrepancyFinding[] = [
  {
    id: "DISC-01",
    modelId: MOTION_MODELS.standard.endpoint,
    provider: "fal.ai (MiniMax H3 Turbo)",
    legacyAssumption: "Naive/promo calcs: 3.5s * $0.01875/s = $0.0656/clip or promo floor $0.105/clip",
    verifiedBillingReality:
      "Standard Nov 16 2026 rates are 480P=$0.025/s, 768P=$0.040/s, 1080P=$0.080/s; output runs +0.7s longer & app sends 768P. At 5.6s floor * $0.040/s = $0.224/clip.",
    financialRisk: "high",
    remediationRule: "Bill max(requestedSec, 5.6s) * $0.040/s (768P standard) in motion-clips.ts & server routes before credit reservation.",
    verifiedDate: "2026-12-03",
  },
  {
    id: "DISC-02",
    modelId: "minimax/h3-max-turbo & fal-ai/kling-video",
    provider: "fal.ai",
    legacyAssumption: "Defined separately in src/lib/motion-clips.ts outside UNIFIED_MODEL_CATALOG.",
    verifiedBillingReality: "Both models have distinct minBilledSeconds / fixedDurations ([5, 10]) rules vs Seedance linear seconds.",
    financialRisk: "medium",
    remediationRule: "Unified via AI Model Intelligence Registry so engine preflights inspect minimum clip floors.",
    verifiedDate: "2026-12-03",
  },
  {
    id: "DISC-03",
    modelId: "google/gemini-2.5-flash & claude-sonnet-4",
    provider: "OpenRouter",
    legacyAssumption: "Token estimates without hard ceiling cap on retries.",
    verifiedBillingReality: "Prompt token bloat & structured-JSON retries expand cost unless bounded by context & retry guards.",
    financialRisk: "medium",
    remediationRule: "Enforce token budget audit & zero auto-retry on uncertain billing completion.",
    verifiedDate: "2026-12-03",
  },
  {
    id: "DISC-04",
    modelId: "STT_PROVIDER (unconfigured)",
    provider: "Not Configured",
    legacyAssumption: "Could be misassumed $0 if missing.",
    verifiedBillingReality: "Unconfigured in .env.local; automatic audio STT disabled.",
    financialRisk: "low",
    remediationRule: "Mark pricing & capability unavailable cleanly rather than $0.",
    verifiedDate: "2026-12-03",
  },
  {
    id: "DISC-05",
    modelId: "google/gemini-2.5-flash",
    provider: "OpenRouter",
    legacyAssumption: "Used as default mapped LLM across ai-provider.ts & registry.server.ts.",
    verifiedBillingReality: "Live OpenRouter probe returned HTTP 404 (no provider serves google/gemini-2.5-flash anymore). Replacement candidates (google/gemini-2.5-flash-lite $0.10/$0.40 per 1M, google/gemini-3-flash-preview $0.50/$3.00 per 1M) await owner approval.",
    financialRisk: "high",
    remediationRule: "Mark retired/unavailable in registry and request owner approval before switching production LLM default.",
    verifiedDate: "2026-12-03",
  },
  {
    id: "DISC-06",
    modelId: "fal-ai/elevenlabs/tts/turbo-v2.5",
    provider: "fal.ai",
    legacyAssumption: "Phase 16 proposal Draft listed Turbo v2.5 for Telugu & Hindi sample.",
    verifiedBillingReality: "Supports Hindi (hi) among 32 languages; EXCLUDES Telugu (te). App /api/tts routes Telugu to eleven-v3 (2x price), while fal-ai/gemini-tts OpenAPI schema natively lists Telugu (India) and Hindi (India).",
    financialRisk: "medium",
    remediationRule: "Skip Telugu calls on Turbo v2.5; submit replacement benchmark proposal for fal-ai/gemini-tts before live execution.",
    verifiedDate: "2026-12-03",
  },
];

export function evaluateModelLifecycleStatus(
  entry: CatalogModelEntry,
  opts?: {
    envPresent?: Record<string, boolean>;
    liveVerifiedModelIds?: Set<string>;
    temporarilyUnavailableIds?: Set<string>;
  },
): ModelLifecycleStatus {
  if (entry.implementationStatus === "disabled") return "Deprecated";
  if (opts?.temporarilyUnavailableIds?.has(entry.id)) return "Temporarily unavailable";
  if (!entry.isExternalPaidApi) {
    if (entry.implementationStatus === "mock_only") return "Mock tested";
    if (entry.implementationStatus === "requires_hardware" || entry.availability === "planned") {
      return "Deferred native inference";
    }
    return "Awaiting benchmark";
  }
  const env = opts?.envPresent ?? {};
  const needsOpenRouter = entry.engineId.includes("openrouter");
  const needsFal = entry.engineId.includes("fal");
  const keyOk = (needsOpenRouter && Boolean(env.OPENROUTER_API_KEY)) || (needsFal && Boolean(env.FAL_KEY));
  if (!keyOk) return "Configuration required";
  if (opts?.liveVerifiedModelIds?.has(entry.id)) return "API available and verified";
  return "Awaiting benchmark";
}

export function buildAiModelIntelligenceRegistry(opts?: {
  envPresent?: Record<string, boolean>;
  liveVerifiedModelIds?: Set<string>;
  temporarilyUnavailableIds?: Set<string>;
}): ModelIntelligenceRecord[] {
  const fromUnified: ModelIntelligenceRecord[] = UNIFIED_MODEL_CATALOG.map((m) => {
    const micro = m.pricingKnown && m.unitPriceUsd !== null ? Math.round(m.unitPriceUsd * 1_000_000) : null;
    const credits =
      m.pricingKnown && m.unitPriceUsd !== null
        ? m.unitPriceUsd === 0
          ? 0
          : Math.max(1, Math.ceil((m.unitPriceUsd * MARKUP) / CREDIT_FLOOR_USD))
        : null;
    return {
      modelId: m.id,
      displayName: m.displayName,
      provider: m.provider,
      modelVersion: m.version,
      engineCategory: m.category,
      lifecycleStatus: evaluateModelLifecycleStatus(m, opts),
      billingUnit: m.billingUnit,
      providerPriceUsd: m.unitPriceUsd,
      providerPriceMicroUsd: micro,
      originalCurrency: "USD",
      pricingSource: m.isExternalPaidApi ? "Configured adapter catalog (static ref)" : "Local / Native estimate",
      effectiveDate: m.pricingEffectiveDate,
      lastVerifiedDate: "2026-12-03",
      estimatedCustomerCreditsPerUnit: credits,
      allowedPlans: [...m.tierEligibility],
      commercialLicensingStatus: m.licensingStatus,
      supportedLanguages: [...m.languages],
      supportedResolutions: [...m.resolutions],
      maxDurationSec: m.maxDurationSec,
      lastLiveVerifiedIso: opts?.liveVerifiedModelIds?.has(m.id) ? new Date().toISOString() : null,
    };
  });

  // Include motion-clips.ts models explicitly so there are zero blind spots (§8)
  for (const motion of Object.values(MOTION_MODELS)) {
    const clipFloorUsd = Number((motion.usdPerSecond * motion.minBilledSeconds).toFixed(6));
    fromUnified.push({
      modelId: motion.endpoint,
      displayName: motion.label,
      provider: "fal.ai (Motion Pipeline)",
      modelVersion: motion.tier,
      engineCategory: "video_generation",
      lifecycleStatus: opts?.envPresent?.FAL_KEY
        ? opts?.liveVerifiedModelIds?.has(motion.endpoint)
          ? "API available and verified"
          : "Awaiting benchmark"
        : "Configuration required",
      billingUnit: `second (min ${motion.minBilledSeconds}s floor)`,
      providerPriceUsd: clipFloorUsd,
      providerPriceMicroUsd: Math.round(clipFloorUsd * 1_000_000),
      originalCurrency: "USD",
      pricingSource: "src/lib/motion-clips.ts verified floor",
      effectiveDate: "2026-11-19",
      lastVerifiedDate: "2026-12-03",
      estimatedCustomerCreditsPerUnit: Math.max(1, Math.ceil((clipFloorUsd * MARKUP) / CREDIT_FLOOR_USD)),
      allowedPlans: motion.tier === "premium" ? ["creator", "pro"] : ["starter", "creator", "pro"],
      commercialLicensingStatus: "commercial_api_terms",
      supportedLanguages: ["en"],
      supportedResolutions: ["720p"],
      maxDurationSec: motion.maxSeconds,
      lastLiveVerifiedIso: null,
    });
  }

  return fromUnified;
}

export function checkChargeableExposureGuard(input: {
  modelId: string;
  unitPriceUsd: number | null;
  units: number;
  maxAuthorizedMicroUsd: number;
}): { allowed: boolean; maxExposureMicroUsd: number | null; reason?: string } {
  if (input.unitPriceUsd === null || !Number.isFinite(input.unitPriceUsd) || input.unitPriceUsd < 0) {
    return {
      allowed: false,
      maxExposureMicroUsd: null,
      reason: `Blocked "${input.modelId}": provider pricing unavailable (never assumed $0).`,
    };
  }
  const exposure = Math.round(input.unitPriceUsd * Math.max(1, input.units) * 1_000_000);
  if (exposure > input.maxAuthorizedMicroUsd) {
    return {
      allowed: false,
      maxExposureMicroUsd: exposure,
      reason: `Blocked "${input.modelId}": exposure ${exposure} micro-USD exceeds authorized ceiling ${input.maxAuthorizedMicroUsd}.`,
    };
  }
  return { allowed: true, maxExposureMicroUsd: exposure };
}

// ---------------------------------------------------------------------------
// §§10, 13, 15 Strategy Comparison (60s Video) & Multilingual Master Math
// ---------------------------------------------------------------------------

export type VideoStrategyCostComparison = {
  strategy: QualityStrategy;
  label: string;
  targetDurationSec: number;
  aiMotionSec: number;
  generatedImagesCount: number;
  generatedMotionClipsCount: number;
  narrationChars: number;
  estimatedProviderMicroUsd: number;
  estimatedCustomerCredits: number;
  limitations: string;
};

export function compare60sVideoStrategyCosts(input?: { durationSec?: number; scenesCount?: number }): VideoStrategyCostComparison[] {
  const durationSec = input?.durationSec ?? 60;
  const scenesCount = input?.scenesCount ?? 12;
  const beatCount = Math.ceil(durationSec / 3.5);
  const stdFloorUsd = MOTION_MODELS.standard.usdPerSecond * MOTION_MODELS.standard.minBilledSeconds;
  const premFloorUsd = MOTION_MODELS.premium.usdPerSecond * MOTION_MODELS.premium.minBilledSeconds;
  const narrationChars = durationSec * 14;
  const ttsUsd = (0.1 * narrationChars) / 1000;
  const stillUsd = 0.004;

  const buildRow = (
    strategy: QualityStrategy,
    label: string,
    imgCount: number,
    clipCount: number,
    clipUnitUsd: number,
    clipSecEach: number,
    limitations: string,
  ): VideoStrategyCostComparison => {
    const providerUsd = imgCount * stillUsd + clipCount * clipUnitUsd + ttsUsd + 0.005;
    return {
      strategy,
      label,
      targetDurationSec: durationSec,
      aiMotionSec: Number((clipCount * clipSecEach).toFixed(1)),
      generatedImagesCount: imgCount,
      generatedMotionClipsCount: clipCount,
      narrationChars,
      estimatedProviderMicroUsd: Math.round(providerUsd * 1_000_000),
      estimatedCustomerCredits: Math.max(1, Math.ceil((providerUsd * MARKUP) / CREDIT_FLOOR_USD)),
      limitations,
    };
  };

  const keyClips = keyMomentClipCount(beatCount);
  return [
    buildRow(
      "economy",
      "Economy (Uploaded/Stock + Stills + Deterministic Pan/Zoom)",
      Math.min(scenesCount, 6),
      0,
      0,
      0,
      "Uses deterministic Ken Burns / FFmpeg transitions rather than AI motion.",
    ),
    buildRow(
      "hybrid_pro",
      "Smart Hybrid (Key-Moment MiniMax Motion + Stills)",
      scenesCount,
      keyClips,
      stdFloorUsd,
      MOTION_MODELS.standard.minBilledSeconds,
      "Bills 5.6s floor per MiniMax H3 motion clip; static beats use deterministic motion.",
    ),
    buildRow(
      "full_cinematic",
      "Cinematic (Full Beat Kling/Seedance Generative Motion)",
      scenesCount,
      scenesCount,
      premFloorUsd,
      MOTION_MODELS.premium.minBilledSeconds,
      "Highest variable spend; gated strictly behind explicit budget ceiling.",
    ),
  ];
}

export function computeMultilingualCostComparison(input: {
  sharedMasterVisualMicroUsd: number;
  perLanguageAudioAndTranslateMicroUsd: Record<"en" | "te" | "hi", number>;
  perLanguageRenderMicroUsd: number;
}) {
  const langs: Array<"en" | "te" | "hi"> = ["en", "te", "hi"];
  const incrementalLangs = langs.reduce(
    (s, l) => s + input.perLanguageAudioAndTranslateMicroUsd[l] + input.perLanguageRenderMicroUsd,
    0,
  );
  const sharedMasterTotalMicroUsd = input.sharedMasterVisualMicroUsd + incrementalLangs;
  const duplicatedVisualTotalMicroUsd = input.sharedMasterVisualMicroUsd * langs.length + incrementalLangs;
  const avoidedMicroUsd = Math.max(0, duplicatedVisualTotalMicroUsd - sharedMasterTotalMicroUsd);

  return {
    doubleCountingVisualsPrevented: true as const,
    sharedMasterTotalMicroUsd,
    duplicatedVisualTotalMicroUsd,
    avoidedVisualRegenerationMicroUsd: avoidedMicroUsd,
    breakdownByLanguage: langs.map((l) => ({
      language: l,
      incrementalAudioTranslateMicroUsd: input.perLanguageAudioAndTranslateMicroUsd[l],
      renderMicroUsd: input.perLanguageRenderMicroUsd,
    })),
  };
}

// ---------------------------------------------------------------------------
// §§14, 16, 17, 21, 31 Scene Optimizer, Scoped Cache, Tokens & Circuit Breaker
// ---------------------------------------------------------------------------

export function createScopedAssetReuseRegistry() {
  const entries = new Map<
    string,
    {
      cacheKey: string;
      workspaceId: string;
      assetRef: string;
      avoidedMicroUsd: number;
      revoked: boolean;
      expiresAtIso: string | null;
    }
  >();

  function put(input: {
    workspaceId: string;
    inputHash: string;
    modelId: string;
    modelVersion: string;
    promptVersion: string;
    assetRef: string;
    avoidedMicroUsd: number;
    expiresAtIso?: string | null;
  }) {
    const key = `${input.workspaceId}::${input.inputHash}::${input.modelId}@${input.modelVersion}::${input.promptVersion}`;
    entries.set(key, {
      cacheKey: key,
      workspaceId: input.workspaceId,
      assetRef: input.assetRef,
      avoidedMicroUsd: Math.max(0, Math.round(input.avoidedMicroUsd)),
      revoked: false,
      expiresAtIso: input.expiresAtIso ?? null,
    });
    return key;
  }

  function lookup(input: {
    requestingWorkspaceId: string;
    inputHash: string;
    modelId: string;
    modelVersion: string;
    promptVersion: string;
    forceFreshGeneration?: boolean;
  }) {
    if (input.forceFreshGeneration) return { hit: false as const, reason: "fresh_generation_requested" as const };
    const key = `${input.requestingWorkspaceId}::${input.inputHash}::${input.modelId}@${input.modelVersion}::${input.promptVersion}`;
    const found = entries.get(key);
    if (!found || found.workspaceId !== input.requestingWorkspaceId) {
      return { hit: false as const, reason: "miss" as const };
    }
    if (found.revoked) return { hit: false as const, reason: "revoked" as const };
    if (found.expiresAtIso && Date.now() > new Date(found.expiresAtIso).getTime()) {
      return { hit: false as const, reason: "expired" as const };
    }
    return { hit: true as const, entry: { ...found } };
  }

  function revoke(cacheKey: string) {
    const found = entries.get(cacheKey);
    if (found) found.revoked = true;
  }

  return { put, lookup, revoke };
}

export function auditPromptTokenOptimization(input: {
  rawPrompt: string;
  compactTemplatePrompt: string;
}) {
  const origCitations = input.rawPrompt.match(/\[\d+\]|https?:\/\/[^\s)]+/g) ?? [];
  const citationsPreserved = origCitations.every((c) => input.compactTemplatePrompt.includes(c));
  const estTokensBefore = Math.ceil(input.rawPrompt.length / 4);
  const estTokensAfter = Math.ceil(input.compactTemplatePrompt.length / 4);
  return {
    citationsPreserved,
    estTokensBefore,
    estTokensAfter,
    tokensReduced: Math.max(0, estTokensBefore - estTokensAfter),
  };
}

export function buildCustomerCostPreview(input: {
  strategy: QualityStrategy;
  selectedModelId: string;
  operation: string;
  estimatedCredits: number;
  availableCredits: number;
  reusableAssetsAvailable: number;
}) {
  return {
    strategy: input.strategy,
    selectedModelId: input.selectedModelId,
    operation: input.operation,
    estimatedCredits: input.estimatedCredits,
    availableCredits: input.availableCredits,
    sufficientCredits: input.availableCredits >= input.estimatedCredits,
    reusableAssetsAvailable: input.reusableAssetsAvailable,
    economicalTip:
      input.reusableAssetsAvailable > 0
        ? "Reuse existing project visuals instead of generating fresh clips to save credits."
        : "Economy mode uses deterministic transitions where generative motion is unneeded.",
    exposesConfidentialProviderMargins: false as const,
  };
}

export function createProviderReliabilityGuard(failureThreshold = 3) {
  const stats = new Map<
    string,
    {
      successes: number;
      failures: number;
      consecutiveFailures: number;
      timeouts: number;
      uncertainBillingHolds: number;
      failedExpenseMicroUsd: number;
      circuitOpen: boolean;
    }
  >();

  const ensure = (provider: string) => {
    let row = stats.get(provider);
    if (!row) {
      row = {
        successes: 0,
        failures: 0,
        consecutiveFailures: 0,
        timeouts: 0,
        uncertainBillingHolds: 0,
        failedExpenseMicroUsd: 0,
        circuitOpen: false,
      };
      stats.set(provider, row);
    }
    return row;
  };

  return {
    recordSuccess: (provider: string) => {
      const r = ensure(provider);
      r.successes += 1;
      r.consecutiveFailures = 0;
      r.circuitOpen = false;
    },
    recordFailure: (input: {
      provider: string;
      timedOut?: boolean;
      uncertainCompletion?: boolean;
      failedExpenseMicroUsd?: number;
    }) => {
      const r = ensure(input.provider);
      r.failures += 1;
      r.consecutiveFailures += 1;
      if (input.timedOut) r.timeouts += 1;
      if (input.uncertainCompletion) r.uncertainBillingHolds += 1;
      r.failedExpenseMicroUsd += Math.max(0, Math.round(input.failedExpenseMicroUsd ?? 0));
      if (r.consecutiveFailures >= failureThreshold || input.uncertainCompletion) {
        r.circuitOpen = true;
      }
      return {
        circuitOpen: r.circuitOpen,
        autoRetryBlocked: Boolean(input.uncertainCompletion),
        silentProviderFallbackBlocked: true as const,
      };
    },
    getProviderStatus: (provider: string) => ({ ...ensure(provider) }),
  };
}

export const serverProviderReliabilityGuard = createProviderReliabilityGuard(3);

export const DEFAULT_SERVER_GENERATION_CEILING_MICRO_USD = 500_000; // $0.50/generation cap

/**
 * Shared server-route preflight guard (§6 Phase 16 audit integration).
 * Enforces missing-pricing rejection, per-generation exposure ceiling,
 * and open provider circuit-breaker halt before credit reservation or API calls.
 */
export function assertServerGenerationCostSafety(input: {
  provider: string;
  modelId: string;
  unitPriceUsd: number | null;
  units: number;
  maxAuthorizedMicroUsd?: number;
}): { allowed: boolean; maxExposureMicroUsd: number | null; reason?: string } {
  const status = serverProviderReliabilityGuard.getProviderStatus(input.provider);
  if (status.circuitOpen) {
    return {
      allowed: false,
      maxExposureMicroUsd: null,
      reason: `Circuit breaker open for "${input.provider}" (consecutiveFailures=${status.consecutiveFailures}, uncertainBillingHolds=${status.uncertainBillingHolds}).`,
    };
  }
  return checkChargeableExposureGuard({
    modelId: input.modelId,
    unitPriceUsd: input.unitPriceUsd,
    units: input.units,
    maxAuthorizedMicroUsd: input.maxAuthorizedMicroUsd ?? DEFAULT_SERVER_GENERATION_CEILING_MICRO_USD,
  });
}
