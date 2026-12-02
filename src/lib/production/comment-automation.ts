/**
 * Phase 07 — Comment Keyword Resource Delivery Automation (§20, Scenario F).
 *
 * Security & Platform Compliance Rules:
 *  - ZERO real external comments or DMs are sent during local development or mock runs.
 *  - Enforces exact idempotency-key deduplication so duplicate webhook retries never double-send.
 *  - Enforces user opt-out list, hourly rate limit, per-commenter cooldown, and human approval gate.
 *  - Reflects real platform capability constraints (e.g. YouTube does not support public comment -> private DM
 *    automation; routes to public reply draft instead when live capability is enabled).
 */

export type CommentPlatform = "instagram" | "facebook" | "youtube" | "linkedin" | "x" | "tiktok";

export type PlatformCapability = {
  platform: CommentPlatform;
  supportsCommentTrigger: boolean;
  deliveryChannel: "dm_plus_reply" | "public_reply_only" | "mock_sandbox_only";
  liveIntegrationReady: boolean;
  notes: string;
};

export const COMMENT_PLATFORM_CAPABILITIES: Record<CommentPlatform, PlatformCapability> = {
  instagram: {
    platform: "instagram",
    supportsCommentTrigger: true,
    deliveryChannel: "dm_plus_reply",
    liveIntegrationReady: false,
    notes: "Instagram Graph API supports keyword DM + reply once Meta App Review permissions are connected.",
  },
  facebook: {
    platform: "facebook",
    supportsCommentTrigger: true,
    deliveryChannel: "dm_plus_reply",
    liveIntegrationReady: false,
    notes: "Facebook Pages Messaging supports private reply once Page token is connected.",
  },
  youtube: {
    platform: "youtube",
    supportsCommentTrigger: true,
    deliveryChannel: "public_reply_only",
    liveIntegrationReady: false,
    notes: "YouTube Data API does NOT support private DMs; keyword matches route to public threaded comment replies.",
  },
  linkedin: {
    platform: "linkedin",
    supportsCommentTrigger: true,
    deliveryChannel: "public_reply_only",
    liveIntegrationReady: false,
    notes: "LinkedIn API restricts automated unsolicited DMs; supports approved public comment replies only.",
  },
  x: {
    platform: "x",
    supportsCommentTrigger: false,
    deliveryChannel: "mock_sandbox_only",
    liveIntegrationReady: false,
    notes: "X automated DM tier requires paid Enterprise/Pro API access; simulated locally only.",
  },
  tiktok: {
    platform: "tiktok",
    supportsCommentTrigger: false,
    deliveryChannel: "mock_sandbox_only",
    liveIntegrationReady: false,
    notes: "TikTok direct automated comment->DM unsupported in standard scopes; simulated locally only.",
  },
};

export type CommentAutomationRule = {
  ruleId: string;
  userId: string;
  seriesId: string | null;
  platform: CommentPlatform;
  keyword: string;
  vaultCollectionId: string | null;
  vaultResourceUrl: string | null;
  replyTemplate: string;
  requiresApproval: boolean;
  isEnabled: boolean;
  rateLimitPerHour: number;
  cooldownMinutes: number;
};

export type MockCommentWebhookEvent = {
  eventIdempotencyKey: string;
  platform: CommentPlatform;
  commenterHandle: string;
  commentText: string;
  receivedAtIso: string;
};

export type CommentDeliveryOutcome = {
  logId: string;
  eventIdempotencyKey: string;
  ruleId: string;
  platform: CommentPlatform;
  commenterHandle: string;
  deliveryChannel: PlatformCapability["deliveryChannel"];
  status:
    | "simulated_sent"
    | "queued_approval"
    | "rate_limited"
    | "cooldown_active"
    | "opted_out"
    | "duplicate_ignored"
    | "no_keyword_match"
    | "rule_disabled";
  renderedMessage: string;
  reason: string;
  outboundApiCalled: false;
  createdAt: string;
};

export function createCommentAutomationEngine(initialRules: CommentAutomationRule[] = []) {
  const rules = [...initialRules];
  const logs: CommentDeliveryOutcome[] = [];
  const optOutHandles = new Set<string>();
  const lastDeliveryByUserRule = new Map<string, number>();

  function addRule(rule: CommentAutomationRule) {
    rules.unshift(rule);
    return rule;
  }

  function registerOptOut(handle: string) {
    optOutHandles.add(handle.trim().toLowerCase());
  }

  function processMockWebhookEvent(
    ruleId: string,
    event: MockCommentWebhookEvent,
  ): CommentDeliveryOutcome {
    const nowMs = new Date(event.receivedAtIso).getTime() || Date.now();
    const rule = rules.find((r) => r.ruleId === ruleId);
    if (!rule) {
      throw new Error(`Comment automation rule not found: ${ruleId}`);
    }

    const cap = COMMENT_PLATFORM_CAPABILITIES[event.platform];
    const normalizedHandle = event.commenterHandle.trim().toLowerCase();

    const makeOutcome = (
      status: CommentDeliveryOutcome["status"],
      reason: string,
      renderedMessage = "",
    ): CommentDeliveryOutcome => {
      const entry: CommentDeliveryOutcome = {
        logId: `cdl_${Math.random().toString(36).slice(2, 10)}`,
        eventIdempotencyKey: event.eventIdempotencyKey,
        ruleId: rule.ruleId,
        platform: event.platform,
        commenterHandle: event.commenterHandle,
        deliveryChannel: cap.deliveryChannel,
        status,
        renderedMessage,
        reason,
        outboundApiCalled: false,
        createdAt: new Date(nowMs).toISOString(),
      };
      if (status !== "duplicate_ignored") {
        logs.unshift(entry);
      }
      return entry;
    };

    if (logs.some((l) => l.eventIdempotencyKey === event.eventIdempotencyKey)) {
      return makeOutcome("duplicate_ignored", "Duplicate webhook event ignored by idempotency key.");
    }

    if (!rule.isEnabled) {
      return makeOutcome("rule_disabled", "Automation rule is paused/disabled.");
    }

    const regex = new RegExp(`\\b${rule.keyword.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}\\b`, "i");
    if (!regex.test(event.commentText)) {
      return makeOutcome("no_keyword_match", `Comment did not contain keyword "${rule.keyword}".`);
    }

    if (optOutHandles.has(normalizedHandle)) {
      return makeOutcome("opted_out", `Recipient "${event.commenterHandle}" is opted out.`);
    }

    const recentHourCount = logs.filter(
      (l) =>
        l.ruleId === rule.ruleId &&
        (l.status === "simulated_sent" || l.status === "queued_approval") &&
        nowMs - new Date(l.createdAt).getTime() < 3600_000,
    ).length;
    if (recentHourCount >= rule.rateLimitPerHour) {
      return makeOutcome("rate_limited", `Hourly rate limit (${rule.rateLimitPerHour}/hr) reached.`);
    }

    const cooldownKey = `${rule.ruleId}:${normalizedHandle}`;
    const lastSentMs = lastDeliveryByUserRule.get(cooldownKey);
    if (lastSentMs !== undefined && nowMs - lastSentMs < rule.cooldownMinutes * 60_000) {
      return makeOutcome("cooldown_active", `Per-user cooldown (${rule.cooldownMinutes} min) active.`);
    }

    const rendered = rule.replyTemplate
      .replace(/\{\{handle\}\}/g, event.commenterHandle)
      .replace(/\{\{resource_url\}\}/g, rule.vaultResourceUrl ?? "Vault Collection Ready");

    if (rule.requiresApproval) {
      return makeOutcome(
        "queued_approval",
        `Matched "${rule.keyword}" on ${event.platform}; queued for human approval (${cap.deliveryChannel}).`,
        rendered,
      );
    }

    lastDeliveryByUserRule.set(cooldownKey, nowMs);
    return makeOutcome(
      "simulated_sent",
      `Simulated ${cap.deliveryChannel} delivery for keyword "${rule.keyword}" (0 external API calls made).`,
      rendered,
    );
  }

  return {
    listRules: (userId?: string) => (userId ? rules.filter((r) => r.userId === userId) : [...rules]),
    listLogs: () => [...logs],
    addRule,
    registerOptOut,
    processMockWebhookEvent,
  };
}
