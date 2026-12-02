/**
 * Phase 07 — Screen 19 Content Series & Scheduling Automation Engine (§18, §20).
 *
 * Guarantees:
 *  - Timezone-aware slot planning defaulting to `Asia/Kolkata` (+05:30).
 *  - Hard server-style budget limits per episode, per day, per month, and per series.
 *    Exceeding any budget limit halts production & transitions series to `paused_budget`.
 *  - Supports `manual`, `assisted`, and `autopilot` modes; when `requireHumanApproval` is enabled,
 *    no episode may transition to `scheduled` or `published` without verified exact-hash human approval.
 */

import type { ApprovalTargetType } from "./human-approvals";

export type AutomationMode = "manual" | "assisted" | "autopilot";
export type CadenceRule = "daily" | "every_2_days" | "weekly" | "custom_days";
export type EpisodeStage =
  | "planned"
  | "researching"
  | "script_ready"
  | "producing"
  | "pending_approval"
  | "approved"
  | "scheduled"
  | "published"
  | "paused"
  | "failed";

export type SeriesBudgetPolicy = {
  maxCreditsPerEpisode: number;
  maxDailyCredits: number;
  maxMonthlyCredits: number;
  maxSeriesBudget: number;
  spentDailyCredits: number;
  spentMonthlyCredits: number;
  spentSeriesCredits: number;
};

export type ContentSeriesRecord = {
  seriesId: string;
  userId: string;
  title: string;
  niche: string;
  platform: string;
  language: "en" | "te" | "hi";
  automationMode: AutomationMode;
  timezone: string;
  cadenceRule: CadenceRule;
  preferredTimeHhmm: string;
  requireHumanApproval: boolean;
  status: "draft" | "active" | "paused" | "paused_budget" | "completed";
  budget: SeriesBudgetPolicy;
  brandKitId: string | null;
  templateId: string | null;
  createdAt: string;
};

export type SeriesEpisodeRecord = {
  episodeId: string;
  seriesId: string;
  userId: string;
  episodeNumber: number;
  title: string;
  language: "en" | "te" | "hi";
  vaultResourceId: string | null;
  stage: EpisodeStage;
  scheduledForLocal: string;
  scheduledForUtcIso: string;
  estimatedCredits: number;
  creditsSpent: number;
  currentArtifactHash: string | null;
};

const TIMEZONE_OFFSETS_MIN: Record<string, number> = {
  "Asia/Kolkata": 330,
  UTC: 0,
  "America/New_York": -300,
  "America/Los_Angeles": -480,
  "Europe/London": 0,
};

/**
 * Converts local wall-clock YYYY-MM-DD + HH:mm in `timezone` (e.g. Asia/Kolkata) into a deterministic UTC ISO string.
 */
export function convertLocalSlotToUtcIso(dateYmd: string, timeHhmm: string, timezone = "Asia/Kolkata"): string {
  const [y, m, d] = dateYmd.split("-").map(Number);
  const [hh, mm] = /^\d{1,2}:\d{2}$/.test(timeHhmm) ? timeHhmm.split(":").map(Number) : [10, 0];
  const offsetMin = TIMEZONE_OFFSETS_MIN[timezone] ?? 330;
  const utcMs = Date.UTC(y, m - 1, d, hh, mm) - offsetMin * 60_000;
  return new Date(utcMs).toISOString();
}

export function generateSeriesScheduleSlots(input: {
  startDateYmd: string;
  preferredTimeHhmm: string;
  timezone: string;
  cadenceRule: CadenceRule;
  count: number;
}): Array<{ localDisplay: string; utcIso: string }> {
  const stepDays =
    input.cadenceRule === "daily" ? 1 : input.cadenceRule === "every_2_days" ? 2 : input.cadenceRule === "weekly" ? 7 : 3;
  const [y, m, d] = input.startDateYmd.split("-").map(Number);
  const slots: Array<{ localDisplay: string; utcIso: string }> = [];
  for (let i = 0; i < input.count; i++) {
    const dt = new Date(Date.UTC(y, m - 1, d + i * stepDays));
    const ymd = dt.toISOString().slice(0, 10);
    slots.push({
      localDisplay: `${ymd} ${input.preferredTimeHhmm} (${input.timezone})`,
      utcIso: convertLocalSlotToUtcIso(ymd, input.preferredTimeHhmm, input.timezone),
    });
  }
  return slots;
}

export function checkSeriesBudgetAllowance(
  series: ContentSeriesRecord,
  requestedCredits: number,
): { allowed: boolean; breachedLimit?: string } {
  const b = series.budget;
  if (requestedCredits > b.maxCreditsPerEpisode) {
    return {
      allowed: false,
      breachedLimit: `Episode cost (${requestedCredits}) exceeds maxCreditsPerEpisode (${b.maxCreditsPerEpisode}).`,
    };
  }
  if (b.spentDailyCredits + requestedCredits > b.maxDailyCredits) {
    return {
      allowed: false,
      breachedLimit: `Daily budget reached (${b.spentDailyCredits}/${b.maxDailyCredits}). Series auto-paused.`,
    };
  }
  if (b.spentMonthlyCredits + requestedCredits > b.maxMonthlyCredits) {
    return {
      allowed: false,
      breachedLimit: `Monthly series ceiling reached (${b.spentMonthlyCredits}/${b.maxMonthlyCredits}). Series auto-paused.`,
    };
  }
  if (b.spentSeriesCredits + requestedCredits > b.maxSeriesBudget) {
    return {
      allowed: false,
      breachedLimit: `Total series budget exhausted (${b.spentSeriesCredits}/${b.maxSeriesBudget}). Series auto-paused.`,
    };
  }
  return { allowed: true };
}

export function createSeriesManager(initialSeries: ContentSeriesRecord[] = [], initialEpisodes: SeriesEpisodeRecord[] = []) {
  const seriesList = [...initialSeries];
  const episodeList = [...initialEpisodes];

  function createSeries(input: {
    userId: string;
    title: string;
    niche: string;
    platform: string;
    language: "en" | "te" | "hi";
    automationMode: AutomationMode;
    timezone?: string;
    cadenceRule?: CadenceRule;
    preferredTimeHhmm?: string;
    requireHumanApproval?: boolean;
    maxCreditsPerEpisode?: number;
    maxDailyCredits?: number;
    maxMonthlyCredits?: number;
    maxSeriesBudget?: number;
    brandKitId?: string | null;
    templateId?: string | null;
    episodePlans: Array<{
      title: string;
      vaultResourceId?: string | null;
      estimatedCredits?: number;
    }>;
    startDateYmd?: string;
  }): { series: ContentSeriesRecord; episodes: SeriesEpisodeRecord[] } {
    const timezone = input.timezone ?? "Asia/Kolkata";
    const cadenceRule = input.cadenceRule ?? "every_2_days";
    const preferredTimeHhmm = input.preferredTimeHhmm ?? "10:00";
    const startDateYmd = input.startDateYmd ?? "2026-12-05";

    const series: ContentSeriesRecord = {
      seriesId: `ser_${Math.random().toString(36).slice(2, 10)}`,
      userId: input.userId,
      title: input.title.trim(),
      niche: input.niche.trim(),
      platform: input.platform,
      language: input.language,
      automationMode: input.automationMode,
      timezone,
      cadenceRule,
      preferredTimeHhmm,
      requireHumanApproval: input.requireHumanApproval ?? true,
      status: "active",
      budget: {
        maxCreditsPerEpisode: input.maxCreditsPerEpisode ?? 25,
        maxDailyCredits: input.maxDailyCredits ?? 60,
        maxMonthlyCredits: input.maxMonthlyCredits ?? 400,
        maxSeriesBudget: input.maxSeriesBudget ?? 500,
        spentDailyCredits: 0,
        spentMonthlyCredits: 0,
        spentSeriesCredits: 0,
      },
      brandKitId: input.brandKitId ?? null,
      templateId: input.templateId ?? null,
      createdAt: new Date().toISOString(),
    };
    seriesList.unshift(series);

    const slots = generateSeriesScheduleSlots({
      startDateYmd,
      preferredTimeHhmm,
      timezone,
      cadenceRule,
      count: input.episodePlans.length,
    });

    const episodes: SeriesEpisodeRecord[] = input.episodePlans.map((plan, idx) => {
      const ep: SeriesEpisodeRecord = {
        episodeId: `ep_${Math.random().toString(36).slice(2, 10)}`,
        seriesId: series.seriesId,
        userId: input.userId,
        episodeNumber: idx + 1,
        title: plan.title,
        language: input.language,
        vaultResourceId: plan.vaultResourceId ?? null,
        stage: "planned",
        scheduledForLocal: slots[idx].localDisplay,
        scheduledForUtcIso: slots[idx].utcIso,
        estimatedCredits: plan.estimatedCredits ?? 10,
        creditsSpent: 0,
        currentArtifactHash: null,
      };
      episodeList.push(ep);
      return ep;
    });

    return { series, episodes };
  }

  function advanceEpisodeRun(input: {
    episodeId: string;
    creditsToCharge: number;
    artifactHash?: string | null;
    verifyApproval?: (args: { episodeId: string; targetType: ApprovalTargetType; currentArtifactHash: string }) => {
      valid: boolean;
      reason?: string;
    };
    requestedTargetStage: "producing" | "pending_approval" | "scheduled" | "published";
  }): { ok: boolean; episode: SeriesEpisodeRecord; series: ContentSeriesRecord; reason?: string } {
    const ep = episodeList.find((e) => e.episodeId === input.episodeId);
    if (!ep) throw new Error(`Episode not found: ${input.episodeId}`);
    const ser = seriesList.find((s) => s.seriesId === ep.seriesId);
    if (!ser) throw new Error(`Series not found: ${ep.seriesId}`);

    if (ser.status === "paused" || ser.status === "paused_budget") {
      return { ok: false, episode: ep, series: ser, reason: `Series is currently "${ser.status}".` };
    }

    if (input.creditsToCharge > 0) {
      const budgetCheck = checkSeriesBudgetAllowance(ser, input.creditsToCharge);
      if (!budgetCheck.allowed) {
        ser.status = "paused_budget";
        ep.stage = "paused";
        return { ok: false, episode: ep, series: ser, reason: budgetCheck.breachedLimit };
      }
      ser.budget.spentDailyCredits += input.creditsToCharge;
      ser.budget.spentMonthlyCredits += input.creditsToCharge;
      ser.budget.spentSeriesCredits += input.creditsToCharge;
      ep.creditsSpent += input.creditsToCharge;
    }

    if (input.artifactHash) {
      ep.currentArtifactHash = input.artifactHash;
    }

    if (
      (input.requestedTargetStage === "scheduled" || input.requestedTargetStage === "published") &&
      ser.requireHumanApproval
    ) {
      if (!ep.currentArtifactHash || !input.verifyApproval) {
        ep.stage = "pending_approval";
        return {
          ok: false,
          episode: ep,
          series: ser,
          reason: "Human approval checkpoint required before scheduling or publishing.",
        };
      }
      const approval = input.verifyApproval({
        episodeId: ep.episodeId,
        targetType: "final_render",
        currentArtifactHash: ep.currentArtifactHash,
      });
      if (!approval.valid) {
        ep.stage = "pending_approval";
        return { ok: false, episode: ep, series: ser, reason: approval.reason };
      }
    }

    ep.stage = input.requestedTargetStage;
    return { ok: true, episode: ep, series: ser };
  }

  return {
    listSeries: (userId?: string) => (userId ? seriesList.filter((s) => s.userId === userId) : [...seriesList]),
    listEpisodes: (seriesId?: string) => (seriesId ? episodeList.filter((e) => e.seriesId === seriesId) : [...episodeList]),
    createSeries,
    advanceEpisodeRun,
  };
}
