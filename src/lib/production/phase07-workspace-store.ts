/**
 * Phase 07 Local Workspace & Ecosystem Persistence Store.
 *
 * Keeps interactive state synchronized across:
 *  - Screen 16 Research & SEO + Virtual Vault capture
 *  - Screen 17 Media Library DAM details & reference checks
 *  - Screen 18 Templates & Brand Kits EN/TE/HI defaults
 *  - Screen 19 Content Series, Virtual Vault, Workflows A–J, Content Factory, Comment Automation & Approvals
 *  - Screen 23 AI Agent Control Center (25 Agents)
 *
 * Syncs with live Supabase server functions in routes where existing tables exist (`asset_library`,
 * `research_reports`, `brand_kits`, `templates`) while enabling complete offline/local sandbox operation
 * at INR 0 external API spend.
 */

import type { VaultCollection, VaultResource } from "./virtual-vault";
import type { BrandKitProfile } from "./templates-brand-manager";
import type { ContentSeriesRecord, SeriesEpisodeRecord } from "./content-series-engine";
import type { ApprovalItem } from "./human-approvals";
import type { CommentAutomationRule, CommentDeliveryOutcome } from "./comment-automation";
import { AGENT_REGISTRY_25, type AgentExecutionAudit } from "./agent-control-center";

const WORKSPACE_KEY = "cfv2:phase07-workspace:v1";
export const PHASE07_UPDATED_EVENT = "cfv2:phase07-workspace-updated";

export type Phase07WorkspaceState = {
  vaultCollections: VaultCollection[];
  vaultResources: VaultResource[];
  brandKits: BrandKitProfile[];
  series: ContentSeriesRecord[];
  episodes: SeriesEpisodeRecord[];
  approvals: ApprovalItem[];
  commentRules: CommentAutomationRule[];
  commentLogs: CommentDeliveryOutcome[];
  agentStates: Record<string, { enabled: boolean }>;
  agentAudits: AgentExecutionAudit[];
};

function createDefaultWorkspaceState(): Phase07WorkspaceState {
  const now = new Date().toISOString();
  const defaultBrandKit: BrandKitProfile = {
    brandKitId: "bk_prodxstore_primary",
    ownerId: "local-owner",
    name: "ProdXStore Primary Brand",
    isDefault: true,
    primaryColor: "#7C3AED",
    secondaryColor: "#F97316",
    accentColor: "#06B6D4",
    headingFont: "Poppins",
    bodyFont: "Inter",
    logoAssetId: null,
    watermarkAssetId: null,
    voiceToneByLanguage: {
      en: "Clear, authoritative, creator-friendly, zero hype",
      te: "సహజమైన తెలుగు, ప్రాక్టికల్ మరియు స్పష్టమైన ట్యూటోరియల్ శైలి",
      hi: "आसान हिंदी, व्यावहारिक और भरोसेमंद क्रिएटर अंदाज़",
    },
    defaultCta: "Comment TOOLS below for the curated Virtual Vault resource pack",
    keywords: ["CreatorFlowAI", "ProdXStore", "AI Tools", "Workflow Automation"],
  };

  const defaultCol: VaultCollection = {
    collectionId: "vcol_ai_tools_telugu",
    userId: "local-owner",
    name: "AI Tools Series (10 Curated Resources)",
    description: "Curated public AI tools, open-weight repos, and notes for the 10-episode Telugu series.",
    tags: ["ai-tools", "telugu", "series"],
    color: "#7C3AED",
    createdAt: now,
  };

  const seedTools: Array<{
    id: string;
    type: VaultResource["type"];
    title: string;
    url: string;
    lang: "en" | "te" | "hi";
    summary: string;
    tags: string[];
  }> = [
    { id: "vres_01", type: "ai_tool", title: "Ollama Local LLM Runtime", url: "https://ollama.com", lang: "te", summary: "Run open-weight text models locally without per-token API spend.", tags: ["llm", "native", "tools"] },
    { id: "vres_02", type: "github_repo", title: "faster-whisper (GitHub)", url: "https://github.com/SYSTRAN/faster-whisper", lang: "te", summary: "Fast CTranslate2 Whisper transcription for multilingual EN/TE/HI captions.", tags: ["subtitles", "stt", "open-source"] },
    { id: "vres_03", type: "ai_tool", title: "FFmpeg Media Engine", url: "https://ffmpeg.org", lang: "en", summary: "Deterministic local audio/video composition, normalization, and MP4 export.", tags: ["video", "audio", "ffmpeg"] },
    { id: "vres_04", type: "ai_tool", title: "FLUX.1-schnell (Apache-2.0)", url: "https://huggingface.co/black-forest-labs/FLUX.1-schnell", lang: "en", summary: "Permissively licensed open-weight fast image generation.", tags: ["image", "open-weight"] },
    { id: "vres_05", type: "web_url", title: "CreatorFlowAI Multilingual Guide", url: "https://creatorflowai.prodxstore.com", lang: "te", summary: "Workflow blueprint: Visual Master -> English, Telugu & Hindi branches.", tags: ["multilingual", "te", "hi"] },
  ];

  const vaultResources: VaultResource[] = seedTools.map((t, idx) => ({
    resourceId: t.id,
    userId: "local-owner",
    collectionId: defaultCol.collectionId,
    type: t.type,
    title: t.title,
    url: t.url,
    sourceDomain: new URL(t.url).hostname,
    summary: t.summary,
    notes: "Saved inside CreatorFlowAI Virtual Vault (external URL metadata only; never cloned/executed).",
    language: t.lang,
    tags: t.tags,
    contentHash: `vh_seed_${idx + 1}`,
    trustLabel: t.type === "github_repo" ? "metadata_inspected" : "unverified_external",
    isFavorite: idx < 2,
    usedInSeriesIds: ["ser_telugu_ai_tools"],
    createdAt: now,
    updatedAt: now,
  }));

  const defaultSeries: ContentSeriesRecord = {
    seriesId: "ser_telugu_ai_tools",
    userId: "local-owner",
    title: "AI Tools in Telugu",
    niche: "Creator Productivity & Open-Weight AI",
    platform: "youtube",
    language: "te",
    automationMode: "assisted",
    timezone: "Asia/Kolkata",
    cadenceRule: "every_2_days",
    preferredTimeHhmm: "10:00",
    requireHumanApproval: true,
    status: "active",
    budget: {
      maxCreditsPerEpisode: 25,
      maxDailyCredits: 60,
      maxMonthlyCredits: 400,
      maxSeriesBudget: 500,
      spentDailyCredits: 0,
      spentMonthlyCredits: 18,
      spentSeriesCredits: 42,
    },
    brandKitId: defaultBrandKit.brandKitId,
    templateId: "tpl_series_10ep",
    createdAt: now,
  };

  const episodes: SeriesEpisodeRecord[] = [
    {
      episodeId: "ep_seed_01",
      seriesId: defaultSeries.seriesId,
      userId: "local-owner",
      episodeNumber: 1,
      title: "ఎపిసోడ్ 1: Ollama Local LLM Runtime తెలుగు గైడ్",
      language: "te",
      vaultResourceId: "vres_01",
      stage: "pending_approval",
      scheduledForLocal: "2026-12-05 10:00 (Asia/Kolkata)",
      scheduledForUtcIso: "2026-12-05T04:30:00.000Z",
      estimatedCredits: 12,
      creditsSpent: 6,
      currentArtifactHash: "vh_ep01_v2_hash",
    },
    {
      episodeId: "ep_seed_02",
      seriesId: defaultSeries.seriesId,
      userId: "local-owner",
      episodeNumber: 2,
      title: "ఎపిసోడ్ 2: faster-whisper ఉచిత సబ్‌టైటిల్స్ వర్క్‌ఫ్లో",
      language: "te",
      vaultResourceId: "vres_02",
      stage: "script_ready",
      scheduledForLocal: "2026-12-07 10:00 (Asia/Kolkata)",
      scheduledForUtcIso: "2026-12-07T04:30:00.000Z",
      estimatedCredits: 10,
      creditsSpent: 2,
      currentArtifactHash: "vh_ep02_v1_hash",
    },
    {
      episodeId: "ep_seed_03",
      seriesId: defaultSeries.seriesId,
      userId: "local-owner",
      episodeNumber: 3,
      title: "ఎపిసోడ్ 3: FFmpeg తో ఆటోమేటిక్ వీడియో ఎడిటింగ్",
      language: "te",
      vaultResourceId: "vres_03",
      stage: "planned",
      scheduledForLocal: "2026-12-09 10:00 (Asia/Kolkata)",
      scheduledForUtcIso: "2026-12-09T04:30:00.000Z",
      estimatedCredits: 12,
      creditsSpent: 0,
      currentArtifactHash: null,
    },
  ];

  const approvals: ApprovalItem[] = [
    {
      approvalId: "apr_seed_ep01",
      userId: "local-owner",
      seriesId: defaultSeries.seriesId,
      episodeId: "ep_seed_01",
      projectId: null,
      targetType: "final_render",
      targetLabel: "Episode 01 — Telugu AI Tools Script & Final Render (v2)",
      artifactHash: "vh_ep01_v2_hash",
      versionNumber: 2,
      status: "pending",
      reviewerId: null,
      reviewerNotes: null,
      createdAt: now,
      decidedAt: null,
    },
    {
      approvalId: "apr_seed_ep02",
      userId: "local-owner",
      seriesId: defaultSeries.seriesId,
      episodeId: "ep_seed_02",
      projectId: null,
      targetType: "script",
      targetLabel: "Episode 02 — Telugu Whisper Subtitles Script (v1)",
      artifactHash: "vh_ep02_v1_hash",
      versionNumber: 1,
      status: "pending",
      reviewerId: null,
      reviewerNotes: null,
      createdAt: now,
      decidedAt: null,
    },
  ];

  const commentRules: CommentAutomationRule[] = [
    {
      ruleId: "crule_tools_ig",
      userId: "local-owner",
      seriesId: defaultSeries.seriesId,
      platform: "instagram",
      keyword: "TOOLS",
      vaultCollectionId: defaultCol.collectionId,
      vaultResourceUrl: "https://creatorflowai.prodxstore.com/vault/ai-tools-telugu",
      replyTemplate: "Hey {{handle}}! Here is the curated Virtual Vault pack: {{resource_url}}",
      requiresApproval: true,
      isEnabled: true,
      rateLimitPerHour: 30,
      cooldownMinutes: 1440,
    },
  ];

  const agentStates: Record<string, { enabled: boolean }> = {};
  for (const a of AGENT_REGISTRY_25) {
    agentStates[a.code] = { enabled: a.enabled };
  }

  return {
    vaultCollections: [defaultCol],
    vaultResources,
    brandKits: [defaultBrandKit],
    series: [defaultSeries],
    episodes,
    approvals,
    commentRules,
    commentLogs: [],
    agentStates,
    agentAudits: [],
  };
}

export function readPhase07Workspace(): Phase07WorkspaceState {
  if (typeof window === "undefined") return createDefaultWorkspaceState();
  try {
    const raw = window.localStorage.getItem(WORKSPACE_KEY);
    if (!raw) {
      const seed = createDefaultWorkspaceState();
      window.localStorage.setItem(WORKSPACE_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as Phase07WorkspaceState;
  } catch {
    return createDefaultWorkspaceState();
  }
}

export function savePhase07Workspace(next: Phase07WorkspaceState) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(WORKSPACE_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(PHASE07_UPDATED_EVENT));
}
