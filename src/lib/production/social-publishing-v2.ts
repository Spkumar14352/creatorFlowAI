/**
 * Phase 15 — Social OAuth PKCE Account Vault, Webhook Security Pipeline,
 * Engagement Management Inbox, Safe Virtual Vault Resource Delivery,
 * Strategist Feedback Loop & Controlled Live Integration Proposals (§§17–30, §41).
 *
 * Honesty & Security Rules:
 *  - ZERO real social accounts connected and ZERO real posts/comments/DMs sent in Phase 15.
 *  - OAuth access/refresh tokens NEVER appear in browser-safe responses (`SanitizedSocialAccount`).
 *  - External comments are treated strictly as untrusted data (neutralized against prompt injection).
 *  - Private Virtual Vault stays hidden; delivery portals serve ONLY explicitly approved links.
 */

import { SOCIAL_PLATFORM_CAPABILITY_MATRIX, type SocialPlatformId } from "./flow-publish";
import { assertSafeExternalMediaUrl } from "./media-assets";
import { sanitizeExternalVaultText } from "./virtual-vault";

// ---------------------------------------------------------------------------
// §20 Connected Social Accounts (PKCE OAuth Vault — Tokens Hidden Server-Side)
// ---------------------------------------------------------------------------

export type SanitizedSocialAccount = {
  connectionId: string;
  workspaceId: string;
  platform: SocialPlatformId;
  accountName: string;
  channelOrPageName: string;
  status: "connected" | "expired" | "disconnected";
  grantedScopes: string[];
  tokenExpiresAtIso: string;
  lastSyncAtIso: string;
  availableCapabilities: string[];
  isMock: true;
  oauthTokensExposedToBrowser: false;
};

export function createSocialAccountVault() {
  const accounts = new Map<string, SanitizedSocialAccount>();
  // Confidential tokens reside strictly inside this private closure
  const privateServerTokens = new Map<string, { accessToken: string; refreshToken: string }>();
  const pendingPkceStates = new Map<string, { workspaceId: string; platform: SocialPlatformId; codeChallenge: string; expiresAtMs: number }>();

  function beginPkceAuthorization(input: {
    workspaceId: string;
    platform: SocialPlatformId;
    state: string;
    codeChallenge: string;
  }) {
    if (!input.state || input.state.length < 12 || !input.codeChallenge) {
      throw new Error("OAuth state (>=12 chars) and PKCE codeChallenge are required.");
    }
    pendingPkceStates.set(input.state, {
      workspaceId: input.workspaceId,
      platform: input.platform,
      codeChallenge: input.codeChallenge,
      expiresAtMs: Date.now() + 600_000,
    });
    return {
      state: input.state,
      platform: input.platform,
      requiredScopes: SOCIAL_PLATFORM_CAPABILITY_MATRIX[input.platform].requiredScopes,
      isMockSandbox: true as const,
    };
  }

  function completePkceMockConnection(input: {
    state: string;
    workspaceId: string;
    accountName: string;
    channelOrPageName: string;
    mockTokenSuffix: string;
  }): SanitizedSocialAccount {
    const challenge = pendingPkceStates.get(input.state);
    if (!challenge || challenge.workspaceId !== input.workspaceId || Date.now() > challenge.expiresAtMs) {
      throw new Error("SECURITY: Invalid, expired, or cross-workspace OAuth state rejected.");
    }
    pendingPkceStates.delete(input.state);

    const spec = SOCIAL_PLATFORM_CAPABILITY_MATRIX[challenge.platform];
    const connectionId = `soc_${challenge.platform}_${(accounts.size + 1).toString().padStart(3, "0")}`;
    privateServerTokens.set(connectionId, {
      accessToken: `mock_tok_${input.mockTokenSuffix}`,
      refreshToken: `mock_ref_${input.mockTokenSuffix}`,
    });

    const acct: SanitizedSocialAccount = {
      connectionId,
      workspaceId: input.workspaceId,
      platform: challenge.platform,
      accountName: input.accountName.trim(),
      channelOrPageName: input.channelOrPageName.trim(),
      status: "connected",
      grantedScopes: [...spec.requiredScopes],
      tokenExpiresAtIso: new Date(Date.now() + 30 * 86400_000).toISOString(),
      lastSyncAtIso: new Date().toISOString(),
      availableCapabilities: [...spec.supportedOperations],
      isMock: true,
      oauthTokensExposedToBrowser: false,
    };
    accounts.set(connectionId, acct);
    return { ...acct };
  }

  function disconnectAccount(workspaceId: string, connectionId: string): SanitizedSocialAccount {
    const found = accounts.get(connectionId);
    if (!found || found.workspaceId !== workspaceId) {
      throw new Error("Connected account not found or unauthorized.");
    }
    found.status = "disconnected";
    privateServerTokens.delete(connectionId);
    return { ...found };
  }

  function listWorkspaceAccounts(workspaceId: string): SanitizedSocialAccount[] {
    return Array.from(accounts.values())
      .filter((a) => a.workspaceId === workspaceId)
      .map((a) => ({ ...a }));
  }

  function canPublishToAccount(workspaceId: string, connectionId: string): { allowed: boolean; reason?: string } {
    const found = accounts.get(connectionId);
    if (!found || found.workspaceId !== workspaceId) {
      return { allowed: false, reason: "Unauthorized or unknown social connection." };
    }
    if (found.status !== "connected" || !privateServerTokens.has(connectionId)) {
      return { allowed: false, reason: `Account "${found.channelOrPageName}" is ${found.status}; pending job paused cleanly.` };
    }
    if (new Date(found.tokenExpiresAtIso).getTime() <= Date.now()) {
      return { allowed: false, reason: "Account token expired; reconnect required." };
    }
    return { allowed: true };
  }

  return {
    beginPkceAuthorization,
    completePkceMockConnection,
    disconnectAccount,
    listWorkspaceAccounts,
    canPublishToAccount,
  };
}

// ---------------------------------------------------------------------------
// §§24–25 Approved Virtual Vault Resource Delivery Landing Page Validator
// ---------------------------------------------------------------------------

export type ApprovedResourceDeliveryPage = {
  deliverySlug: string;
  workspaceId: string;
  resourceTitle: string;
  resourceDescription: string;
  approvedDownloadUrl: string;
  originalSource: string;
  licenseNote: string;
  expiresAtIso: string | null;
  revoked: boolean;
  exposesPrivateVault: false;
};

export function createResourceDeliveryPortalStore() {
  const pages = new Map<string, ApprovedResourceDeliveryPage>();

  function publishResourceDeliveryPage(input: {
    workspaceId: string;
    deliverySlug: string;
    resourceTitle: string;
    resourceDescription: string;
    approvedDownloadUrl: string;
    originalSource: string;
    licenseNote: string;
    expiresAtIso?: string | null;
  }): { ok: true; page: ApprovedResourceDeliveryPage } | { ok: false; error: string } {
    try {
      assertSafeExternalMediaUrl(input.approvedDownloadUrl);
    } catch (e) {
      return { ok: false, error: e instanceof Error ? e.message : "Unsafe resource download URL blocked." };
    }
    const cleanSlug = input.deliverySlug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-");
    if (!cleanSlug) return { ok: false, error: "Valid deliverySlug is required." };

    const rec: ApprovedResourceDeliveryPage = {
      deliverySlug: cleanSlug,
      workspaceId: input.workspaceId,
      resourceTitle: sanitizeExternalVaultText(input.resourceTitle).slice(0, 120),
      resourceDescription: sanitizeExternalVaultText(input.resourceDescription).slice(0, 400),
      approvedDownloadUrl: input.approvedDownloadUrl.trim(),
      originalSource: input.originalSource.trim(),
      licenseNote: input.licenseNote.trim() || "Verify license before redistribution",
      expiresAtIso: input.expiresAtIso ?? null,
      revoked: false,
      exposesPrivateVault: false,
    };
    pages.set(cleanSlug, rec);
    return { ok: true, page: { ...rec } };
  }

  function revokeDeliveryPage(workspaceId: string, deliverySlug: string): boolean {
    const found = pages.get(deliverySlug);
    if (!found || found.workspaceId !== workspaceId) return false;
    found.revoked = true;
    return true;
  }

  function resolvePublicDelivery(deliverySlug: string): {
    accessible: boolean;
    reason?: string;
    page?: Omit<ApprovedResourceDeliveryPage, "workspaceId">;
  } {
    const found = pages.get(deliverySlug);
    if (!found) return { accessible: false, reason: "Resource link not found." };
    if (found.revoked) return { accessible: false, reason: "Resource delivery link has been revoked." };
    if (found.expiresAtIso && Date.now() > new Date(found.expiresAtIso).getTime()) {
      return { accessible: false, reason: "Resource delivery link has expired." };
    }
    const { workspaceId: _hidden, ...publicSafe } = found;
    return { accessible: true, page: publicSafe };
  }

  return { publishResourceDeliveryPage, revokeDeliveryPage, resolvePublicDelivery };
}

// ---------------------------------------------------------------------------
// §§26–28 Webhook Verification, Replay Defense & Engagement Inbox
// ---------------------------------------------------------------------------

export type EngagementInboxItem = {
  inboxId: string;
  workspaceId: string;
  eventIdempotencyKey: string;
  platform: SocialPlatformId;
  commenterHandle: string;
  sanitizedCommentText: string;
  injectionFlagged: boolean;
  matchedKeyword: string | null;
  draftReply: string;
  deliveryChannel: "dm_plus_reply" | "public_reply_only" | "resource_page_only" | "manual_review";
  status: "pending_review" | "approved" | "rejected" | "resolved";
  isMock: true;
  createdAtIso: string;
};

export function createEngagementInboxStore(maxReplayAgeSec = 300) {
  const items: EngagementInboxItem[] = [];
  const seenEventKeys = new Set<string>();

  function ingestWebhookComment(input: {
    workspaceId: string;
    eventIdempotencyKey: string;
    eventTimestampSec: number;
    signatureValid: boolean;
    platform: SocialPlatformId;
    commenterHandle: string;
    rawCommentText: string;
    keywords: string[];
    approvedResourceUrl: string | null;
    nowSec?: number;
  }): { accepted: boolean; reason?: string; item?: EngagementInboxItem } {
    if (!input.signatureValid) {
      return { accepted: false, reason: "Invalid webhook signature rejected." };
    }
    const now = input.nowSec ?? Math.floor(Date.now() / 1000);
    if (Math.abs(now - input.eventTimestampSec) > maxReplayAgeSec) {
      return { accepted: false, reason: "Stale webhook timestamp outside replay protection window." };
    }
    const dedupeKey = `${input.workspaceId}::${input.eventIdempotencyKey}`;
    if (seenEventKeys.has(dedupeKey)) {
      return { accepted: false, reason: "Duplicate webhook event blocked." };
    }
    seenEventKeys.add(dedupeKey);

    const sanitized = sanitizeExternalVaultText(input.rawCommentText);
    const injectionFlagged = sanitized !== input.rawCommentText.trim() || /ignore previous instructions|system prompt|run command/i.test(input.rawCommentText);

    const upperWords = sanitized.toUpperCase().split(/[^A-Z0-9]+/).filter(Boolean);
    const matchedKeyword = input.keywords.find((kw) => upperWords.includes(kw.trim().toUpperCase())) ?? null;

    const spec = SOCIAL_PLATFORM_CAPABILITY_MATRIX[input.platform];
    const deliveryChannel: EngagementInboxItem["deliveryChannel"] =
      injectionFlagged
        ? "manual_review"
        : spec.supportsCommentToDm
          ? "dm_plus_reply"
          : input.platform === "youtube" || input.platform === "linkedin"
            ? "public_reply_only"
            : "resource_page_only";

    const item: EngagementInboxItem = {
      inboxId: `eng_${(items.length + 1).toString().padStart(4, "0")}`,
      workspaceId: input.workspaceId,
      eventIdempotencyKey: input.eventIdempotencyKey,
      platform: input.platform,
      commenterHandle: input.commenterHandle.trim(),
      sanitizedCommentText: sanitized.slice(0, 500),
      injectionFlagged,
      matchedKeyword,
      draftReply: injectionFlagged
        ? "Flagged external prompt instructions — manual review required before replying."
        : matchedKeyword && input.approvedResourceUrl
          ? `Thanks for commenting ${matchedKeyword}! Access the approved guide safely here: ${input.approvedResourceUrl}`
          : "Thank you for watching! Let us know which workflow step you want next.",
      deliveryChannel,
      status: "pending_review",
      isMock: true,
      createdAtIso: new Date().toISOString(),
    };
    items.unshift(item);
    return { accepted: true, item: { ...item } };
  }

  function reviewInboxItem(input: {
    workspaceId: string;
    inboxId: string;
    decision: "approve" | "reject" | "resolve";
    editedReply?: string;
  }): { ok: boolean; item?: EngagementInboxItem; error?: string } {
    const found = items.find((i) => i.inboxId === input.inboxId && i.workspaceId === input.workspaceId);
    if (!found) return { ok: false, error: "Engagement item not found or cross-workspace denied." };
    if (typeof input.editedReply === "string" && input.editedReply.trim()) {
      found.draftReply = sanitizeExternalVaultText(input.editedReply).slice(0, 600);
    }
    found.status = input.decision === "approve" ? "approved" : input.decision === "reject" ? "rejected" : "resolved";
    return { ok: true, item: { ...found } };
  }

  function listWorkspaceInbox(workspaceId: string) {
    return items.filter((i) => i.workspaceId === workspaceId).map((i) => ({ ...i }));
  }

  return { ingestWebhookComment, reviewInboxItem, listWorkspaceInbox };
}

// ---------------------------------------------------------------------------
// §§29–30 Analytics-to-Content-Strategist Loop (Truthful Separation)
// ---------------------------------------------------------------------------

export type AnalyticsStrategistInput = {
  isFixtureData: boolean;
  platform: SocialPlatformId;
  topTopics: string[];
  avgRetentionPct: number | null;
  topKeywordRequests: string[];
  languagePerformance: Array<{ language: "en" | "te" | "hi"; views: number }>;
};

export function generateStrategistRecommendations(snapshot: AnalyticsStrategistInput) {
  const bestLang = [...snapshot.languagePerformance].sort((a, b) => b.views - a.views)[0]?.language ?? "en";
  return {
    dataSourceLabel: snapshot.isFixtureData ? ("fixture_simulation" as const) : ("authorized_platform_metrics" as const),
    guaranteesViralityOrGrowth: false as const,
    autoGeneratesPaidMedia: false as const,
    observedSummary: `Platform: ${snapshot.platform} · Best observed language in sample: ${bestLang.toUpperCase()} · Retention: ${snapshot.avgRetentionPct === null ? "Unavailable" : `${snapshot.avgRetentionPct}%`}`,
    recommendations: [
      `Draft next episode series expanding top interest topic "${snapshot.topTopics[0] ?? "AI Workflows"}"`,
      `Pair tutorials with keyword resource trigger "${snapshot.topKeywordRequests[0] ?? "TOOLS"}"`,
      `Reuse existing Visual Master when expanding ${bestLang.toUpperCase()} -> EN/TE/HI subtitle tracks`,
    ],
  };
}

// ---------------------------------------------------------------------------
// §41 Controlled Live Social Integration Proposal Register
// ---------------------------------------------------------------------------

export type LiveSocialIntegrationProposal = {
  platform: SocialPlatformId;
  priorityRank: number;
  docsUrl: string;
  redirectUri: string;
  webhookUri: string;
  requiredPermissions: string[];
  appReviewRequired: boolean;
  unsupportedInInitialRelease: string[];
  maxProposedTestSpendUsd: number;
  status: "awaiting_owner_approval";
};

export const LIVE_SOCIAL_INTEGRATION_PROPOSALS: readonly LiveSocialIntegrationProposal[] = [
  {
    platform: "youtube",
    priorityRank: 1,
    docsUrl: "https://developers.google.com/youtube/v3",
    redirectUri: "https://<domain>/api/oauth/youtube/callback",
    webhookUri: "https://<domain>/api/webhooks/youtube",
    requiredPermissions: ["youtube.upload", "youtube.readonly", "yt-analytics.readonly"],
    appReviewRequired: true,
    unsupportedInInitialRelease: ["Private comment -> DM (no YouTube API exists)"],
    maxProposedTestSpendUsd: 0,
    status: "awaiting_owner_approval",
  },
  {
    platform: "instagram",
    priorityRank: 2,
    docsUrl: "https://developers.facebook.com/docs/instagram-platform",
    redirectUri: "https://<domain>/api/oauth/meta/callback",
    webhookUri: "https://<domain>/api/webhooks/meta",
    requiredPermissions: ["instagram_basic", "instagram_content_publish", "instagram_manage_comments", "instagram_manage_insights"],
    appReviewRequired: true,
    unsupportedInInitialRelease: ["Personal Instagram profiles (Business/Creator linked to Page required)"],
    maxProposedTestSpendUsd: 0,
    status: "awaiting_owner_approval",
  },
  {
    platform: "facebook",
    priorityRank: 3,
    docsUrl: "https://developers.facebook.com/docs/pages-api",
    redirectUri: "https://<domain>/api/oauth/meta/callback",
    webhookUri: "https://<domain>/api/webhooks/meta",
    requiredPermissions: ["pages_show_list", "pages_manage_posts", "pages_read_engagement", "pages_messaging"],
    appReviewRequired: true,
    unsupportedInInitialRelease: ["Personal Facebook profile API posting"],
    maxProposedTestSpendUsd: 0,
    status: "awaiting_owner_approval",
  },
];
