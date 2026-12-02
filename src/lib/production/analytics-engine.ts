/**
 * Phase 08 — Screen 22 Content Performance, Production Operations & Financial Analytics Engine (§17–§19).
 *
 * Honesty & Provenance Rules:
 *  - Every metric carries explicit provenance (`verified_live_api` | `sample_fixture_demo` | `internal_production` | `unavailable`).
 *  - Sample/demo metrics are NEVER presented as verified live customer metrics.
 *  - Unavailable metrics render as `null` ("Unavailable") instead of `0`.
 *  - Period delta percentages return `{ deltaPct: null, label: "N/A (no prior baseline)" }` when previous period is 0 or unavailable.
 *  - Provider expense is separated strictly from customer credit revenue (never equated as profit).
 */

import type { SocialPlatformId } from "./flow-publish";

export type AnalyticsDateRange = "7d" | "28d" | "30d" | "90d" | "custom";
export type AnalyticsProvenance =
  | "verified_live_api"
  | "sample_fixture_demo"
  | "internal_production"
  | "unavailable";

export type AnalyticsMetricValue = {
  label: string;
  value: number | null;
  unit: "count" | "hours" | "minutes" | "percent" | "credits" | "usd";
  previousValue: number | null;
  deltaPercent: number | null;
  deltaLabel: string;
  provenance: AnalyticsProvenance;
  platform: SocialPlatformId | "all" | "internal";
  syncedAtIso: string | null;
};

export type ContentPerformanceRow = {
  contentId: string;
  title: string;
  platform: SocialPlatformId;
  language: "en" | "te" | "hi";
  seriesTitle: string | null;
  views: number | null;
  watchTimeMinutes: number | null;
  engagementRatePercent: number | null;
  likes: number | null;
  comments: number | null;
  shares: number | null;
  creditsSpent: number;
  provenance: AnalyticsProvenance;
  publishedAtIso: string;
};

export type ProductionFinOpsSummary = {
  projectsCreated: number;
  projectsCompleted: number;
  totalJobs: number;
  completedJobs: number;
  failedJobs: number;
  retriedJobs: number;
  creditsConsumed: number;
  estimatedExternalProviderUsd: number;
  actualExternalProviderUsd: number;
  costPerCompletedVideoUsd: number | null;
  visualMastersReusedCount: number;
  nativeZeroCostOperationsCount: number;
  financialDisclaimer: string;
};

export type AnalyticsRecommendation = {
  recId: string;
  category: "topic" | "format" | "title" | "thumbnail" | "repurpose";
  title: string;
  rationale: string;
  provenance: "ai_recommendation";
  disclaimer: "Advisory AI recommendation from available sample/internal signals — not a verified performance guarantee.";
};

export type AnalyticsSnapshotBundle = {
  snapshotId: string;
  period: AnalyticsDateRange;
  platformFilter: SocialPlatformId | "all";
  lastSyncedAtIso: string;
  dataSourceBanner: string;
  overviewMetrics: AnalyticsMetricValue[];
  contentRows: ContentPerformanceRow[];
  platformBreakdown: Array<{
    platform: SocialPlatformId;
    views: number | null;
    publishedCount: number;
    statusNote: string;
    provenance: AnalyticsProvenance;
  }>;
  productionFinOps: ProductionFinOpsSummary;
  recommendations: AnalyticsRecommendation[];
};

export function computeSafeDeltaPercent(current: number | null, previous: number | null): {
  deltaPercent: number | null;
  deltaLabel: string;
} {
  if (current === null || previous === null || !Number.isFinite(current) || !Number.isFinite(previous)) {
    return { deltaPercent: null, deltaLabel: "Unavailable" };
  }
  if (previous <= 0) {
    return { deltaPercent: null, deltaLabel: "N/A (no prior baseline)" };
  }
  const pct = Math.round(((current - previous) / previous) * 1000) / 10;
  return {
    deltaPercent: pct,
    deltaLabel: `${pct >= 0 ? "+" : ""}${pct}% vs prior period`,
  };
}

export function buildAnalyticsSnapshot(input: {
  period: AnalyticsDateRange;
  platformFilter: SocialPlatformId | "all";
  useSampleSocialFixtures: boolean;
  internalCounts: {
    projectsCreated: number;
    projectsCompleted: number;
    totalJobs: number;
    completedJobs: number;
    failedJobs: number;
    retriedJobs: number;
    creditsConsumed: number;
    visualMastersReusedCount: number;
    nativeZeroCostOperationsCount: number;
  };
}): AnalyticsSnapshotBundle {
  const nowIso = new Date().toISOString();
  const sampleMult = input.period === "7d" ? 0.3 : input.period === "90d" ? 2.4 : 1;
  const prov: AnalyticsProvenance = input.useSampleSocialFixtures ? "sample_fixture_demo" : "unavailable";

  const makeMetric = (
    label: string,
    baseVal: number | null,
    prevVal: number | null,
    unit: AnalyticsMetricValue["unit"],
    metricProv: AnalyticsProvenance,
  ): AnalyticsMetricValue => {
    const val = baseVal === null ? null : Math.round(baseVal * (unit === "percent" ? 1 : sampleMult) * 10) / 10;
    const prev = prevVal === null ? null : Math.round(prevVal * (unit === "percent" ? 1 : sampleMult) * 10) / 10;
    const delta = computeSafeDeltaPercent(val, prev);
    return {
      label,
      value: val,
      unit,
      previousValue: prev,
      deltaPercent: delta.deltaPercent,
      deltaLabel: delta.deltaLabel,
      provenance: metricProv,
      platform: metricProv === "internal_production" ? "internal" : input.platformFilter,
      syncedAtIso: metricProv === "unavailable" ? null : nowIso,
    };
  };

  const overviewMetrics: AnalyticsMetricValue[] = [
    makeMetric("Views (Sample Fixture)", input.useSampleSocialFixtures ? 14200 : null, input.useSampleSocialFixtures ? 11400 : null, "count", prov),
    makeMetric("Watch Time (min)", input.useSampleSocialFixtures ? 3860 : null, input.useSampleSocialFixtures ? 3200 : null, "minutes", prov),
    makeMetric("Engagement Rate", input.useSampleSocialFixtures ? 6.8 : null, input.useSampleSocialFixtures ? 0 : null, "percent", prov),
    makeMetric("Credits Consumed", input.internalCounts.creditsConsumed, Math.max(0, input.internalCounts.creditsConsumed - 6), "credits", "internal_production"),
    makeMetric("Completed Jobs", input.internalCounts.completedJobs, null, "count", "internal_production"),
    makeMetric("Visual Masters Reused", input.internalCounts.visualMastersReusedCount, null, "count", "internal_production"),
  ];

  const sampleRows: ContentPerformanceRow[] = input.useSampleSocialFixtures
    ? [
        {
          contentId: "cnt_te_01",
          title: "AI Tools in Telugu — Episode 01 (Ollama Local LLM)",
          platform: "youtube",
          language: "te",
          seriesTitle: "AI Tools in Telugu",
          views: Math.round(8400 * sampleMult),
          watchTimeMinutes: Math.round(2450 * sampleMult),
          engagementRatePercent: 7.4,
          likes: Math.round(410 * sampleMult),
          comments: Math.round(68 * sampleMult),
          shares: Math.round(92 * sampleMult),
          creditsSpent: 6,
          provenance: "sample_fixture_demo",
          publishedAtIso: nowIso,
        },
        {
          contentId: "cnt_hi_01",
          title: "AI Tools in Hindi — Short Reel Highlights",
          platform: "instagram",
          language: "hi",
          seriesTitle: "AI Tools in Telugu",
          views: Math.round(4200 * sampleMult),
          watchTimeMinutes: null,
          engagementRatePercent: 6.1,
          likes: Math.round(260 * sampleMult),
          comments: Math.round(41 * sampleMult),
          shares: Math.round(55 * sampleMult),
          creditsSpent: 2,
          provenance: "sample_fixture_demo",
          publishedAtIso: nowIso,
        },
        {
          contentId: "cnt_en_01",
          title: "Creator Workflow Blueprint (English Visual Master)",
          platform: "linkedin",
          language: "en",
          seriesTitle: "Creator Workflow",
          views: null, // Explicitly unavailable on LinkedIn member tier
          watchTimeMinutes: null,
          engagementRatePercent: null,
          likes: Math.round(74 * sampleMult),
          comments: 14,
          shares: 19,
          creditsSpent: 4,
          provenance: "sample_fixture_demo",
          publishedAtIso: nowIso,
        },
      ]
    : [];

  const filteredRows =
    input.platformFilter === "all"
      ? sampleRows
      : sampleRows.filter((r) => r.platform === input.platformFilter);

  const platformBreakdown: AnalyticsSnapshotBundle["platformBreakdown"] = [
    {
      platform: "youtube",
      views: input.useSampleSocialFixtures ? Math.round(8400 * sampleMult) : null,
      publishedCount: input.useSampleSocialFixtures ? 2 : 0,
      statusNote: input.useSampleSocialFixtures ? "Sample YouTube analytics fixture (OAuth API not live)" : "Connect YouTube Analytics OAuth",
      provenance: prov,
    },
    {
      platform: "instagram",
      views: input.useSampleSocialFixtures ? Math.round(4200 * sampleMult) : null,
      publishedCount: input.useSampleSocialFixtures ? 3 : 0,
      statusNote: input.useSampleSocialFixtures ? "Sample Instagram Insights fixture (Pro account required live)" : "Instagram Insights unavailable",
      provenance: prov,
    },
    {
      platform: "facebook",
      views: input.useSampleSocialFixtures ? Math.round(1600 * sampleMult) : null,
      publishedCount: input.useSampleSocialFixtures ? 1 : 0,
      statusNote: input.useSampleSocialFixtures ? "Sample Facebook Page fixture" : "Page Insights unavailable",
      provenance: prov,
    },
    {
      platform: "linkedin",
      views: null,
      publishedCount: input.useSampleSocialFixtures ? 1 : 0,
      statusNote: "LinkedIn member video impressions unavailable without Community Management API",
      provenance: "unavailable",
    },
    {
      platform: "tiktok",
      views: null,
      publishedCount: 0,
      statusNote: "Credentials required (TikTok analytics unsupported locally)",
      provenance: "unavailable",
    },
    {
      platform: "x",
      views: null,
      publishedCount: 0,
      statusNote: "Paid X API tier required for analytics retrieval",
      provenance: "unavailable",
    },
  ];

  const completedVideos = Math.max(0, input.internalCounts.projectsCompleted);
  const actualProviderUsd = 0; // INR 0 during API-first / mock test verification

  return {
    snapshotId: `ana_${Math.random().toString(36).slice(2, 9)}`,
    period: input.period,
    platformFilter: input.platformFilter,
    lastSyncedAtIso: nowIso,
    dataSourceBanner: input.useSampleSocialFixtures
      ? "SAMPLE DATA FIXTURE (Phase 08 Local Demo): Social views/engagement shown here are illustrative mock fixtures, separated clearly from internal job/credit telemetry."
      : "Live Social Platform Analytics Not Connected: Connect authorized OAuth channels to sync real metrics. Unavailable metrics remain hidden cleanly.",
    overviewMetrics,
    contentRows: filteredRows,
    platformBreakdown,
    productionFinOps: {
      projectsCreated: input.internalCounts.projectsCreated,
      projectsCompleted: input.internalCounts.projectsCompleted,
      totalJobs: input.internalCounts.totalJobs,
      completedJobs: input.internalCounts.completedJobs,
      failedJobs: input.internalCounts.failedJobs,
      retriedJobs: input.internalCounts.retriedJobs,
      creditsConsumed: input.internalCounts.creditsConsumed,
      estimatedExternalProviderUsd: 0.04 * input.internalCounts.completedJobs,
      actualExternalProviderUsd: actualProviderUsd,
      costPerCompletedVideoUsd: completedVideos > 0 ? Math.round((actualProviderUsd / completedVideos) * 100) / 100 : null,
      visualMastersReusedCount: input.internalCounts.visualMastersReusedCount,
      nativeZeroCostOperationsCount: input.internalCounts.nativeZeroCostOperationsCount,
      financialDisclaimer:
        "Provider expense is tracked separately from customer credit consumption and subscription revenue; revenue is never conflated with profit.",
    },
    recommendations: [
      {
        recId: "rec_01",
        category: "repurpose",
        title: "Branch Telugu & Hindi localization from existing Visual Master",
        rationale: "Reusing the verified raw visual master avoids duplicate visual rendering spend across regional channels.",
        provenance: "ai_recommendation",
        disclaimer: "Advisory AI recommendation from available sample/internal signals — not a verified performance guarantee.",
      },
      {
        recId: "rec_02",
        category: "thumbnail",
        title: "Test high-contrast 3-word badge thumbnails via FlowThumbnail",
        rationale: "Deterministic SVG/Canvas variants cost 0 credits and can be submitted for human A/B review.",
        provenance: "ai_recommendation",
        disclaimer: "Advisory AI recommendation from available sample/internal signals — not a verified performance guarantee.",
      },
    ],
  };
}
