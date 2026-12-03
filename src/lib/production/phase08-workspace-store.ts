/**
 * Phase 08 Workspace Store (Screen 20 Queue & Exports, Screen 21 Approvals & Publishing, Screen 22 Analytics).
 */

import type { ExportRecord } from "./export-center";
import type { MockSocialConnection, PublishingDraftAndSchedule } from "./flow-publish";

const PHASE08_KEY = "cfv2:phase08-workspace:v1";
export const PHASE08_UPDATED_EVENT = "cfv2:phase08-workspace-updated";

export type Phase08JobItem = {
  jobId: string;
  projectTitle: string;
  category:
    | "text_generation"
    | "script_generation"
    | "image_generation"
    | "video_generation"
    | "voiceover_generation"
    | "video_rendering"
    | "thumbnail_export"
    | "carousel_export"
    | "publishing";
  engineId: string;
  modelId: string;
  status: "queued" | "processing" | "rendering" | "awaiting_approval" | "completed" | "failed" | "cancelled";
  progressPercent: number | null; // null = honest indeterminate
  creditsEstimated: number;
  creditsCharged: number;
  uncertainCompletion: boolean;
  errorMessage: string | null;
  createdAtIso: string;
};

export type Phase08WorkspaceState = {
  jobs: Phase08JobItem[];
  exports: ExportRecord[];
  connections: MockSocialConnection[];
  publishingPosts: PublishingDraftAndSchedule[];
  useSampleAnalyticsFixtures: boolean;
};

function createDefaultPhase08Workspace(): Phase08WorkspaceState {
  const now = new Date().toISOString();
  const ytConn: MockSocialConnection = {
    connectionId: "conn_mock_yt_01",
    userId: "local-owner",
    platform: "youtube",
    accountLabel: "ProdXStore Telugu (Mock Channel)",
    handle: "@prodxstore_telugu",
    status: "connected",
    scopes: ["youtube.upload", "youtube.readonly", "yt-analytics.readonly"],
    tokenExpiresAtIso: new Date(Date.now() + 29 * 86400_000).toISOString(),
    lastSyncedAtIso: now,
    isMock: true,
  };
  const igConn: MockSocialConnection = {
    connectionId: "conn_mock_ig_01",
    userId: "local-owner",
    platform: "instagram",
    accountLabel: "ProdXStore Creators (Mock IG)",
    handle: "@prodxstore",
    status: "expired",
    scopes: ["instagram_basic", "instagram_content_publish"],
    tokenExpiresAtIso: new Date(Date.now() - 86400_000).toISOString(),
    lastSyncedAtIso: now,
    isMock: true,
  };

  const exportsSeed: ExportRecord[] = [
    {
      exportId: "exp_seed_mp4_01",
      userId: "local-owner",
      projectId: "proj_ai_tools_te",
      compositionVersion: 2,
      outputAssetId: "asset_ep01_final",
      outputName: "ai-tools-telugu-ep01-1080p.mp4",
      category: "video",
      format: "mp4",
      language: "te",
      resolution: "1920x1080",
      aspectRatio: "16:9",
      fps: 30,
      durationSec: 18.0,
      byteSize: 2_450_000,
      storagePath: "local-owner/exports/ai-tools-telugu-ep01-1080p.mp4",
      checksumHash: "vh_exp01_verified",
      validationStatus: "verified",
      validationNotes: "Verified MP4 container + H.264/AAC stream metadata.",
      isRawVisualMaster: false,
      createdAt: now,
    },
    {
      exportId: "exp_seed_raw_master",
      userId: "local-owner",
      projectId: "proj_ai_tools_te",
      compositionVersion: 1,
      outputAssetId: "asset_ep01_raw_master",
      outputName: "ai-tools-visual-master.mp4",
      category: "video",
      format: "mp4",
      language: "en",
      resolution: "1920x1080",
      aspectRatio: "16:9",
      fps: 30,
      durationSec: 18.0,
      byteSize: 2_100_000,
      storagePath: "local-owner/masters/ai-tools-visual-master.mp4",
      checksumHash: "vh_raw_master_v1",
      validationStatus: "verified",
      validationNotes: "Reusable Raw Visual Master for EN/TE/HI localization branches.",
      isRawVisualMaster: true,
      createdAt: now,
    },
    {
      exportId: "exp_seed_srt_te",
      userId: "local-owner",
      projectId: "proj_ai_tools_te",
      compositionVersion: 2,
      outputAssetId: "asset_ep01_sub_te",
      outputName: "ep01-subtitles-te.srt",
      category: "subtitle",
      format: "srt",
      language: "te",
      resolution: null,
      aspectRatio: null,
      fps: null,
      durationSec: 18.0,
      byteSize: 1_840,
      storagePath: "local-owner/subtitles/ep01-subtitles-te.srt",
      checksumHash: "vh_sub_te_v2",
      validationStatus: "verified",
      validationNotes: "UTF-8 Telugu Unicode verified.",
      isRawVisualMaster: false,
      createdAt: now,
    },
  ];

  const postsSeed: PublishingDraftAndSchedule[] = [
    {
      postId: "pub_seed_ep01",
      userId: "local-owner",
      projectId: "proj_ai_tools_te",
      language: "te",
      platform: "youtube",
      connectionId: ytConn.connectionId,
      title: "Top AI Tools for Creators in Telugu — Episode 01",
      description: "Complete step-by-step local AI workflow in Telugu. Comment TOOLS for Vault links.",
      hashtags: ["#AITools", "#TeluguCreators", "#CreatorFlowAI"],
      finalRenderAssetId: "asset_ep01_final",
      finalRenderHash: "vh_exp01_verified",
      thumbnailHash: "vh_thumb_ep01_v1",
      visibility: "public",
      timezone: "Asia/Kolkata",
      scheduledLocalDisplay: "2026-12-05 10:00 (Asia/Kolkata)",
      scheduledAtUtcIso: "2026-12-05T04:30:00.000Z",
      schedulingMode: "platform_native",
      aiDisclosureIncluded: true,
      rightsConfirmedByHuman: true,
      approvalState: "pending",
      approvalSnapshot: null,
      reviewNotes: null,
      publishState: "draft",
      idempotencyKey: "idem_seed_ep01",
      externalMockPostId: null,
      qaChecklist: [],
    },
  ];

  const jobsSeed: Phase08JobItem[] = [
    {
      jobId: "job_render_ep01",
      projectTitle: "AI Tools in Telugu — Episode 01",
      category: "video_rendering",
      engineId: "flow-render",
      modelId: "ffmpeg-9-cpu",
      status: "completed",
      progressPercent: 100,
      creditsEstimated: 0,
      creditsCharged: 0,
      uncertainCompletion: false,
      errorMessage: null,
      createdAtIso: now,
    },
    {
      jobId: "job_sub_te_01",
      projectTitle: "Episode 01 Telugu Subtitles",
      category: "carousel_export",
      engineId: "flow-subtitle",
      modelId: "deterministic-srt-vtt",
      status: "completed",
      progressPercent: 100,
      creditsEstimated: 0,
      creditsCharged: 0,
      uncertainCompletion: false,
      errorMessage: null,
      createdAtIso: now,
    },
    {
      jobId: "job_api_vid_02",
      projectTitle: "Episode 02 Hook Clip (External API Poll)",
      category: "video_generation",
      engineId: "external-fal-video",
      modelId: "bytedance/seedance-2.0/fast",
      status: "awaiting_approval",
      progressPercent: null, // Honest indeterminate progress
      creditsEstimated: 15,
      creditsCharged: 0,
      uncertainCompletion: false,
      errorMessage: null,
      createdAtIso: now,
    },
  ];

  return {
    jobs: jobsSeed,
    exports: exportsSeed,
    connections: [ytConn, igConn],
    publishingPosts: postsSeed,
    useSampleAnalyticsFixtures: true,
  };
}

export function readPhase08Workspace(): Phase08WorkspaceState {
  if (typeof window === "undefined") return createDefaultPhase08Workspace();
  try {
    const raw = window.localStorage.getItem(PHASE08_KEY);
    if (!raw) {
      const seed = createDefaultPhase08Workspace();
      window.localStorage.setItem(PHASE08_KEY, JSON.stringify(seed));
      return seed;
    }
    return JSON.parse(raw) as Phase08WorkspaceState;
  } catch {
    return createDefaultPhase08Workspace();
  }
}

export function savePhase08Workspace(next: Phase08WorkspaceState) {
  if (typeof window === "undefined") return;
  window.localStorage.setItem(PHASE08_KEY, JSON.stringify(next));
  window.dispatchEvent(new CustomEvent(PHASE08_UPDATED_EVENT));
}
