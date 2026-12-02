/**
 * Centralized Cost Estimation Engine (§16).
 *
 * Unifies:
 *  - `src/lib/credit-costs.ts` (`ACTION_COSTS`, `estimateProjectCredits`)
 *  - `src/lib/model-catalog.ts` (`CREDIT_FLOOR_USD = 0.0108`, `MARKUP = 2.0`, `creditsFor`)
 *  - `src/lib/production/model-catalog.ts` (`UNIFIED_MODEL_CATALOG`)
 *
 * Guardrails:
 *  - Preserves existing commercial pricing rules without altering approved rates.
 *  - Never substitutes 0 when model pricing is unknown (`pricingStatus: "unavailable"`).
 *  - Separates provider/compute expense, user credit cost, reserved, settled, and refunded credits.
 */
import { CREDIT_COSTS, estimateProjectCredits } from "@/lib/credit-costs";
import { CREDIT_FLOOR_USD, MARKUP } from "@/lib/model-catalog";
import type { BillingUnit, ProductionMode, QualityStrategy } from "./contracts";
import { findCatalogModel } from "./model-catalog";

export const PRICING_ENGINE_VERSION = "2026.12.01-v1";

export type CostEstimateInput = {
  modelId: string;
  productionMode: ProductionMode;
  qualityStrategy?: QualityStrategy;
  contentType?: string;
  language?: string;
  durationSec?: number;
  imageCount?: number;
  videoSeconds?: number;
  inputTokens?: number;
  outputTokens?: number;
  audioChars?: number;
  audioSeconds?: number;
  gpuSeconds?: number;
  cpuSeconds?: number;
  storageMb?: number;
  transferMb?: number;
  isDraftOnly?: boolean;
};

export type UnifiedCostEstimate = {
  pricingStatus: "known" | "unavailable";
  reason?: string;
  pricingVersion: string;
  effectiveDate: string;
  modelId: string;
  billingUnit: BillingUnit;
  estimatedProviderUsd: number | null;
  estimatedComputeUsd: number | null;
  userCreditCost: number | null;
  reservedCredits: number;
  settledCredits: number;
  refundedCredits: number;
  isMock: boolean;
  breakdown: Array<{ label: string; credits: number | null; unit: BillingUnit }>;
};

export function estimateProductionCost(input: CostEstimateInput): UnifiedCostEstimate {
  if (input.isDraftOnly) {
    return {
      pricingStatus: "known",
      pricingVersion: PRICING_ENGINE_VERSION,
      effectiveDate: "2026-12-01",
      modelId: input.modelId,
      billingUnit: "flat_action",
      estimatedProviderUsd: 0,
      estimatedComputeUsd: 0,
      userCreditCost: 0,
      reservedCredits: 0,
      settledCredits: 0,
      refundedCredits: 0,
      isMock: true,
      breakdown: [{ label: "Save project draft / plan", credits: 0, unit: "flat_action" }],
    };
  }

  const catalogEntry = findCatalogModel(input.modelId);
  if (!catalogEntry) {
    return {
      pricingStatus: "unavailable",
      reason: `Model "${input.modelId}" is not in the pricing catalog.`,
      pricingVersion: PRICING_ENGINE_VERSION,
      effectiveDate: "2026-12-01",
      modelId: input.modelId,
      billingUnit: "unknown",
      estimatedProviderUsd: null,
      estimatedComputeUsd: null,
      userCreditCost: null,
      reservedCredits: 0,
      settledCredits: 0,
      refundedCredits: 0,
      isMock: false,
      breakdown: [{ label: "Unregistered model", credits: null, unit: "unknown" }],
    };
  }

  // Never treat missing price as zero
  if (!catalogEntry.pricingKnown || catalogEntry.unitPriceUsd === null) {
    return {
      pricingStatus: "unavailable",
      reason: `Pricing is not configured yet for "${catalogEntry.displayName}".`,
      pricingVersion: PRICING_ENGINE_VERSION,
      effectiveDate: catalogEntry.pricingEffectiveDate,
      modelId: catalogEntry.id,
      billingUnit: catalogEntry.billingUnit,
      estimatedProviderUsd: null,
      estimatedComputeUsd: null,
      userCreditCost: null,
      reservedCredits: 0,
      settledCredits: 0,
      refundedCredits: 0,
      isMock: catalogEntry.implementationStatus === "mock_only",
      breakdown: [{ label: `${catalogEntry.displayName} (pricing pending)`, credits: null, unit: catalogEntry.billingUnit }],
    };
  }

  if (catalogEntry.implementationStatus === "mock_only") {
    return {
      pricingStatus: "known",
      pricingVersion: PRICING_ENGINE_VERSION,
      effectiveDate: catalogEntry.pricingEffectiveDate,
      modelId: catalogEntry.id,
      billingUnit: "flat_action",
      estimatedProviderUsd: 0,
      estimatedComputeUsd: 0,
      userCreditCost: 0,
      reservedCredits: 0,
      settledCredits: 0,
      refundedCredits: 0,
      isMock: true,
      breakdown: [{ label: `${catalogEntry.displayName} (mock test run)`, credits: 0, unit: "flat_action" }],
    };
  }

  // Project-level multi-stage estimate when contentType is supplied (Screen 02 / Screen 04)
  if (input.contentType) {
    const projectEst = estimateProjectCredits({
      contentType: input.contentType,
      lengthSec: input.durationSec,
      language: input.language,
    });
    const baseCredits = projectEst.total;
    const strategyMultiplier =
      input.qualityStrategy === "full_cinematic"
        ? 1.5
        : input.qualityStrategy === "hybrid_pro"
          ? 1.15
          : 1.0;
    const totalCredits = Math.max(1, Math.round(baseCredits * strategyMultiplier));
    const estProviderUsd = Number(((totalCredits * CREDIT_FLOOR_USD) / MARKUP).toFixed(4));
    const estComputeUsd = Number(((input.cpuSeconds ?? 12) * 0.0002).toFixed(4));
    return {
      pricingStatus: "known",
      pricingVersion: PRICING_ENGINE_VERSION,
      effectiveDate: catalogEntry.pricingEffectiveDate,
      modelId: catalogEntry.id,
      billingUnit: catalogEntry.billingUnit,
      estimatedProviderUsd: catalogEntry.isExternalPaidApi ? estProviderUsd : 0,
      estimatedComputeUsd: estComputeUsd,
      userCreditCost: input.productionMode === "native" && !catalogEntry.isExternalPaidApi ? 1 : totalCredits,
      reservedCredits: 0,
      settledCredits: 0,
      refundedCredits: 0,
      isMock: false,
      breakdown: [
        {
          label: `${input.contentType} (${input.qualityStrategy ?? "economy"})`,
          credits: input.productionMode === "native" && !catalogEntry.isExternalPaidApi ? 1 : totalCredits,
          unit: catalogEntry.billingUnit,
        },
      ],
    };
  }

  // Per-unit engine operation calculation
  const units = resolveUnitsForBillingUnit(catalogEntry.billingUnit, input);
  const rawUsd = Number((catalogEntry.unitPriceUsd * units).toFixed(6));
  const isNativeCompute = !catalogEntry.isExternalPaidApi;
  const estProviderUsd = isNativeCompute ? 0 : rawUsd;
  const estComputeUsd = isNativeCompute ? rawUsd : 0;
  const userCreditCost = Math.max(1, Math.ceil((rawUsd * MARKUP) / CREDIT_FLOOR_USD));

  return {
    pricingStatus: "known",
    pricingVersion: PRICING_ENGINE_VERSION,
    effectiveDate: catalogEntry.pricingEffectiveDate,
    modelId: catalogEntry.id,
    billingUnit: catalogEntry.billingUnit,
    estimatedProviderUsd: estProviderUsd,
    estimatedComputeUsd: estComputeUsd,
    userCreditCost,
    reservedCredits: 0,
    settledCredits: 0,
    refundedCredits: 0,
    isMock: false,
    breakdown: [{ label: `${catalogEntry.displayName} (${units} ${catalogEntry.billingUnit})`, credits: userCreditCost, unit: catalogEntry.billingUnit }],
  };
}

function resolveUnitsForBillingUnit(unit: BillingUnit, input: CostEstimateInput): number {
  switch (unit) {
    case "input_tokens":
      return Math.max(1, Math.ceil((input.inputTokens ?? 1000) / 1000));
    case "output_tokens":
      return Math.max(1, Math.ceil((input.outputTokens ?? 1000) / 1000));
    case "image":
      return Math.max(1, input.imageCount ?? 1);
    case "video_second":
      return Math.max(1, input.videoSeconds ?? input.durationSec ?? 5);
    case "audio_char":
      return Math.max(1, (input.audioChars ?? 500) / 1000);
    case "audio_second":
      return Math.max(1, input.audioSeconds ?? input.durationSec ?? 30);
    case "gpu_second":
      return Math.max(1, input.gpuSeconds ?? 10);
    case "cpu_second":
      return Math.max(1, input.cpuSeconds ?? 15);
    case "storage_mb":
      return Math.max(1, input.storageMb ?? 10);
    case "transfer_mb":
      return Math.max(1, input.transferMb ?? 10);
    case "render_job":
    case "flat_action":
    default:
      return 1;
  }
}

export function getAuthoritativeGuideCost(rowId: string): number | string | null {
  return CREDIT_COSTS.find((r) => r.id === rowId)?.credits ?? null;
}
