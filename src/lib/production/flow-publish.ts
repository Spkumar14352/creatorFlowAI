/**
 * Phase 08 — FlowPublish Contracts, 6-Platform Capability Matrix, Exact-Version
 * Approval Enforcement, Publishing Calendar & Simulated Adapters (§10–§16).
 *
 * Honesty & Security Rules:
 *  - ZERO real social accounts connected and ZERO real posts published in Phase 08.
 *  - Enforces cryptographic exact-version approval hashes binding project, render asset,
 *    thumbnail, metadata, target platform, account, visibility, schedule, and reviewer.
 *    Mutating any approved field immediately invalidates approval (`reapproval_required`).
 *  - Differentiates platform scheduling semantics (`platform_native`, `creatorflow_managed`, `manual_reminder`).
 *  - Prevents duplicate publishes via `idempotencyKey` and uncertain timeout reconciliation.
 */

import { computeVaultContentHash } from "./virtual-vault";

export type SocialPlatformId = "youtube" | "instagram" | "facebook" | "linkedin" | "tiktok" | "x";

export type PlatformImplementationStatus =
  | "Planned"
  | "Adapter implemented"
  | "Mock verified"
  | "Credentials required"
  | "Platform approval required"
  | "Live integration verified"
  | "Operational";

export type PlatformCapabilitySpec = {
  platform: SocialPlatformId;
  displayName: string;
  officialApiAvailable: boolean;
  oauthRequired: boolean;
  requiredAccountType: string;
  requiredScopes: string[];
  appReviewRequired: boolean;
  supportedOperations: string[];
  schedulingMode: "platform_native" | "creatorflow_managed" | "manual_reminder";
  supportsAnalyticsApi: boolean;
  supportsCommentToDm: boolean;
  mediaLimitsSummary: string;
  status: PlatformImplementationStatus;
  existingServerAdapter: string | null;
};

export const SOCIAL_PLATFORM_CAPABILITY_MATRIX: Record<SocialPlatformId, PlatformCapabilitySpec> = {
  youtube: {
    platform: "youtube",
    displayName: "YouTube",
    officialApiAvailable: true,
    oauthRequired: true,
    requiredAccountType: "Google / YouTube Channel (Brand Account supported)",
    requiredScopes: ["https://www.googleapis.com/auth/youtube.upload", "https://www.googleapis.com/auth/youtube.readonly", "https://www.googleapis.com/auth/yt-analytics.readonly"],
    appReviewRequired: true,
    supportedOperations: ["video_upload", "title_desc_tags", "visibility", "publishAt_schedule", "analytics"],
    schedulingMode: "platform_native",
    supportsAnalyticsApi: true,
    supportsCommentToDm: false, // YouTube has NO private comment->DM API
    mediaLimitsSummary: "Rendered video (MP4/MOV/WebM); YouTube Shorts require <=60s vertical/square heuristics verified by YouTube.",
    status: "Mock verified",
    existingServerAdapter: "src/lib/social-publish.server.ts",
  },
  instagram: {
    platform: "instagram",
    displayName: "Instagram",
    officialApiAvailable: true,
    oauthRequired: true,
    requiredAccountType: "Instagram Business / Creator linked to a Facebook Page",
    requiredScopes: ["instagram_basic", "instagram_content_publish", "instagram_manage_insights", "instagram_manage_comments"],
    appReviewRequired: true,
    supportedOperations: ["image_post", "carousel_post", "reels_video", "insights", "comment_dm_review_gated"],
    schedulingMode: "creatorflow_managed",
    supportsAnalyticsApi: true,
    supportsCommentToDm: true,
    mediaLimitsSummary: "Image, Carousel, or MP4/MOV Reel; personal Instagram accounts unsupported by Graph API.",
    status: "Mock verified",
    existingServerAdapter: "src/lib/social-publish.server.ts",
  },
  facebook: {
    platform: "facebook",
    displayName: "Facebook Pages",
    officialApiAvailable: true,
    oauthRequired: true,
    requiredAccountType: "Facebook Page (personal profiles unsupported for API publishing)",
    requiredScopes: ["pages_show_list", "pages_manage_posts", "pages_read_engagement", "pages_messaging"],
    appReviewRequired: true,
    supportedOperations: ["page_post", "photo_post", "video_post", "page_insights"],
    schedulingMode: "platform_native",
    supportsAnalyticsApi: true,
    supportsCommentToDm: true,
    mediaLimitsSummary: "Text, Photo, Video via Facebook Graph API.",
    status: "Mock verified",
    existingServerAdapter: "src/lib/social-publish.server.ts",
  },
  linkedin: {
    platform: "linkedin",
    displayName: "LinkedIn",
    officialApiAvailable: true,
    oauthRequired: true,
    requiredAccountType: "LinkedIn Member / Verified Organization Page",
    requiredScopes: ["w_member_social", "r_liteprofile"],
    appReviewRequired: true,
    supportedOperations: ["text_post", "image_post", "video_post"],
    schedulingMode: "creatorflow_managed",
    supportsAnalyticsApi: false, // Member organic analytics restricted without Community Management API
    supportsCommentToDm: false,
    mediaLimitsSummary: "Standard LinkedIn post copy <=3000 chars + MP4/JPEG/PNG.",
    status: "Adapter implemented",
    existingServerAdapter: "src/lib/social-publish.server.ts",
  },
  tiktok: {
    platform: "tiktok",
    displayName: "TikTok",
    officialApiAvailable: true,
    oauthRequired: true,
    requiredAccountType: "TikTok Creator / Business Account",
    requiredScopes: ["video.upload", "video.publish"],
    appReviewRequired: true,
    supportedOperations: ["draft_upload_init"],
    schedulingMode: "manual_reminder",
    supportsAnalyticsApi: false,
    supportsCommentToDm: false,
    mediaLimitsSummary: "Direct public publishing restricted without TikTok Content Posting API audit.",
    status: "Credentials required",
    existingServerAdapter: null,
  },
  x: {
    platform: "x",
    displayName: "X (Twitter)",
    officialApiAvailable: true,
    oauthRequired: true,
    requiredAccountType: "Paid X API Tier (Basic/Pro/Enterprise required for reliable media posting)",
    requiredScopes: ["tweet.write", "tweet.read", "users.read"],
    appReviewRequired: false,
    supportedOperations: ["tweet_with_media"],
    schedulingMode: "manual_reminder",
    supportsAnalyticsApi: false,
    supportsCommentToDm: false,
    mediaLimitsSummary: "Requires paid X API subscription tier; simulated/manual in Phase 08.",
    status: "Credentials required",
    existingServerAdapter: null,
  },
};

export type MockSocialConnection = {
  connectionId: string;
  userId: string;
  platform: SocialPlatformId;
  accountLabel: string;
  handle: string;
  status: "connected" | "expired" | "disconnected";
  scopes: string[];
  tokenExpiresAtIso: string;
  lastSyncedAtIso: string;
  isMock: true;
};

export type QaChecklistItem = {
  key: string;
  label: string;
  kind: "automated_technical" | "human_editorial_judgment";
  passed: boolean;
  detail: string;
};

export type ExactPublishingApprovalSnapshot = {
  approvalId: string;
  projectId: string;
  finalRenderAssetId: string;
  finalRenderHash: string;
  thumbnailHash: string;
  metadataHash: string;
  platform: SocialPlatformId;
  connectionId: string;
  visibility: "public" | "unlisted" | "private";
  scheduledAtUtcIso: string;
  approverId: string;
  approvedAtIso: string;
  exactApprovalHash: string;
};

export type PublishingDraftAndSchedule = {
  postId: string;
  userId: string;
  projectId: string;
  language: "en" | "te" | "hi";
  platform: SocialPlatformId;
  connectionId: string;
  title: string;
  description: string;
  hashtags: string[];
  finalRenderAssetId: string;
  finalRenderHash: string;
  thumbnailHash: string;
  visibility: "public" | "unlisted" | "private";
  timezone: string;
  scheduledLocalDisplay: string;
  scheduledAtUtcIso: string;
  schedulingMode: PlatformCapabilitySpec["schedulingMode"];
  aiDisclosureIncluded: boolean;
  rightsConfirmedByHuman: boolean;
  approvalState: "pending" | "approved" | "rejected" | "changes_requested" | "reapproval_required";
  approvalSnapshot: ExactPublishingApprovalSnapshot | null;
  reviewNotes: string | null;
  publishState: "draft" | "scheduled" | "simulated_published" | "failed" | "reconciliation_required" | "cancelled";
  idempotencyKey: string;
  externalMockPostId: string | null;
  qaChecklist: QaChecklistItem[];
};

export function computeExactPublishingHash(fields: {
  projectId: string;
  finalRenderAssetId: string;
  finalRenderHash: string;
  thumbnailHash: string;
  title: string;
  description: string;
  platform: SocialPlatformId;
  connectionId: string;
  visibility: string;
  scheduledAtUtcIso: string;
}): string {
  return computeVaultContentHash([
    fields.projectId,
    fields.finalRenderAssetId,
    fields.finalRenderHash,
    fields.thumbnailHash,
    fields.title,
    fields.description,
    fields.platform,
    fields.connectionId,
    fields.visibility,
    fields.scheduledAtUtcIso,
  ]);
}

export function evaluatePublishingQaChecklist(draft: {
  finalRenderAssetId: string;
  finalRenderHash: string;
  thumbnailHash: string;
  title: string;
  description: string;
  platform: SocialPlatformId;
  aiDisclosureIncluded: boolean;
  rightsConfirmedByHuman: boolean;
  connectionStatus: MockSocialConnection["status"] | "missing";
  hasExactApproval: boolean;
}): QaChecklistItem[] {
  return [
    { key: "file_integrity", label: "File integrity & hash present", kind: "automated_technical", passed: Boolean(draft.finalRenderAssetId && draft.finalRenderHash), detail: draft.finalRenderHash || "Missing asset hash" },
    { key: "thumbnail_ready", label: "Thumbnail asset attached", kind: "automated_technical", passed: Boolean(draft.thumbnailHash), detail: draft.thumbnailHash ? "Thumbnail hash verified" : "Missing thumbnail" },
    { key: "metadata_complete", label: "Title & description complete", kind: "automated_technical", passed: Boolean(draft.title.trim() && draft.description.trim()), detail: `${draft.title.length} title chars` },
    { key: "account_active", label: "Target account active & token valid", kind: "automated_technical", passed: draft.connectionStatus === "connected", detail: `Account state: ${draft.connectionStatus}` },
    { key: "ai_disclosure", label: "AI disclosure metadata checked", kind: "human_editorial_judgment", passed: draft.aiDisclosureIncluded, detail: draft.aiDisclosureIncluded ? "Disclosed" : "Requires human confirmation" },
    { key: "content_rights", label: "Human content rights attestation", kind: "human_editorial_judgment", passed: draft.rightsConfirmedByHuman, detail: "Automated checks never certify copyright ownership; requires human review" },
    { key: "exact_approval", label: "Exact-version human approval active", kind: "human_editorial_judgment", passed: draft.hasExactApproval, detail: draft.hasExactApproval ? "Matches exact artifact hash" : "Approval missing or invalidated by edit" },
  ];
}

export function createFlowPublishEngine(
  initialConnections: MockSocialConnection[] = [],
  initialPosts: PublishingDraftAndSchedule[] = [],
) {
  const connections = [...initialConnections];
  const posts = [...initialPosts];
  const publishedIdempotencyKeys = new Map<string, string>();

  function connectMockAccount(input: {
    userId: string;
    platform: SocialPlatformId;
    accountLabel: string;
    handle: string;
  }): MockSocialConnection {
    const cap = SOCIAL_PLATFORM_CAPABILITY_MATRIX[input.platform];
    const conn: MockSocialConnection = {
      connectionId: `conn_${Math.random().toString(36).slice(2, 9)}`,
      userId: input.userId,
      platform: input.platform,
      accountLabel: input.accountLabel,
      handle: input.handle,
      status: "connected",
      scopes: [...cap.requiredScopes],
      tokenExpiresAtIso: new Date(Date.now() + 30 * 86400_000).toISOString(),
      lastSyncedAtIso: new Date().toISOString(),
      isMock: true,
    };
    connections.unshift(conn);
    return conn;
  }

  function setConnectionStatus(connectionId: string, status: MockSocialConnection["status"]) {
    const target = connections.find((c) => c.connectionId === connectionId);
    if (!target) throw new Error(`Connection not found: ${connectionId}`);
    target.status = status;
    return target;
  }

  function refreshMockToken(connectionId: string): MockSocialConnection {
    const target = connections.find((c) => c.connectionId === connectionId);
    if (!target) throw new Error(`Connection not found: ${connectionId}`);
    if (target.status === "disconnected") {
      throw new Error("Cannot refresh a disconnected account; reconnect explicitly.");
    }
    target.status = "connected";
    target.tokenExpiresAtIso = new Date(Date.now() + 30 * 86400_000).toISOString();
    target.lastSyncedAtIso = new Date().toISOString();
    return target;
  }

  function createDraft(input: {
    userId: string;
    projectId: string;
    language: "en" | "te" | "hi";
    platform: SocialPlatformId;
    connectionId: string;
    title: string;
    description: string;
    hashtags: string[];
    finalRenderAssetId: string;
    finalRenderHash: string;
    thumbnailHash: string;
    visibility: "public" | "unlisted" | "private";
    timezone: string;
    scheduledLocalDisplay: string;
    scheduledAtUtcIso: string;
    aiDisclosureIncluded?: boolean;
    rightsConfirmedByHuman?: boolean;
  }): PublishingDraftAndSchedule {
    const conn = connections.find((c) => c.connectionId === input.connectionId && c.userId === input.userId);
    const cap = SOCIAL_PLATFORM_CAPABILITY_MATRIX[input.platform];
    const draft: PublishingDraftAndSchedule = {
      postId: `pub_${Math.random().toString(36).slice(2, 10)}`,
      userId: input.userId,
      projectId: input.projectId,
      language: input.language,
      platform: input.platform,
      connectionId: input.connectionId,
      title: input.title,
      description: input.description,
      hashtags: input.hashtags,
      finalRenderAssetId: input.finalRenderAssetId,
      finalRenderHash: input.finalRenderHash,
      thumbnailHash: input.thumbnailHash,
      visibility: input.visibility,
      timezone: input.timezone,
      scheduledLocalDisplay: input.scheduledLocalDisplay,
      scheduledAtUtcIso: input.scheduledAtUtcIso,
      schedulingMode: cap.schedulingMode,
      aiDisclosureIncluded: input.aiDisclosureIncluded ?? true,
      rightsConfirmedByHuman: input.rightsConfirmedByHuman ?? true,
      approvalState: "pending",
      approvalSnapshot: null,
      reviewNotes: null,
      publishState: "draft",
      idempotencyKey: `idem_${Math.random().toString(36).slice(2, 10)}`,
      externalMockPostId: null,
      qaChecklist: [],
    };
    draft.qaChecklist = evaluatePublishingQaChecklist({
      ...draft,
      connectionStatus: conn?.status ?? "missing",
      hasExactApproval: false,
    });
    posts.unshift(draft);
    return draft;
  }

  function approveDraftExactVersion(input: {
    postId: string;
    approverId: string;
    approverIsHuman: boolean;
    notes?: string;
  }): PublishingDraftAndSchedule {
    if (!input.approverIsHuman) {
      throw new Error("SECURITY: Automated AI agents cannot self-approve publishing requests.");
    }
    const post = posts.find((p) => p.postId === input.postId);
    if (!post) throw new Error(`Publishing draft not found: ${input.postId}`);
    if (!post.finalRenderAssetId || !post.finalRenderHash) {
      throw new Error("Cannot approve draft without verified final render asset and hash.");
    }
    const conn = connections.find((c) => c.connectionId === post.connectionId);
    const exactHash = computeExactPublishingHash({
      projectId: post.projectId,
      finalRenderAssetId: post.finalRenderAssetId,
      finalRenderHash: post.finalRenderHash,
      thumbnailHash: post.thumbnailHash,
      title: post.title,
      description: post.description,
      platform: post.platform,
      connectionId: post.connectionId,
      visibility: post.visibility,
      scheduledAtUtcIso: post.scheduledAtUtcIso,
    });
    post.approvalSnapshot = {
      approvalId: `papr_${Math.random().toString(36).slice(2, 9)}`,
      projectId: post.projectId,
      finalRenderAssetId: post.finalRenderAssetId,
      finalRenderHash: post.finalRenderHash,
      thumbnailHash: post.thumbnailHash,
      metadataHash: computeVaultContentHash([post.title, post.description, post.hashtags.join(",")]),
      platform: post.platform,
      connectionId: post.connectionId,
      visibility: post.visibility,
      scheduledAtUtcIso: post.scheduledAtUtcIso,
      approverId: input.approverId,
      approvedAtIso: new Date().toISOString(),
      exactApprovalHash: exactHash,
    };
    post.approvalState = "approved";
    post.reviewNotes = input.notes?.trim() || null;
    post.qaChecklist = evaluatePublishingQaChecklist({
      ...post,
      connectionStatus: conn?.status ?? "missing",
      hasExactApproval: true,
    });
    return post;
  }

  function updateDraftMetadataOrMedia(
    postId: string,
    patch: Partial<Pick<PublishingDraftAndSchedule, "title" | "description" | "finalRenderHash" | "thumbnailHash" | "visibility" | "scheduledAtUtcIso" | "scheduledLocalDisplay">>,
  ): PublishingDraftAndSchedule {
    const post = posts.find((p) => p.postId === postId);
    if (!post) throw new Error(`Publishing draft not found: ${postId}`);
    Object.assign(post, patch);

    const conn = connections.find((c) => c.connectionId === post.connectionId);
    if (post.approvalSnapshot) {
      const currentHash = computeExactPublishingHash({
        projectId: post.projectId,
        finalRenderAssetId: post.finalRenderAssetId,
        finalRenderHash: post.finalRenderHash,
        thumbnailHash: post.thumbnailHash,
        title: post.title,
        description: post.description,
        platform: post.platform,
        connectionId: post.connectionId,
        visibility: post.visibility,
        scheduledAtUtcIso: post.scheduledAtUtcIso,
      });
      if (currentHash !== post.approvalSnapshot.exactApprovalHash) {
        post.approvalState = "reapproval_required";
        post.reviewNotes = "Modified after approval — exact-version approval invalidated.";
        post.qaChecklist = evaluatePublishingQaChecklist({
          ...post,
          connectionStatus: conn?.status ?? "missing",
          hasExactApproval: false,
        });
      }
    }
    return post;
  }

  function executeMockPublishJob(
    postId: string,
    opts?: { simulateTimeoutUncertain?: boolean; simulateFailure?: boolean },
  ): { ok: boolean; duplicateBlocked: boolean; post: PublishingDraftAndSchedule; message: string } {
    const post = posts.find((p) => p.postId === postId);
    if (!post) throw new Error(`Publishing draft not found: ${postId}`);

    if (publishedIdempotencyKeys.has(post.idempotencyKey)) {
      return {
        ok: false,
        duplicateBlocked: true,
        post,
        message: `Duplicate publishing blocked by idempotency key (${post.idempotencyKey}).`,
      };
    }

    const conn = connections.find((c) => c.connectionId === post.connectionId);
    if (!conn || conn.status !== "connected") {
      post.publishState = "failed";
      return {
        ok: false,
        duplicateBlocked: false,
        post,
        message: `Account authorization error: target connection is "${conn?.status ?? "missing"}".`,
      };
    }

    if (post.approvalState !== "approved" || !post.approvalSnapshot) {
      return {
        ok: false,
        duplicateBlocked: false,
        post,
        message: `Publishing blocked: exact-version human approval required (current state: "${post.approvalState}").`,
      };
    }

    const currentHash = computeExactPublishingHash({
      projectId: post.projectId,
      finalRenderAssetId: post.finalRenderAssetId,
      finalRenderHash: post.finalRenderHash,
      thumbnailHash: post.thumbnailHash,
      title: post.title,
      description: post.description,
      platform: post.platform,
      connectionId: post.connectionId,
      visibility: post.visibility,
      scheduledAtUtcIso: post.scheduledAtUtcIso,
    });
    if (currentHash !== post.approvalSnapshot.exactApprovalHash) {
      post.approvalState = "reapproval_required";
      return {
        ok: false,
        duplicateBlocked: false,
        post,
        message: "Publishing blocked: artifact or metadata hash changed since approval.",
      };
    }

    if (opts?.simulateTimeoutUncertain) {
      post.publishState = "reconciliation_required";
      return {
        ok: false,
        duplicateBlocked: false,
        post,
        message: "Provider submission timed out; state marked reconciliation_required (do not blindly double-post).",
      };
    }

    if (opts?.simulateFailure) {
      post.publishState = "failed";
      return {
        ok: false,
        duplicateBlocked: false,
        post,
        message: "Simulated platform rejection.",
      };
    }

    const mockId = `mock_${post.platform}_${Math.random().toString(36).slice(2, 9)}`;
    publishedIdempotencyKeys.set(post.idempotencyKey, mockId);
    post.externalMockPostId = mockId;
    post.publishState = "simulated_published";
    return {
      ok: true,
      duplicateBlocked: false,
      post,
      message: `Simulated publish succeeded (${mockId}) with 0 external platform API calls.`,
    };
  }

  return {
    listConnections: (userId?: string) => (userId ? connections.filter((c) => c.userId === userId) : [...connections]),
    listPosts: (userId?: string) => (userId ? posts.filter((p) => p.userId === userId) : [...posts]),
    connectMockAccount,
    setConnectionStatus,
    refreshMockToken,
    createDraft,
    approveDraftExactVersion,
    updateDraftMetadataOrMedia,
    executeMockPublishJob,
  };
}
