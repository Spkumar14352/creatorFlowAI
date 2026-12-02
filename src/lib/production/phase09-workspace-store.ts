/**
 * Phase 09 Workspace & Admin FinOps Local Persistence Store
 * (Screen 24 AI Preferences / Wallet View & Screen 25 FinOps Simulator / Audit Logs).
 */

import type { ProductionMode, QualityStrategy } from "./contracts";
import type { AdminAuditEntry, SpendGuardPolicy } from "./admin-governance";
import type { UsageMeterEntry } from "./finops-intelligence";

const PHASE09_KEY = "cfv2:phase09-workspace:v1";

export type CustomerAiPreferences = {
  defaultProductionMode: ProductionMode;
  defaultQualityStrategy: QualityStrategy;
  defaultContentLanguage: "en" | "te" | "hi";
  timezone: string;
  projectSpendLimitCredits: number;
  allowExternalPaidFallback: boolean;
  notifyOnLowCredits: boolean;
  notifyOnApprovalNeeded: boolean;
};

export type PricingProposalRecord = {
  proposalId: string;
  targetPlanCode: string;
  proposedMonthlyUsd: number;
  proposedCredits: number;
  rationale: string;
  status: "pending_owner_approval";
  createdAtIso: string;
};

export type Phase09WorkspaceState = {
  aiPreferences: CustomerAiPreferences;
  spendGuard: SpendGuardPolicy;
  usageMeterSamples: UsageMeterEntry[];
  pricingProposals: PricingProposalRecord[];
  auditLogs: AdminAuditEntry[];
};

function createDefaultPhase09State(): Phase09WorkspaceState {
  const now = new Date().toISOString();
  return {
    aiPreferences: {
      defaultProductionMode: "smart_hybrid",
      defaultQualityStrategy: "economy",
      defaultContentLanguage: "te",
      timezone: "Asia/Kolkata",
      projectSpendLimitCredits: 100,
      allowExternalPaidFallback: true,
      notifyOnLowCredits: true,
      notifyOnApprovalNeeded: true,
    },
    spendGuard: {
      maxMicroUsdPerGeneration: 500_000, // $0.50
      maxDailyMicroUsd: 25_000_000, // $25.00
      maxMonthlyMicroUsd: 250_000_000, // $250.00
      spentDailyMicroUsd: 0,
      spentMonthlyMicroUsd: 0,
      circuitBreakerOpen: false,
    },
    usageMeterSamples: [
      {
        usageId: "um_sample_01",
        userId: "test-user",
        projectId: "proj_ai_tools_te",
        seriesId: "ser_telugu_ai_tools",
        planCode: "creator",
        engineId: "flow-writer",
        provider: "openrouter",
        modelId: "google/gemini-2.5-flash",
        operation: "scriptwriting",
        quantity: 1200,
        billingUnit: "output_tokens",
        estimatedMicroUsd: 1800, // $0.0018 (Sample fixture)
        confirmedMicroUsd: null,
        fxUsdToInr: 85.0,
        fxSource: "fx-rate-fixture-sample",
        customerCreditsCharged: 1,
        pricingVersion: "2026.12.01-v1",
        reconciliationStatus: "estimated",
        createdAtIso: now,
      },
      {
        usageId: "um_sample_02",
        userId: "test-user",
        projectId: "proj_ai_tools_te",
        seriesId: "ser_telugu_ai_tools",
        planCode: "creator",
        engineId: "flow-render",
        provider: "ffmpeg-cpu-local",
        modelId: "creatorflow:ffmpeg-9-cpu",
        operation: "video_rendering",
        quantity: 1,
        billingUnit: "render_job",
        estimatedMicroUsd: 0,
        confirmedMicroUsd: 0,
        fxUsdToInr: 85.0,
        fxSource: "local-cpu",
        customerCreditsCharged: 0,
        pricingVersion: "2026.12.01-v1",
        reconciliationStatus: "confirmed",
        createdAtIso: now,
      },
    ],
    pricingProposals: [],
    auditLogs: [
      {
        auditId: "aud_init_01",
        actorUserId: "owner-admin",
        actorRole: "owner_super_admin",
        action: "manage_provider_or_limit",
        targetTable: "provider_spending_limits",
        targetId: "global_default",
        reason: "Phase 09 API-First Cost Ceiling Initialization ($25/day, $250/mo)",
        previousSummary: null,
        newSummary: "maxDailyUsd=25.00, circuitBreaker=false",
        correlationId: "corr_phase09_init",
        outcome: "allowed",
        createdAtIso: now,
      },
    ],
  };
}

export function readPhase09Workspace(): Phase09WorkspaceState {
  if (typeof window === "undefined") return createDefaultPhase09State();
  try {
    const raw = window.localStorage.getItem(PHASE09_KEY);
    if (!raw) {
      const seed = createDefaultPhase09State();
      window.localStorage.setItem(PHASE09_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as Phase09WorkspaceState;
  } catch {
    return createDefaultPhase09State();
  }
}

export function savePhase09Workspace(next: Phase09WorkspaceState) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PHASE09_KEY, JSON.stringify(next));
}
