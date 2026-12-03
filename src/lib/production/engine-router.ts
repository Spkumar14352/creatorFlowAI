/**
 * Intelligent Engine Router.
 *
 * Selects an eligible engine according to:
 *  - ProductionMode: `native` | `smart_hybrid` | `premium_api`
 *  - QualityStrategy: `economy` | `hybrid_pro` | `full_cinematic`
 *  - Required capability, language, output format, hardware capabilities,
 *    provider secret availability, subscription tier, budget cap, and explicit
 *    paid-fallback authorization.
 *
 * Strict invariants (§8):
 *  - Native mode NEVER silently switches to a paid external API.
 *  - Smart Hybrid mode prefers economical options ONLY when pricing is known,
 *    and respects `allowPaidFallback` + `maxBudgetCredits`.
 *  - Premium API mode requires explicit commercial selection & tier/budget fit.
 */
import type {
  EngineCategory,
  EngineMetadata,
  NormalizedEngineError,
  ProductionMode,
  QualityStrategy,
  SubscriptionTier,
} from "./contracts";
import { findEnginesForCapability, listAllEngines } from "./engine-registry";
import { findCatalogModel, listCatalogModels } from "./model-catalog";
import { checkModelLicensePermission, getManagedModelById } from "./model-manager";

export type RouterEnvironment = {
  envPresent: Record<string, boolean>;
  hasNvidiaGpu: boolean;
  availableVramGb: number;
  hasFfmpeg: boolean;
  /** True only when live paid API calls are explicitly permitted. Default false in Phase 03 tests. */
  allowLiveExternalApis: boolean;
  /** True when safe deterministic mocks are permitted during dev/test. */
  allowMockEngines: boolean;
  /** Optional observed failure rates per engineId (0..1); >0.25 downranks degraded engines. */
  engineFailureRates?: Record<string, number>;
  /** Optional observed median micro-USD cost per engineId for evidence-based economical routing. */
  historicalCostMicroUsd?: Record<string, number>;
  /** Providers temporarily suspended by circuit breaker (§21 / §11). */
  openCircuitProviders?: Record<string, boolean>;
  /** Optional model pricing flag overrides (`false` blocks chargeable run). */
  modelPricingKnown?: Record<string, boolean>;
};

export type RouteEngineInput = {
  capability: EngineCategory;
  productionMode: ProductionMode;
  qualityStrategy: QualityStrategy;
  language: string;
  preferredEngineId?: string;
  preferredModelId?: string;
  outputFormat?: string;
  userTier: SubscriptionTier;
  maxBudgetCredits?: number;
  estimatedCreditsIfExternal?: number;
  /** Explicit user opt-in before hybrid mode may fall back to a paid external API. */
  allowPaidFallback?: boolean;
};

export type RouteEngineDecision =
  | {
      ok: true;
      selectedEngine: EngineMetadata;
      selectedModelId: string;
      modeUsed: ProductionMode;
      qualityStrategy: QualityStrategy;
      isMock: boolean;
      isExternalPaidApi: boolean;
      reason: string;
      alternatives: Array<{ engineId: string; label: string; available: boolean; reason: string }>;
    }
  | {
      ok: false;
      error: NormalizedEngineError;
      alternatives: Array<{ engineId: string; label: string; available: boolean; reason: string }>;
    };

const TIER_RANK: Record<SubscriptionTier, number> = {
  free: 0,
  starter: 1,
  creator: 2,
  pro: 3,
};

function tierSatisfied(userTier: SubscriptionTier, requiredTier: SubscriptionTier): boolean {
  return TIER_RANK[userTier] >= TIER_RANK[requiredTier];
}

export function evaluateEngineAvailability(
  engine: EngineMetadata,
  env: RouterEnvironment,
): { ready: boolean; isMock: boolean; reason: string } {
  if (engine.implementationStatus === "disabled") {
    return { ready: false, isMock: false, reason: `${engine.name} is currently disabled.` };
  }

  if (engine.implementationStatus === "mock_only") {
    if (!env.allowMockEngines) {
      return { ready: false, isMock: true, reason: `${engine.name} only has a mock implementation and mocks are disabled.` };
    }
    return { ready: true, isMock: true, reason: `${engine.name} mock adapter is ready (₹0 external spend).` };
  }

  if (engine.isExternalPaidApi) {
    const circuitOpen = Object.entries(env.openCircuitProviders ?? {}).some(
      ([k, v]) => Boolean(v) && k.toLowerCase() === engine.provider.toLowerCase(),
    );
    if (circuitOpen) {
      return {
        ready: false,
        isMock: false,
        reason: `${engine.provider} circuit breaker is open due to recent failures/uncertain billing.`,
      };
    }
    const missing = engine.envKeysRequired.filter((k) => !env.envPresent[k]);
    if (missing.length > 0) {
      return {
        ready: false,
        isMock: false,
        reason: `${engine.name} requires server configuration (${missing.join(", ")}).`,
      };
    }
    if (!env.allowLiveExternalApis) {
      return {
        ready: false,
        isMock: false,
        reason: `${engine.name} is an external paid API and live external calls are locked off.`,
      };
    }
    return { ready: true, isMock: false, reason: `${engine.name} commercial API configured.` };
  }

  // Native hardware / binary engines
  if (engine.implementationStatus === "planned") {
    return {
      ready: false,
      isMock: false,
      reason: engine.notes ?? `${engine.name} native inference is planned and not yet implemented.`,
    };
  }
  if (engine.resourceRequirements.requiresFfmpeg && !env.hasFfmpeg) {
    return { ready: false, isMock: false, reason: `${engine.name} requires FFmpeg on this host.` };
  }
  if (engine.resourceRequirements.requiresGpu && (!env.hasNvidiaGpu || env.availableVramGb < engine.resourceRequirements.minVramGb)) {
    return {
      ready: false,
      isMock: false,
      reason: `${engine.name} requires ${engine.resourceRequirements.minVramGb}GB GPU VRAM (not available locally).`,
    };
  }
  const missingEnv = engine.envKeysRequired.filter((k) => !env.envPresent[k]);
  if (missingEnv.length > 0) {
    return {
      ready: false,
      isMock: false,
      reason: `${engine.name} requires configuration (${missingEnv.join(", ")}).`,
    };
  }
  return { ready: true, isMock: false, reason: `${engine.name} native runtime ready.` };
}

export function routeProductionEngine(
  req: RouteEngineInput,
  env: RouterEnvironment,
): RouteEngineDecision {
  const candidates = findEnginesForCapability(req.capability);

  if (candidates.length === 0) {
    return {
      ok: false,
      error: {
        code: "invalid_input",
        message: `No registered engine supports capability "${req.capability}".`,
        retryable: false,
      },
      alternatives: [],
    };
  }

  const allAlternatives = listAllEngines()
    .filter((e) => e.supportedCapabilities.includes(req.capability))
    .map((e) => {
      const av = evaluateEngineAvailability(e, env);
      return { engineId: e.id, label: e.name, available: av.ready, reason: av.reason };
    });

  const compatible = candidates.filter((e) => {
    const langOk = e.supportedLanguages.includes(req.language) || e.supportedLanguages.includes("en");
    const fmtOk = !req.outputFormat || e.outputFormats.includes(req.outputFormat);
    return langOk && fmtOk;
  });

  if (compatible.length === 0) {
    return {
      ok: false,
      error: {
        code: "invalid_input",
        message: `No engine for "${req.capability}" supports language "${req.language}" and format "${req.outputFormat ?? "any"}".`,
        retryable: false,
      },
      alternatives: allAlternatives,
    };
  }

  // Exact language check — prefer native EN/TE/HI support
  const langExact = compatible.filter((e) => e.supportedLanguages.includes(req.language));
  const pool = langExact.length > 0 ? langExact : compatible;

  const isTierOk = (e: EngineMetadata) => tierSatisfied(req.userTier, e.minTier);

  if (req.productionMode === "native") {
    const nativePool = pool.filter((e) => e.isNativeEngine && !e.isExternalPaidApi);
    const ordered = req.preferredEngineId
      ? [...nativePool].sort((a, b) => (a.id === req.preferredEngineId ? -1 : b.id === req.preferredEngineId ? 1 : 0))
      : nativePool;

    for (const eng of ordered) {
      if (!isTierOk(eng)) continue;
      const av = evaluateEngineAvailability(eng, env);
      if (av.ready) {
        return {
          ok: true,
          selectedEngine: eng,
          selectedModelId: resolveModelId(eng, req.preferredModelId),
          modeUsed: "native",
          qualityStrategy: req.qualityStrategy,
          isMock: av.isMock,
          isExternalPaidApi: false,
          reason: av.reason,
          alternatives: allAlternatives,
        };
      }
    }

    // Native mode failed — MUST NEVER silently switch to a paid API!
    const primaryNative = nativePool[0];
    const primaryEval = primaryNative ? evaluateEngineAvailability(primaryNative, env) : null;
    const paidOptions = pool.filter((e) => e.isExternalPaidApi).map((e) => e.name);
    return {
      ok: false,
      error: {
        code: primaryNative?.resourceRequirements.requiresGpu ? "hardware_insufficient" : "unauthorized_fallback",
        message:
          `${primaryEval?.reason ?? `No native ${req.capability} engine is available.`} ` +
          `Native Mode will not automatically switch to paid APIs${paidOptions.length ? ` (available in Hybrid/Premium: ${paidOptions.join(", ")})` : ""}.`,
        retryable: false,
      },
      alternatives: allAlternatives,
    };
  }

  if (req.productionMode === "premium_api") {
    const paidPool = pool.filter((e) => e.isExternalPaidApi);
    const ordered = req.preferredEngineId
      ? [...paidPool].sort((a, b) => (a.id === req.preferredEngineId ? -1 : b.id === req.preferredEngineId ? 1 : 0))
      : paidPool;

    for (const eng of ordered) {
      if (!isTierOk(eng)) {
        return {
          ok: false,
          error: {
            code: "subscription_restricted",
            message: `${eng.name} requires the "${eng.minTier}" subscription plan.`,
            retryable: false,
            provider: eng.provider,
          },
          alternatives: allAlternatives,
        };
      }
      const estCredits = req.estimatedCreditsIfExternal ?? 1;
      if (req.maxBudgetCredits !== undefined && estCredits > req.maxBudgetCredits) {
        return {
          ok: false,
          error: {
            code: "budget_exceeded",
            message: `Estimated cost (${estCredits} credits) exceeds approved project budget (${req.maxBudgetCredits} credits).`,
            retryable: false,
            provider: eng.provider,
          },
          alternatives: allAlternatives,
        };
      }
      const av = evaluateEngineAvailability(eng, env);
      if (av.ready) {
        const chosenModel = resolveModelId(eng, req.preferredModelId);
        const catModel = findCatalogModel(chosenModel);
        if (env.modelPricingKnown?.[chosenModel] === false || catModel?.pricingKnown === false) {
          return {
            ok: false,
            error: {
              code: "budget_exceeded",
              message: `Verified provider pricing is unavailable for "${chosenModel}"; chargeable execution blocked.`,
              retryable: false,
              provider: eng.provider,
            },
            alternatives: allAlternatives,
          };
        }
        return {
          ok: true,
          selectedEngine: eng,
          selectedModelId: chosenModel,
          modeUsed: "premium_api",
          qualityStrategy: req.qualityStrategy,
          isMock: false,
          isExternalPaidApi: true,
          reason: av.reason,
          alternatives: allAlternatives,
        };
      }
    }

    const firstPaid = ordered[0];
    return {
      ok: false,
      error: {
        code: "provider_not_configured",
        message: firstPaid
          ? evaluateEngineAvailability(firstPaid, env).reason
          : `No commercial API adapter registered for "${req.capability}".`,
        retryable: false,
      },
      alternatives: allAlternatives,
    };
  }

  // smart_hybrid mode: prefer healthy, verified-economical engines; only allow external paid if explicitly approved
  const sortedHybrid = [...pool].sort((a, b) => {
    if (req.preferredEngineId === a.id) return -1;
    if (req.preferredEngineId === b.id) return 1;

    const failA = (env.engineFailureRates?.[a.id] ?? 0) > 0.25 ? 1 : 0;
    const failB = (env.engineFailureRates?.[b.id] ?? 0) > 0.25 ? 1 : 0;
    if (failA !== failB) return failA - failB;

    if (req.qualityStrategy === "full_cinematic" && a.isExternalPaidApi !== b.isExternalPaidApi) {
      return a.isExternalPaidApi ? -1 : 1;
    }

    const paidDiff = Number(a.isExternalPaidApi) - Number(b.isExternalPaidApi);
    if (paidDiff !== 0) return paidDiff;

    const costA = env.historicalCostMicroUsd?.[a.id];
    const costB = env.historicalCostMicroUsd?.[b.id];
    if (typeof costA === "number" && typeof costB === "number" && costA !== costB) {
      return costA - costB;
    }
    return 0;
  });

  for (const eng of sortedHybrid) {
    if (!isTierOk(eng)) continue;
    if (eng.isExternalPaidApi) {
      if (!req.allowPaidFallback) continue;
      const estCredits = req.estimatedCreditsIfExternal ?? 1;
      if (req.maxBudgetCredits !== undefined && estCredits > req.maxBudgetCredits) continue;
    }
    const av = evaluateEngineAvailability(eng, env);
    if (av.ready) {
      const chosenModel = resolveModelId(eng, req.preferredModelId);
      const catModel = findCatalogModel(chosenModel);
      if (eng.isExternalPaidApi && (env.modelPricingKnown?.[chosenModel] === false || catModel?.pricingKnown === false)) {
        continue;
      }
      return {
        ok: true,
        selectedEngine: eng,
        selectedModelId: chosenModel,
        modeUsed: "smart_hybrid",
        qualityStrategy: req.qualityStrategy,
        isMock: av.isMock,
        isExternalPaidApi: eng.isExternalPaidApi,
        reason: av.reason,
        alternatives: allAlternatives,
      };
    }
  }

  return {
    ok: false,
    error: {
      code: req.allowPaidFallback ? "provider_not_configured" : "unauthorized_fallback",
      message: req.allowPaidFallback
        ? `No native or configured external engine satisfies budget/tier for "${req.capability}".`
        : `Native engine unavailable for "${req.capability}" and paid API fallback is disabled.`,
      retryable: false,
    },
    alternatives: allAlternatives,
  };
}

function resolveModelId(engine: EngineMetadata, preferredModelId?: string): string {
  if (preferredModelId) {
    const match = listCatalogModels({ includeUnavailable: true }).find(
      (m) => m.id === preferredModelId && m.engineId === engine.id,
    );
    if (match) return match.id;
  }
  return engine.model;
}

export type RuntimeTelemetryContext = RouterEnvironment & {
  commercialSaasMode: boolean;
  allowNonCommercialDevEval?: boolean;
  freeRamGb: number;
  queueLoad?: number;
  installedManagedModelIds?: string[];
  workerHealthy?: boolean;
};

export type RoutingAuditRecord = {
  timestamp: string;
  capability: EngineCategory;
  modeRequested: ProductionMode;
  selectedEngineId: string | null;
  selectedModelId: string | null;
  licensePermitted: boolean;
  selectionReason: string;
  alternatives: Array<{ engineId: string; label: string; available: boolean; reason: string }>;
  estimatedExternalCredits: number;
};

/**
 * Phase 06 Runtime-, Resource-, Queue-, and License-Aware Engine Router (§18).
 */
export function routeWithRuntimeTelemetry(
  req: RouteEngineInput,
  runtimeEnv: RuntimeTelemetryContext,
): { decision: RouteEngineDecision; audit: RoutingAuditRecord } {
  const now = new Date().toISOString();

  if (req.preferredModelId) {
    const managed = getManagedModelById(req.preferredModelId);
    if (managed) {
      const lic = checkModelLicensePermission(managed, {
        commercialSaasMode: runtimeEnv.commercialSaasMode,
        allowNonCommercialDevEval: runtimeEnv.allowNonCommercialDevEval,
      });
      if (!lic.permitted) {
        const decision: RouteEngineDecision = {
          ok: false,
          error: {
            code: "unauthorized_fallback",
            message: lic.reason,
            retryable: false,
            provider: managed.publisher,
          },
          alternatives: [],
        };
        return {
          decision,
          audit: {
            timestamp: now,
            capability: req.capability,
            modeRequested: req.productionMode,
            selectedEngineId: null,
            selectedModelId: managed.id,
            licensePermitted: false,
            selectionReason: lic.reason,
            alternatives: [],
            estimatedExternalCredits: req.estimatedCreditsIfExternal ?? 0,
          },
        };
      }

      if (managed.lifecycleState === "deferred_native" && req.productionMode === "native") {
        const deferMsg = `${managed.officialName} is status "Deferred — Future Native Infrastructure" (API-first production strategy active). Use configured APIs via Smart Hybrid or Premium API mode.`;
        const decision: RouteEngineDecision = {
          ok: false,
          error: {
            code: managed.minVramGb > 0 ? "hardware_insufficient" : "unauthorized_fallback",
            message: deferMsg,
            retryable: false,
            provider: managed.publisher,
          },
          alternatives: [],
        };
        return {
          decision,
          audit: {
            timestamp: now,
            capability: req.capability,
            modeRequested: req.productionMode,
            selectedEngineId: null,
            selectedModelId: managed.id,
            licensePermitted: true,
            selectionReason: deferMsg,
            alternatives: [],
            estimatedExternalCredits: 0,
          },
        };
      }

      if (managed.minRamGb > runtimeEnv.freeRamGb && managed.lifecycleState !== "ready") {
        // Warn when available RAM is below model minimum
        const ramMsg = `Insufficient free RAM (${runtimeEnv.freeRamGb.toFixed(1)} GB free < ${managed.minRamGb} GB required for ${managed.officialName}).`;
        if (managed.minVramGb === 0 && runtimeEnv.freeRamGb < 1.0) {
          const decision: RouteEngineDecision = {
            ok: false,
            error: { code: "hardware_insufficient", message: ramMsg, retryable: true },
            alternatives: [],
          };
          return {
            decision,
            audit: {
              timestamp: now,
              capability: req.capability,
              modeRequested: req.productionMode,
              selectedEngineId: null,
              selectedModelId: managed.id,
              licensePermitted: true,
              selectionReason: ramMsg,
              alternatives: [],
              estimatedExternalCredits: 0,
            },
          };
        }
      }
    }
  }

  const decision = routeProductionEngine(req, runtimeEnv);
  return {
    decision,
    audit: {
      timestamp: now,
      capability: req.capability,
      modeRequested: req.productionMode,
      selectedEngineId: decision.ok ? decision.selectedEngine.id : null,
      selectedModelId: decision.ok ? decision.selectedModelId : null,
      licensePermitted: decision.ok,
      selectionReason: decision.ok ? decision.reason : decision.error.message,
      alternatives: decision.alternatives,
      estimatedExternalCredits: decision.ok && decision.isExternalPaidApi ? (req.estimatedCreditsIfExternal ?? 1) : 0,
    },
  };
}
