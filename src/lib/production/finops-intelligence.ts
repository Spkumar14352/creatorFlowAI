/**
 * Phase 09 — Centralized Cost Intelligence, Integer-Safe FinOps & Read-Only Financial Simulator (§22–§24).
 *
 * Financial Accounting Guardrails:
 *  - Avoids floating-point drift by keeping all internal monetary ledger math in integer micro-USD (1 USD = 1,000,000 micro-USD)
 *    or integer INR paise (1 INR = 100 paise).
 *  - Strictly distinguishes `estimated`, `confirmed`, and `unavailable` expenses (missing pricing is NEVER treated as 0).
 *  - Separates Collected Cash vs Recognized Revenue vs Direct Service Delivery Cost; never labels Gross Profit as Net Business Profit.
 *  - Read-Only Financial Simulator outputs are labeled `hypothetical: true` and never mutate active plans.
 */

export type CostReconciliationState = "estimated" | "confirmed" | "unreconciled" | "unavailable";

export type UsageMeterEntry = {
  usageId: string;
  userId: string;
  projectId: string | null;
  seriesId: string | null;
  planCode: string;
  engineId: string;
  provider: string;
  modelId: string;
  operation: string;
  quantity: number;
  billingUnit: string;
  estimatedMicroUsd: number | null;
  confirmedMicroUsd: number | null;
  fxUsdToInr: number;
  fxSource: string;
  customerCreditsCharged: number;
  pricingVersion: string;
  reconciliationStatus: CostReconciliationState;
  createdAtIso: string;
};

export type UnitEconomicsSummary = {
  dataCompleteness: "complete" | "incomplete";
  missingCostEntriesCount: number;
  collectedCashUsdCents: number;
  recognizedRevenueUsdCents: number;
  directProviderCostMicroUsd: number;
  estimatedRenderAndStorageMicroUsd: number;
  totalDirectCostUsdCents: number;
  grossProfitUsdCents: number | null;
  grossMarginPercent: number | null;
  effectiveCostPerCreditMicroUsd: number | null;
  disclaimer: string;
};

export type FinancialSimulationInput = {
  proposedPlanPriceUsd: number;
  includedCredits: number;
  expectedCreditUtilizationPct: number; // 0..100
  avgProviderCostPerCreditUsd: number;
  estimatedRenderCostPerSubUsd: number;
  storageCostPerSubUsd: number;
  gatewayFeePct: number; // e.g. 2.0 for Razorpay
  refundRatePct: number; // e.g. 2.0
  activeSubscribers: number;
};

export type FinancialSimulationOutput = {
  hypothetical: true;
  mutatesLivePricing: false;
  grossCollectionUsd: number;
  gatewayFeesUsd: number;
  refundAllowanceUsd: number;
  netRecognizedRevenueUsd: number;
  directAiAndInfraCostUsd: number;
  estimatedGrossProfitUsd: number;
  estimatedGrossMarginPct: number;
  maxSustainableCreditsAtZeroMargin: number | null;
  potentialLossUnder100PctUsageUsd: number;
};

export function microUsdToUsd(micro: number): number {
  return Math.round(micro / 10_000) / 100;
}

export function computeUnitEconomics(input: {
  collectedCashUsdCents: number;
  recognizedRevenueUsdCents: number;
  refundedUsdCents: number;
  usageEntries: UsageMeterEntry[];
  extraRenderStorageMicroUsd?: number;
}): UnitEconomicsSummary {
  const missingEntries = input.usageEntries.filter(
    (u) => u.reconciliationStatus === "unavailable" || (u.confirmedMicroUsd === null && u.estimatedMicroUsd === null),
  );

  const directProviderCostMicroUsd = input.usageEntries.reduce(
    (sum, u) => sum + (u.confirmedMicroUsd ?? u.estimatedMicroUsd ?? 0),
    0,
  );
  const estimatedRenderAndStorageMicroUsd = Math.max(0, Math.round(input.extraRenderStorageMicroUsd ?? 0));
  const totalCreditsCharged = input.usageEntries.reduce((sum, u) => sum + Math.max(0, u.customerCreditsCharged), 0);

  const netRecognizedCents = Math.max(0, input.recognizedRevenueUsdCents - input.refundedUsdCents);
  const totalDirectCostCents = Math.round((directProviderCostMicroUsd + estimatedRenderAndStorageMicroUsd) / 10_000);

  const incomplete = missingEntries.length > 0;
  const grossProfitCents = incomplete ? null : netRecognizedCents - totalDirectCostCents;
  const grossMarginPercent =
    grossProfitCents !== null && netRecognizedCents > 0
      ? Math.round((grossProfitCents / netRecognizedCents) * 1000) / 10
      : null;

  return {
    dataCompleteness: incomplete ? "incomplete" : "complete",
    missingCostEntriesCount: missingEntries.length,
    collectedCashUsdCents: input.collectedCashUsdCents,
    recognizedRevenueUsdCents: netRecognizedCents,
    directProviderCostMicroUsd,
    estimatedRenderAndStorageMicroUsd,
    totalDirectCostUsdCents: totalDirectCostCents,
    grossProfitUsdCents: grossProfitCents,
    grossMarginPercent,
    effectiveCostPerCreditMicroUsd:
      totalCreditsCharged > 0 ? Math.round(directProviderCostMicroUsd / totalCreditsCharged) : null,
    disclaimer:
      "Gross margin = (Recognized Net Revenue - Direct Service Delivery Cost) / Recognized Net Revenue. Excludes fixed engineering, taxes, and general SaaS overhead (not Net Profit).",
  };
}

export function runReadOnlyFinancialSimulation(input: FinancialSimulationInput): FinancialSimulationOutput {
  const subs = Math.max(1, Math.round(input.activeSubscribers));
  const priceCents = Math.round(input.proposedPlanPriceUsd * 100);
  const grossCents = priceCents * subs;
  const gatewayCents = Math.round((grossCents * Math.max(0, input.gatewayFeePct)) / 100);
  const refundCents = Math.round((grossCents * Math.max(0, input.refundRatePct)) / 100);
  const netRevCents = Math.max(0, grossCents - gatewayCents - refundCents);

  const usedCreditsPerSub = Math.round((input.includedCredits * Math.max(0, Math.min(100, input.expectedCreditUtilizationPct))) / 100);
  const aiCostPerSubCents = Math.round(usedCreditsPerSub * input.avgProviderCostPerCreditUsd * 100);
  const infraPerSubCents = Math.round((input.estimatedRenderCostPerSubUsd + input.storageCostPerSubUsd) * 100);
  const directCostCents = (aiCostPerSubCents + infraPerSubCents) * subs;

  const grossProfitCents = netRevCents - directCostCents;
  const marginPct = netRevCents > 0 ? Math.round((grossProfitCents / netRevCents) * 1000) / 10 : 0;

  const netPerSubUsd = (netRevCents / subs) / 100;
  const fixedInfraPerSubUsd = input.estimatedRenderCostPerSubUsd + input.storageCostPerSubUsd;
  const maxCredsZeroMargin =
    input.avgProviderCostPerCreditUsd > 0
      ? Math.max(0, Math.floor((netPerSubUsd - fixedInfraPerSubUsd) / input.avgProviderCostPerCreditUsd))
      : null;

  const fullUsageCostUsd =
    subs * (input.includedCredits * input.avgProviderCostPerCreditUsd + fixedInfraPerSubUsd);
  const lossAt100Pct = Math.max(0, Math.round((fullUsageCostUsd - netRevCents / 100) * 100) / 100);

  return {
    hypothetical: true,
    mutatesLivePricing: false,
    grossCollectionUsd: grossCents / 100,
    gatewayFeesUsd: gatewayCents / 100,
    refundAllowanceUsd: refundCents / 100,
    netRecognizedRevenueUsd: netRevCents / 100,
    directAiAndInfraCostUsd: directCostCents / 100,
    estimatedGrossProfitUsd: grossProfitCents / 100,
    estimatedGrossMarginPct: marginPct,
    maxSustainableCreditsAtZeroMargin: maxCredsZeroMargin,
    potentialLossUnder100PctUsageUsd: lossAt100Pct,
  };
}
