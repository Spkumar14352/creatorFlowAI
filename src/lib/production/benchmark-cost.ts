/**
 * Phase 06 — Evidence-Based Native Compute vs. External API Cost Comparison (§20).
 *
 * Truthfulness Rules:
 *  - NEVER claims self-hosted or local inference is universally free (`₹0`).
 *  - Computes transparent electricity + hardware amortization + overhead estimates.
 *  - Preserves customer pricing & credit rules without automatically mutating rates.
 */

export type ComputeCostAssumptions = {
  electricityUsdPerKwh: number; // default e.g. $0.10/kWh (~₹8.5/kWh)
  systemPowerWatts: number; // e.g. 45W ultrabook CPU or 350W GPU node
  hardwareAmortizedUsdPerHr: number; // e.g. $0.12/hr laptop or $0.85/hr L4 GPU worker
  storageAndOpsOverheadPct: number; // default 15%
};

export const DEFAULT_LOCAL_CPU_ASSUMPTIONS: ComputeCostAssumptions = {
  electricityUsdPerKwh: 0.1,
  systemPowerWatts: 45,
  hardwareAmortizedUsdPerHr: 0.12,
  storageAndOpsOverheadPct: 15,
};

export const DEFAULT_REMOTE_GPU_L4_ASSUMPTIONS: ComputeCostAssumptions = {
  electricityUsdPerKwh: 0.12,
  systemPowerWatts: 300,
  hardwareAmortizedUsdPerHr: 0.78,
  storageAndOpsOverheadPct: 20,
};

export type MeasuredCostBreakdown = {
  label: string;
  durationSec: number;
  electricityUsd: number;
  amortizedHardwareUsd: number;
  overheadUsd: number;
  totalEstimatedComputeUsd: number;
  assumptions: ComputeCostAssumptions;
};

export function estimateNativeComputeCost(
  label: string,
  durationSec: number,
  assumptions: ComputeCostAssumptions = DEFAULT_LOCAL_CPU_ASSUMPTIONS,
): MeasuredCostBreakdown {
  const safeDur = Math.max(0.01, durationSec);
  const hours = safeDur / 3600;
  const kwh = (assumptions.systemPowerWatts / 1000) * hours;
  const electricityUsd = kwh * assumptions.electricityUsdPerKwh;
  const amortizedHardwareUsd = assumptions.hardwareAmortizedUsdPerHr * hours;
  const base = electricityUsd + amortizedHardwareUsd;
  const overheadUsd = base * (assumptions.storageAndOpsOverheadPct / 100);
  const totalEstimatedComputeUsd = Number((base + overheadUsd).toFixed(6));

  return {
    label,
    durationSec: safeDur,
    electricityUsd: Number(electricityUsd.toFixed(6)),
    amortizedHardwareUsd: Number(amortizedHardwareUsd.toFixed(6)),
    overheadUsd: Number(overheadUsd.toFixed(6)),
    totalEstimatedComputeUsd,
    assumptions,
  };
}

export type NativeVsApiComparisonRow = {
  workload: string;
  nativeCost: MeasuredCostBreakdown;
  commercialApiReferenceUsd: number | null;
  pricingReferenceDate: string;
  commercialApiNotes: string;
  recommendation: string;
};

export function compareWorkloadEconomics(input: {
  workload: string;
  durationSec: number;
  assumptions?: ComputeCostAssumptions;
  commercialApiReferenceUsd: number | null;
  pricingReferenceDate: string;
  commercialApiNotes: string;
}): NativeVsApiComparisonRow {
  const nativeCost = estimateNativeComputeCost(
    input.workload,
    input.durationSec,
    input.assumptions ?? DEFAULT_LOCAL_CPU_ASSUMPTIONS,
  );
  const recommendation =
    input.commercialApiReferenceUsd === null
      ? "External comparison pending verified provider rate; native compute measured transparently."
      : nativeCost.totalEstimatedComputeUsd < input.commercialApiReferenceUsd
        ? "Native/Hybrid execution economically favorable at steady utilization (compute > $0)."
        : "Commercial API may be cheaper at burst volume due to idle GPU fixed overhead.";

  return {
    workload: input.workload,
    nativeCost,
    commercialApiReferenceUsd: input.commercialApiReferenceUsd,
    pricingReferenceDate: input.pricingReferenceDate,
    commercialApiNotes: input.commercialApiNotes,
    recommendation,
  };
}
