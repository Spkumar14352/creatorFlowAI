/**
 * Phase 17 — Agency Client Management, Versioned Multi-Brand Kits,
 * 14-Category Team Task Board, Revision-Controlled Collaboration (Conflict Detection & Leases),
 * Internal/External Review Comments, Restricted Client Approval Portal (White-Label Ready),
 * and Multi-Stage Approval Workflow (§§14–21, §31).
 */

import type { createEnterpriseTenantStore, WhiteLabelConfig } from "./enterprise-multitenant";

export type AgencyClientRecord = {
  clientId: string;
  orgId: string;
  workspaceId: string;
  businessName: string;
  logoUrl: string | null;
  description: string;
  projectManagerId: string;
  assignedMemberIds: string[];
  authorizedContacts: Array<{ email: string; name: string }>;
  brandKitIds: string[];
  approvedBudgetCredits: number;
  approvalRequired: boolean;
  publishingDestinationIds: string[];
  isSyntheticFixture: boolean;
  createdAtIso: string;
};

export type VersionedBrandKit = {
  brandKitId: string;
  orgId: string;
  workspaceId: string;
  clientId: string | null;
  brandName: string;
  logoUrl: string | null;
  primaryColor: string;
  secondaryColor: string;
  typography: string;
  brandVoice: string;
  preferredStyle: string;
  introUrl: string | null;
  outroUrl: string | null;
  watermarkText: string;
  thumbnailTemplateIds: string[];
  carouselTemplateIds: string[];
  preferredNarration: string;
  defaultLanguages: Array<"en" | "te" | "hi">;
  version: number;
  snapshotHash: string;
  updatedAtIso: string;
};

export type ProjectTaskCategory =
  | "research"
  | "scriptwriting"
  | "storyboard"
  | "image_generation"
  | "video_generation"
  | "narration"
  | "translation"
  | "subtitles"
  | "timeline_editing"
  | "thumbnail_design"
  | "quality_assurance"
  | "client_review"
  | "rendering"
  | "publishing_preparation";

export type ProjectTaskStatus = "todo" | "in_progress" | "in_review" | "completed" | "reopened";

export type ProjectTaskRecord = {
  taskId: string;
  orgId: string;
  workspaceId: string;
  clientId: string | null;
  projectId: string;
  category: ProjectTaskCategory;
  assignedMemberId: string | null;
  assignedAgentCode: string | null;
  description: string;
  priority: "low" | "medium" | "high" | "urgent";
  deadlineIso: string | null;
  dependencies: string[];
  status: ProjectTaskStatus;
  relatedArtifactIds: string[];
  completionNotes: string;
  grantsFinancialAuthority: false;
  updatedAtIso: string;
};

export type CollaborativeResourceType =
  | "script_editor"
  | "storyboard_editor"
  | "timeline_editor"
  | "thumbnail_studio"
  | "carousel_studio"
  | "brand_kits"
  | "content_series";

export type ResourceRevision = {
  revisionId: string;
  orgId: string;
  workspaceId: string;
  resourceId: string;
  resourceType: CollaborativeResourceType;
  version: number;
  authorUserId: string;
  contentSnapshot: string;
  contentHash: string;
  summary: string;
  autosaved: boolean;
  createdAtIso: string;
};

export type CommentTargetKind =
  | "project"
  | "script_paragraph"
  | "storyboard_scene"
  | "video_timestamp"
  | "timeline_clip"
  | "thumbnail_version"
  | "carousel_slide"
  | "subtitle_segment"
  | "final_media_artifact";

export type ReviewCommentRecord = {
  commentId: string;
  orgId: string;
  projectId: string;
  clientId: string | null;
  targetKind: CommentTargetKind;
  targetLocation: string;
  artifactVersionHash: string;
  authorUserId: string;
  authorName: string;
  visibility: "internal_team" | "client_visible";
  body: string;
  mentions: string[];
  resolved: boolean;
  replies: Array<{ replyId: string; authorName: string; body: string; createdAtIso: string }>;
  createdAtIso: string;
};

export type ClientReviewPortalLink = {
  linkId: string;
  token: string;
  orgId: string;
  clientId: string;
  projectId: string;
  projectTitle: string;
  artifactId: string;
  artifactVersionHash: string;
  reviewedVideoUrl: string | null;
  thumbnailUrl: string | null;
  captionsPreview: string;
  instructions: string;
  whiteLabel: WhiteLabelConfig;
  expiresAtIso: string;
  revoked: boolean;
  reviewDecision: "pending" | "approved" | "changes_requested";
  decisionHistory: Array<{
    decision: "approved" | "changes_requested";
    reviewerName: string;
    artifactVersionHash: string;
    notes: string;
    decidedAtIso: string;
  }>;
};

export type ApprovalStageKind =
  | "script_review"
  | "qa_review"
  | "client_review"
  | "publishing_metadata_review"
  | "final_publish_authorization";

export type MultiStageApprovalRecord = {
  stageId: string;
  orgId: string;
  projectId: string;
  clientId: string | null;
  artifactId: string;
  artifactVersionHash: string;
  stageKind: ApprovalStageKind;
  orderIndex: number;
  status: "pending" | "approved" | "changes_requested" | "rejected" | "stale";
  approverUserId: string | null;
  destination: string | null;
  budgetAuthorizedCredits: number | null;
  notes: string;
  decidedAtIso: string | null;
};

function quickHash(text: string): string {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `h_${(h >>> 0).toString(16)}`;
}

// ---------------------------------------------------------------------------
// §14 Agency Client Store & §15 Multi-Brand Registry
// ---------------------------------------------------------------------------

export function createAgencyClientManager(tenantStore: ReturnType<typeof createEnterpriseTenantStore>) {
  const clients = new Map<string, AgencyClientRecord>();
  const brandKits = new Map<string, VersionedBrandKit>();
  const historicalProjectBrandBindings = new Map<string, VersionedBrandKit>();

  function createClient(input: {
    clientId?: string;
    orgId: string;
    actorUserId: string;
    businessName: string;
    description: string;
    projectManagerId: string;
    assignedMemberIds: string[];
    authorizedContacts: Array<{ email: string; name: string }>;
    approvedBudgetCredits: number;
    approvalRequired?: boolean;
    publishingDestinationIds?: string[];
    isSyntheticFixture?: boolean;
  }): { ok: boolean; client?: AgencyClientRecord; workspaceId?: string; reason?: string } {
    const perm = tenantStore.assertOrgPermission({
      orgId: input.orgId,
      userId: input.actorUserId,
      permission: "client_manage",
    });
    if (!perm.allowed) return { ok: false, reason: perm.reason };

    const clientId = input.clientId ?? `cli_${clients.size + 1}_${Date.now().toString(36)}`;
    const wsRes = tenantStore.createWorkspace({
      orgId: input.orgId,
      actorUserId: input.actorUserId,
      workspaceType: "agency",
      name: `${input.businessName} Workspace`,
      clientId,
    });
    if (!wsRes.ok || !wsRes.workspace) return { ok: false, reason: wsRes.reason };

    const record: AgencyClientRecord = {
      clientId,
      orgId: input.orgId,
      workspaceId: wsRes.workspace.workspaceId,
      businessName: input.businessName,
      logoUrl: null,
      description: input.description,
      projectManagerId: input.projectManagerId,
      assignedMemberIds: [...input.assignedMemberIds],
      authorizedContacts: [...input.authorizedContacts],
      brandKitIds: [],
      approvedBudgetCredits: Math.max(0, Math.floor(input.approvedBudgetCredits)),
      approvalRequired: input.approvalRequired ?? true,
      publishingDestinationIds: [...(input.publishingDestinationIds ?? [])],
      isSyntheticFixture: Boolean(input.isSyntheticFixture),
      createdAtIso: new Date().toISOString(),
    };
    clients.set(clientId, record);
    return { ok: true, client: { ...record }, workspaceId: wsRes.workspace.workspaceId };
  }

  function getClientForActor(input: { orgId: string; clientId: string; userId: string }): {
    allowed: boolean;
    client?: AgencyClientRecord;
    reason?: string;
  } {
    const client = clients.get(input.clientId);
    if (!client || client.orgId !== input.orgId) {
      return { allowed: false, reason: "cross_org_or_missing_client" };
    }
    const wsAccess = tenantStore.validateWorkspaceAccess({
      userId: input.userId,
      workspaceId: client.workspaceId,
    });
    if (!wsAccess.authorized) {
      return { allowed: false, reason: wsAccess.reason ?? "cross_client_access_denied" };
    }
    if (
      wsAccess.role !== "org_owner" &&
      wsAccess.role !== "org_admin" &&
      !client.assignedMemberIds.includes(input.userId) &&
      client.projectManagerId !== input.userId
    ) {
      return { allowed: false, reason: "not_assigned_to_client" };
    }
    return { allowed: true, client: { ...client } };
  }

  function saveBrandKit(input: {
    brandKitId?: string;
    orgId: string;
    workspaceId: string;
    clientId?: string | null;
    actorUserId: string;
    brandName: string;
    primaryColor: string;
    secondaryColor: string;
    typography?: string;
    brandVoice?: string;
    preferredStyle?: string;
    watermarkText?: string;
    preferredNarration?: string;
    defaultLanguages?: Array<"en" | "te" | "hi">;
  }): { ok: boolean; brandKit?: VersionedBrandKit; reason?: string } {
    const perm = tenantStore.assertOrgPermission({
      orgId: input.orgId,
      userId: input.actorUserId,
      permission: "project_edit",
      workspaceId: input.workspaceId,
    });
    if (!perm.allowed) return { ok: false, reason: perm.reason };

    const id = input.brandKitId ?? `bk_${brandKits.size + 1}`;
    const prev = brandKits.get(id);
    const nextVersion = prev ? prev.version + 1 : 1;
    const raw = JSON.stringify({
      brandName: input.brandName,
      primaryColor: input.primaryColor,
      secondaryColor: input.secondaryColor,
      typography: input.typography ?? "Inter",
      brandVoice: input.brandVoice ?? "Clear educational",
      watermarkText: input.watermarkText ?? input.brandName,
    });
    const bk: VersionedBrandKit = {
      brandKitId: id,
      orgId: input.orgId,
      workspaceId: input.workspaceId,
      clientId: input.clientId ?? null,
      brandName: input.brandName,
      logoUrl: null,
      primaryColor: input.primaryColor,
      secondaryColor: input.secondaryColor,
      typography: input.typography ?? "Inter",
      brandVoice: input.brandVoice ?? "Clear educational",
      preferredStyle: input.preferredStyle ?? "Clean modern studio",
      introUrl: null,
      outroUrl: null,
      watermarkText: input.watermarkText ?? input.brandName,
      thumbnailTemplateIds: [],
      carouselTemplateIds: [],
      preferredNarration: input.preferredNarration ?? "Aria",
      defaultLanguages: input.defaultLanguages ?? ["en", "te", "hi"],
      version: nextVersion,
      snapshotHash: quickHash(raw),
      updatedAtIso: new Date().toISOString(),
    };
    brandKits.set(id, bk);
    if (bk.clientId && clients.has(bk.clientId)) {
      const cli = clients.get(bk.clientId)!;
      if (!cli.brandKitIds.includes(id)) cli.brandKitIds.push(id);
    }
    return { ok: true, brandKit: { ...bk } };
  }

  function bindBrandSnapshotToProject(projectId: string, brandKitId: string) {
    const bk = brandKits.get(brandKitId);
    if (!bk) return null;
    // Immutable snapshot: updating brandKit later never overwrites this historical project binding
    const frozen: VersionedBrandKit = { ...bk, defaultLanguages: [...bk.defaultLanguages] };
    historicalProjectBrandBindings.set(projectId, frozen);
    return frozen;
  }

  return {
    createClient,
    getClientForActor,
    saveBrandKit,
    bindBrandSnapshotToProject,
    getProjectBoundBrandSnapshot: (projectId: string) => historicalProjectBrandBindings.get(projectId) ?? null,
    listClientsForOrg: (orgId: string) =>
      Array.from(clients.values())
        .filter((c) => c.orgId === orgId)
        .map((c) => ({ ...c })),
    listBrandKitsForOrg: (orgId: string) =>
      Array.from(brandKits.values())
        .filter((b) => b.orgId === orgId)
        .map((b) => ({ ...b })),
  };
}

// ---------------------------------------------------------------------------
// §17 Tasks, §18 Collaborative Revisions/Leases & §19 Comments
// ---------------------------------------------------------------------------

export function createTeamCollaborationEngine(tenantStore: ReturnType<typeof createEnterpriseTenantStore>) {
  const tasks = new Map<string, ProjectTaskRecord>();
  const revisions = new Map<string, ResourceRevision[]>();
  const leases = new Map<string, { holderUserId: string; expiresAtMs: number }>();
  const comments: ReviewCommentRecord[] = [];

  function assignTask(input: {
    orgId: string;
    workspaceId: string;
    clientId?: string | null;
    projectId: string;
    actorUserId: string;
    category: ProjectTaskCategory;
    assignedMemberId: string | null;
    assignedAgentCode?: string | null;
    description: string;
    priority?: ProjectTaskRecord["priority"];
    deadlineIso?: string | null;
    dependencies?: string[];
  }): { ok: boolean; task?: ProjectTaskRecord; reason?: string } {
    const perm = tenantStore.assertOrgPermission({
      orgId: input.orgId,
      userId: input.actorUserId,
      permission: "project_edit",
      workspaceId: input.workspaceId,
    });
    if (!perm.allowed) return { ok: false, reason: perm.reason };
    const task: ProjectTaskRecord = {
      taskId: `tsk_${tasks.size + 1}`,
      orgId: input.orgId,
      workspaceId: input.workspaceId,
      clientId: input.clientId ?? null,
      projectId: input.projectId,
      category: input.category,
      assignedMemberId: input.assignedMemberId,
      assignedAgentCode: input.assignedAgentCode ?? null,
      description: input.description,
      priority: input.priority ?? "medium",
      deadlineIso: input.deadlineIso ?? null,
      dependencies: [...(input.dependencies ?? [])],
      status: "todo",
      relatedArtifactIds: [],
      completionNotes: "",
      grantsFinancialAuthority: false,
      updatedAtIso: new Date().toISOString(),
    };
    tasks.set(task.taskId, task);
    return { ok: true, task: { ...task } };
  }

  function acquireEditLease(resourceId: string, userId: string, ttlMs = 300_000) {
    const cur = leases.get(resourceId);
    const now = Date.now();
    if (cur && cur.expiresAtMs > now && cur.holderUserId !== userId) {
      return { acquired: false as const, heldByUserId: cur.holderUserId };
    }
    leases.set(resourceId, { holderUserId: userId, expiresAtMs: now + ttlMs });
    return { acquired: true as const, holderUserId: userId };
  }

  function saveRevisionWithConflictCheck(input: {
    orgId: string;
    workspaceId: string;
    resourceId: string;
    resourceType: CollaborativeResourceType;
    actorUserId: string;
    expectedVersion: number;
    contentSnapshot: string;
    summary: string;
    autosaved?: boolean;
  }): {
    saved: boolean;
    conflict: boolean;
    currentVersion: number;
    revision?: ResourceRevision;
    realtimeCoEditingActive: false;
    reason?: string;
  } {
    const perm = tenantStore.assertOrgPermission({
      orgId: input.orgId,
      userId: input.actorUserId,
      permission: input.resourceType === "script_editor" ? "script_edit" : "project_edit",
      workspaceId: input.workspaceId,
    });
    if (!perm.allowed) {
      return { saved: false, conflict: false, currentVersion: 0, realtimeCoEditingActive: false, reason: perm.reason };
    }

    const activeLease = leases.get(input.resourceId);
    if (activeLease && activeLease.expiresAtMs > Date.now() && activeLease.holderUserId !== input.actorUserId) {
      return {
        saved: false,
        conflict: true,
        currentVersion: (revisions.get(input.resourceId) ?? []).length,
        realtimeCoEditingActive: false,
        reason: `edit_lease_held_by_${activeLease.holderUserId}`,
      };
    }

    const list = revisions.get(input.resourceId) ?? [];
    const latestVersion = list.length > 0 ? list[list.length - 1].version : 0;
    if (input.expectedVersion !== latestVersion) {
      return {
        saved: false,
        conflict: true,
        currentVersion: latestVersion,
        realtimeCoEditingActive: false,
        reason: `version_conflict_expected_${input.expectedVersion}_actual_${latestVersion}`,
      };
    }

    const rev: ResourceRevision = {
      revisionId: `rev_${input.resourceId}_${latestVersion + 1}`,
      orgId: input.orgId,
      workspaceId: input.workspaceId,
      resourceId: input.resourceId,
      resourceType: input.resourceType,
      version: latestVersion + 1,
      authorUserId: input.actorUserId,
      contentSnapshot: input.contentSnapshot,
      contentHash: quickHash(input.contentSnapshot),
      summary: input.summary,
      autosaved: Boolean(input.autosaved),
      createdAtIso: new Date().toISOString(),
    };
    list.push(rev);
    revisions.set(input.resourceId, list);
    return {
      saved: true,
      conflict: false,
      currentVersion: rev.version,
      revision: { ...rev },
      realtimeCoEditingActive: false,
    };
  }

  function addComment(input: {
    orgId: string;
    projectId: string;
    clientId?: string | null;
    targetKind: CommentTargetKind;
    targetLocation: string;
    artifactVersionHash: string;
    authorUserId: string;
    authorName: string;
    visibility: "internal_team" | "client_visible";
    body: string;
    mentions?: string[];
  }): ReviewCommentRecord {
    const rec: ReviewCommentRecord = {
      commentId: `cmt_${comments.length + 1}`,
      orgId: input.orgId,
      projectId: input.projectId,
      clientId: input.clientId ?? null,
      targetKind: input.targetKind,
      targetLocation: input.targetLocation,
      artifactVersionHash: input.artifactVersionHash,
      authorUserId: input.authorUserId,
      authorName: input.authorName,
      visibility: input.visibility,
      body: input.body,
      mentions: [...(input.mentions ?? [])],
      resolved: false,
      replies: [],
      createdAtIso: new Date().toISOString(),
    };
    comments.push(rec);
    return { ...rec };
  }

  return {
    assignTask,
    listTasksForProject: (projectId: string) =>
      Array.from(tasks.values())
        .filter((t) => t.projectId === projectId)
        .map((t) => ({ ...t })),
    updateTaskStatus: (taskId: string, status: ProjectTaskStatus, notes?: string) => {
      const t = tasks.get(taskId);
      if (!t) return null;
      t.status = status;
      if (notes !== undefined) t.completionNotes = notes;
      t.updatedAtIso = new Date().toISOString();
      return { ...t };
    },
    acquireEditLease,
    saveRevisionWithConflictCheck,
    listRevisions: (resourceId: string) => (revisions.get(resourceId) ?? []).map((r) => ({ ...r })),
    addComment,
    listCommentsForProject: (projectId: string, opts?: { externalClientOnly?: boolean }) =>
      comments
        .filter(
          (c) => c.projectId === projectId && (!opts?.externalClientOnly || c.visibility === "client_visible"),
        )
        .map((c) => ({ ...c, replies: [...c.replies] })),
    resolveComment: (commentId: string, resolved: boolean) => {
      const found = comments.find((c) => c.commentId === commentId);
      if (found) found.resolved = resolved;
      return found ? { ...found } : null;
    },
  };
}

// ---------------------------------------------------------------------------
// §20 Client Approval Portal & §21 Multi-Stage Approval Workflow
// ---------------------------------------------------------------------------

export function createClientPortalAndApprovals(
  tenantStore: ReturnType<typeof createEnterpriseTenantStore>,
  collab: ReturnType<typeof createTeamCollaborationEngine>,
) {
  const links = new Map<string, ClientReviewPortalLink>();
  const stages = new Map<string, MultiStageApprovalRecord[]>();

  function createClientReviewLink(input: {
    orgId: string;
    clientId: string;
    projectId: string;
    projectTitle: string;
    artifactId: string;
    artifactVersionHash: string;
    reviewedVideoUrl: string | null;
    thumbnailUrl: string | null;
    captionsPreview: string;
    actorUserId: string;
    expiresInHours?: number;
  }): { ok: boolean; link?: ClientReviewPortalLink; reason?: string } {
    const perm = tenantStore.assertOrgPermission({
      orgId: input.orgId,
      userId: input.actorUserId,
      permission: "media_approve",
    });
    if (!perm.allowed) return { ok: false, reason: perm.reason };
    const org = tenantStore.listOrganizations().find((o) => o.orgId === input.orgId);
    if (!org) return { ok: false, reason: "organization_not_found" };

    const token = `revlink_${links.size + 1}_${Math.random().toString(36).slice(2, 12)}`;
    const link: ClientReviewPortalLink = {
      linkId: `clnk_${links.size + 1}`,
      token,
      orgId: input.orgId,
      clientId: input.clientId,
      projectId: input.projectId,
      projectTitle: input.projectTitle,
      artifactId: input.artifactId,
      artifactVersionHash: input.artifactVersionHash,
      reviewedVideoUrl: input.reviewedVideoUrl,
      thumbnailUrl: input.thumbnailUrl,
      captionsPreview: input.captionsPreview,
      instructions: org.whiteLabel.reviewInstructions,
      whiteLabel: { ...org.whiteLabel, preservesPlatformDisclosures: true },
      expiresAtIso: new Date(Date.now() + (input.expiresInHours ?? 72) * 3600 * 1000).toISOString(),
      revoked: false,
      reviewDecision: "pending",
      decisionHistory: [],
    };
    links.set(token, link);
    return { ok: true, link: { ...link } };
  }

  function resolveClientPortalPayload(token: string, nowIso?: string) {
    const link = links.get(token);
    if (!link) return { ok: false as const, reason: "invalid_review_token" };
    if (link.revoked) return { ok: false as const, reason: "review_link_revoked" };
    const nowMs = nowIso ? new Date(nowIso).getTime() : Date.now();
    if (nowMs > new Date(link.expiresAtIso).getTime()) {
      return { ok: false as const, reason: "review_link_expired" };
    }

    const clientComments = collab.listCommentsForProject(link.projectId, { externalClientOnly: true });
    // Strict §20 Redaction: zero internal costs, credit balances, margins, internal comments, other clients, private DAM, or credentials
    return {
      ok: true as const,
      portal: {
        projectTitle: link.projectTitle,
        artifactId: link.artifactId,
        artifactVersionHash: link.artifactVersionHash,
        reviewedVideoUrl: link.reviewedVideoUrl,
        thumbnailUrl: link.thumbnailUrl,
        captionsPreview: link.captionsPreview,
        instructions: link.instructions,
        whiteLabel: link.whiteLabel,
        comments: clientComments,
        reviewDecision: link.reviewDecision,
        decisionHistory: [...link.decisionHistory],
        grantsPublishingAuthority: false as const,
        grantsGenerationSpendAuthority: false as const,
        exposesInternalFinancials: false as const,
      },
    };
  }

  function submitClientPortalDecision(input: {
    token: string;
    reviewerName: string;
    decision: "approved" | "changes_requested";
    notes: string;
    expectedArtifactVersionHash: string;
  }) {
    const link = links.get(input.token);
    if (!link || link.revoked) return { ok: false as const, reason: "link_unavailable" };
    if (link.artifactVersionHash !== input.expectedArtifactVersionHash) {
      return { ok: false as const, reason: "artifact_version_mismatch_stale" };
    }
    link.reviewDecision = input.decision;
    link.decisionHistory.push({
      decision: input.decision,
      reviewerName: input.reviewerName,
      artifactVersionHash: input.expectedArtifactVersionHash,
      notes: input.notes,
      decidedAtIso: new Date().toISOString(),
    });
    return {
      ok: true as const,
      decision: link.reviewDecision,
      artifactVersionHash: link.artifactVersionHash,
      grantsPublishingAuthority: false as const,
    };
  }

  function revokeReviewLink(token: string) {
    const link = links.get(token);
    if (link) link.revoked = true;
  }

  function configureApprovalStages(input: {
    orgId: string;
    projectId: string;
    clientId?: string | null;
    artifactId: string;
    artifactVersionHash: string;
    stageOrder: ApprovalStageKind[];
  }) {
    const rows: MultiStageApprovalRecord[] = input.stageOrder.map((kind, idx) => ({
      stageId: `stg_${input.projectId}_${idx + 1}`,
      orgId: input.orgId,
      projectId: input.projectId,
      clientId: input.clientId ?? null,
      artifactId: input.artifactId,
      artifactVersionHash: input.artifactVersionHash,
      stageKind: kind,
      orderIndex: idx,
      status: "pending",
      approverUserId: null,
      destination: null,
      budgetAuthorizedCredits: null,
      notes: "",
      decidedAtIso: null,
    }));
    stages.set(input.projectId, rows);
    return rows.map((r) => ({ ...r }));
  }

  function approveStage(input: {
    projectId: string;
    stageKind: ApprovalStageKind;
    approverUserId: string;
    artifactVersionHash: string;
    destination?: string | null;
    notes?: string;
  }): { ok: boolean; stage?: MultiStageApprovalRecord; reason?: string } {
    const rows = stages.get(input.projectId) ?? [];
    const target = rows.find((r) => r.stageKind === input.stageKind);
    if (!target) return { ok: false, reason: "stage_not_found" };
    const neededPerm =
      input.stageKind === "final_publish_authorization" || input.stageKind === "publishing_metadata_review"
        ? "publishing_approve"
        : input.stageKind === "client_review"
          ? "client_review"
          : "media_approve";
    const perm = tenantStore.assertOrgPermission({
      orgId: target.orgId,
      userId: input.approverUserId,
      permission: neededPerm,
    });
    if (!perm.allowed) return { ok: false, reason: perm.reason };
    if (target.artifactVersionHash !== input.artifactVersionHash) {
      return { ok: false, reason: "stale_artifact_version_hash" };
    }
    const priorPending = rows.some((r) => r.orderIndex < target.orderIndex && r.status !== "approved");
    if (priorPending) {
      return { ok: false, reason: "prior_approval_stage_incomplete" };
    }
    target.status = "approved";
    target.approverUserId = input.approverUserId;
    target.destination = input.destination ?? null;
    target.notes = input.notes ?? "";
    target.decidedAtIso = new Date().toISOString();
    return { ok: true, stage: { ...target } };
  }

  function invalidateProjectApprovalsOnEdit(projectId: string, newArtifactVersionHash: string) {
    const rows = stages.get(projectId) ?? [];
    for (const r of rows) {
      if (r.status === "approved") r.status = "stale";
      r.artifactVersionHash = newArtifactVersionHash;
    }
    for (const link of links.values()) {
      if (link.projectId === projectId) {
        link.artifactVersionHash = newArtifactVersionHash;
        if (link.reviewDecision === "approved") link.reviewDecision = "pending";
      }
    }
    return rows.map((r) => ({ ...r }));
  }

  function assertPublishAuthorizationValid(projectId: string, expectedArtifactVersionHash: string) {
    const rows = stages.get(projectId) ?? [];
    const finalStage = rows.find((r) => r.stageKind === "final_publish_authorization");
    if (!finalStage || finalStage.status !== "approved" || finalStage.artifactVersionHash !== expectedArtifactVersionHash) {
      return { valid: false as const, reason: "missing_or_stale_publish_authorization" };
    }
    return { valid: true as const, approvedByUserId: finalStage.approverUserId };
  }

  return {
    createClientReviewLink,
    resolveClientPortalPayload,
    submitClientPortalDecision,
    revokeReviewLink,
    configureApprovalStages,
    approveStage,
    invalidateProjectApprovalsOnEdit,
    assertPublishAuthorizationValid,
    getStages: (projectId: string) => (stages.get(projectId) ?? []).map((r) => ({ ...r })),
  };
}
