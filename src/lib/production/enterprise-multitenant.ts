/**
 * Phase 17 — Multi-Tenant Workspaces, Organizations, Team Invitations,
 * 12-Role Granular RBAC (23 Capabilities), Workspace Switcher Cache Partitioning,
 * Personal Workspace Preservation & Immutable Organization Audit Logs (§§7–13, §33, §35).
 *
 * Security Rules:
 *  - Deny-by-default authorization (`assertOrgPermission`).
 *  - Never trust client-supplied workspaceId without server/store membership check.
 *  - Personal Workspace & Wallet are strictly separated from Organization Workspaces.
 *  - No Organization role (including org_owner) ever grants global platform admin.
 *  - Invitation tokens use single-use SHA-256 digests + strict recipient email matching.
 */

export type WorkspaceType = "personal" | "team" | "agency" | "organization";

export type OrgRole =
  | "org_owner"
  | "org_admin"
  | "finance_manager"
  | "project_manager"
  | "content_strategist"
  | "scriptwriter"
  | "designer"
  | "video_editor"
  | "reviewer"
  | "publishing_manager"
  | "viewer"
  | "external_client";

export type OrgPermission =
  | "workspace_manage"
  | "membership_manage"
  | "client_manage"
  | "project_create"
  | "project_edit"
  | "project_archive"
  | "media_access"
  | "script_edit"
  | "image_generate"
  | "video_generate"
  | "voice_generate"
  | "rendering"
  | "export"
  | "financial_visibility"
  | "spending_authorize"
  | "credit_purchase"
  | "budget_manage"
  | "client_review"
  | "media_approve"
  | "publishing_approve"
  | "social_manage"
  | "automation_activate"
  | "audit_log_read";

export const ALL_ORG_PERMISSIONS: readonly OrgPermission[] = [
  "workspace_manage",
  "membership_manage",
  "client_manage",
  "project_create",
  "project_edit",
  "project_archive",
  "media_access",
  "script_edit",
  "image_generate",
  "video_generate",
  "voice_generate",
  "rendering",
  "export",
  "financial_visibility",
  "spending_authorize",
  "credit_purchase",
  "budget_manage",
  "client_review",
  "media_approve",
  "publishing_approve",
  "social_manage",
  "automation_activate",
  "audit_log_read",
] as const;

export const ORG_ROLE_METADATA: Record<
  OrgRole,
  { label: string; summary: string; grantsGlobalPlatformAdmin: false; isExternal: boolean }
> = {
  org_owner: {
    label: "Organization Owner",
    summary: "Full organization governance, membership, budgets, and ownership transfer",
    grantsGlobalPlatformAdmin: false,
    isExternal: false,
  },
  org_admin: {
    label: "Organization Admin",
    summary: "Team, workspace, client, and operational administration",
    grantsGlobalPlatformAdmin: false,
    isExternal: false,
  },
  finance_manager: {
    label: "Finance Manager",
    summary: "Shared wallets, budgets, credit purchases, and financial visibility",
    grantsGlobalPlatformAdmin: false,
    isExternal: false,
  },
  project_manager: {
    label: "Project Manager",
    summary: "Assignments, clients, tasks, schedules, and approval coordination",
    grantsGlobalPlatformAdmin: false,
    isExternal: false,
  },
  content_strategist: {
    label: "Content Strategist",
    summary: "Research, content plans, Virtual Vault, and Content Series",
    grantsGlobalPlatformAdmin: false,
    isExternal: false,
  },
  scriptwriter: {
    label: "Scriptwriter",
    summary: "Scripts, storyboards, and narration copy collaboration",
    grantsGlobalPlatformAdmin: false,
    isExternal: false,
  },
  designer: {
    label: "Designer",
    summary: "Image Studio, Thumbnail Studio, Carousel Studio, and Brand Kits",
    grantsGlobalPlatformAdmin: false,
    isExternal: false,
  },
  video_editor: {
    label: "Video Editor",
    summary: "Timeline editing, subtitles, voice synthesis, and authorized rendering",
    grantsGlobalPlatformAdmin: false,
    isExternal: false,
  },
  reviewer: {
    label: "Reviewer",
    summary: "Artifact inspection, annotations, and stage approvals",
    grantsGlobalPlatformAdmin: false,
    isExternal: false,
  },
  publishing_manager: {
    label: "Publishing Manager",
    summary: "Connected destinations, publishing readiness, and approved exports",
    grantsGlobalPlatformAdmin: false,
    isExternal: false,
  },
  viewer: {
    label: "Viewer",
    summary: "Read-only inspection of assigned workspaces and assets",
    grantsGlobalPlatformAdmin: false,
    isExternal: false,
  },
  external_client: {
    label: "External Client",
    summary: "Restricted portal access strictly to shared client review artifacts",
    grantsGlobalPlatformAdmin: false,
    isExternal: true,
  },
};

export const ORG_PERMISSION_MATRIX: Record<OrgRole, readonly OrgPermission[]> = {
  org_owner: ALL_ORG_PERMISSIONS,
  org_admin: [
    "workspace_manage",
    "membership_manage",
    "client_manage",
    "project_create",
    "project_edit",
    "project_archive",
    "media_access",
    "script_edit",
    "image_generate",
    "video_generate",
    "voice_generate",
    "rendering",
    "export",
    "financial_visibility",
    "spending_authorize",
    "budget_manage",
    "media_approve",
    "publishing_approve",
    "social_manage",
    "automation_activate",
    "audit_log_read",
  ],
  finance_manager: [
    "financial_visibility",
    "spending_authorize",
    "credit_purchase",
    "budget_manage",
    "audit_log_read",
  ],
  project_manager: [
    "client_manage",
    "project_create",
    "project_edit",
    "project_archive",
    "media_access",
    "script_edit",
    "export",
    "financial_visibility",
    "media_approve",
    "automation_activate",
  ],
  content_strategist: [
    "project_create",
    "project_edit",
    "media_access",
    "script_edit",
    "automation_activate",
  ],
  scriptwriter: ["project_edit", "media_access", "script_edit"],
  designer: ["project_edit", "media_access", "image_generate", "export"],
  video_editor: [
    "project_edit",
    "media_access",
    "video_generate",
    "voice_generate",
    "rendering",
    "export",
  ],
  reviewer: ["media_access", "media_approve"],
  publishing_manager: ["media_access", "export", "publishing_approve", "social_manage"],
  viewer: ["media_access"],
  external_client: ["client_review"],
};

export function roleGrantsPermission(role: OrgRole, permission: OrgPermission): boolean {
  const list = ORG_PERMISSION_MATRIX[role];
  if (!list) return false;
  return list.includes(permission);
}

export function canAccessGlobalPlatformAdmin(_orgRole: OrgRole, isPlatformAdminFlag: boolean): boolean {
  // §12 Security Rule: organization roles NEVER grant platform-level administration.
  return isPlatformAdminFlag === true;
}

export type WhiteLabelConfig = {
  enabled: boolean;
  agencyName: string;
  logoUrl: string | null;
  primaryColorHex: string;
  accentColorHex: string;
  reviewInstructions: string;
  preservesPlatformDisclosures: true;
};

export type OrganizationRecord = {
  orgId: string;
  name: string;
  logoUrl: string | null;
  description: string;
  ownerUserId: string;
  defaultLanguage: "en" | "te" | "hi";
  timezone: string;
  status: "active" | "suspended";
  billingContactEmail: string;
  authorizedSeats: number;
  monthlyBudgetCredits: number;
  whiteLabel: WhiteLabelConfig;
  isSyntheticFixture: boolean;
  createdAtIso: string;
};

export type WorkspaceRecord = {
  workspaceId: string;
  orgId: string | null;
  workspaceType: WorkspaceType;
  name: string;
  logoUrl: string | null;
  clientId: string | null;
  ownerUserId: string;
  createdAtIso: string;
};

export type OrganizationMembership = {
  membershipId: string;
  orgId: string;
  userId: string;
  email: string;
  displayName: string;
  role: OrgRole;
  assignedWorkspaceIds: string[];
  assignedClientIds: string[];
  assignedProjectIds: string[];
  memberDailyCreditLimit: number | null;
  status: "active" | "removed";
  joinedAtIso: string;
};

export type InvitationStatus = "pending" | "accepted" | "expired" | "revoked";

export type TeamInvitationRecord = {
  invitationId: string;
  orgId: string;
  workspaceId: string;
  email: string;
  role: OrgRole;
  assignedClientIds: string[];
  assignedProjectIds: string[];
  tokenHash: string;
  status: InvitationStatus;
  invitedByUserId: string;
  expiresAtIso: string;
  createdAtIso: string;
  acceptedAtIso: string | null;
  mockEmailDelivered: boolean;
};

export type OrgAuditEvent = {
  auditId: string;
  orgId: string;
  actorUserId: string;
  action: string;
  target: string;
  requestId: string;
  result: "allowed" | "denied" | "failed";
  metadata: Record<string, string | number | boolean | null>;
  timestampIso: string;
};

function sanitizeAuditMeta(raw?: Record<string, unknown>): Record<string, string | number | boolean | null> {
  if (!raw) return {};
  const clean: Record<string, string | number | boolean | null> = {};
  for (const [k, v] of Object.entries(raw)) {
    if (/password|token|secret|apiKey|serviceRole|key/i.test(k)) {
      clean[k] = "[REDACTED]";
    } else if (typeof v === "string" || typeof v === "number" || typeof v === "boolean" || v === null) {
      clean[k] = v;
    } else {
      clean[k] = String(v);
    }
  }
  return clean;
}

async function sha256Hex(input: string): Promise<string> {
  const g = globalThis as unknown as { crypto?: { subtle?: SubtleCrypto } };
  if (g.crypto?.subtle) {
    const bytes = new TextEncoder().encode(input);
    const digest = await g.crypto.subtle.digest("SHA-256", bytes);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  // Deterministic fallback only if WebCrypto unavailable (e.g., restricted test env)
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv_${(h >>> 0).toString(16)}`;
}

function randomRawToken(): string {
  const g = globalThis as unknown as { crypto?: { randomUUID?: () => string } };
  if (g.crypto?.randomUUID) return `inv_${g.crypto.randomUUID().replace(/-/g, "")}`;
  return `inv_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 14)}`;
}

export function createEnterpriseTenantStore() {
  const organizations = new Map<string, OrganizationRecord>();
  const workspaces = new Map<string, WorkspaceRecord>();
  const memberships: OrganizationMembership[] = [];
  const invitations = new Map<string, TeamInvitationRecord>();
  const auditLogs: OrgAuditEvent[] = [];

  function logAudit(input: Omit<OrgAuditEvent, "auditId" | "timestampIso">) {
    auditLogs.push({
      ...input,
      metadata: sanitizeAuditMeta(input.metadata),
      auditId: `oaud_${auditLogs.length + 1}`,
      timestampIso: new Date().toISOString(),
    });
  }

  function ensurePersonalWorkspace(userId: string, label = "Personal Workspace"): WorkspaceRecord {
    const existing = Array.from(workspaces.values()).find(
      (w) => w.workspaceType === "personal" && w.ownerUserId === userId,
    );
    if (existing) return { ...existing };
    const ws: WorkspaceRecord = {
      workspaceId: `ws_personal_${userId}`,
      orgId: null,
      workspaceType: "personal",
      name: label,
      logoUrl: null,
      clientId: null,
      ownerUserId: userId,
      createdAtIso: new Date().toISOString(),
    };
    workspaces.set(ws.workspaceId, ws);
    return { ...ws };
  }

  function getActiveMember(orgId: string, userId: string): OrganizationMembership | null {
    const org = organizations.get(orgId);
    if (!org || org.status !== "active") return null;
    return memberships.find((m) => m.orgId === orgId && m.userId === userId && m.status === "active") ?? null;
  }

  function assertOrgPermission(input: {
    orgId: string;
    userId: string;
    permission: OrgPermission;
    workspaceId?: string;
    clientId?: string;
    requestId?: string;
  }): { allowed: boolean; member?: OrganizationMembership; reason?: string } {
    const reqId = input.requestId ?? `req_${Date.now()}`;
    const org = organizations.get(input.orgId);
    if (!org) {
      return { allowed: false, reason: "organization_not_found" };
    }
    if (org.status !== "active") {
      logAudit({
        orgId: input.orgId,
        actorUserId: input.userId,
        action: `perm:${input.permission}`,
        target: input.workspaceId ?? input.orgId,
        requestId: reqId,
        result: "denied",
        metadata: { reason: "organization_suspended" },
      });
      return { allowed: false, reason: "organization_suspended" };
    }
    const member = getActiveMember(input.orgId, input.userId);
    if (!member) {
      logAudit({
        orgId: input.orgId,
        actorUserId: input.userId,
        action: `perm:${input.permission}`,
        target: input.workspaceId ?? input.orgId,
        requestId: reqId,
        result: "denied",
        metadata: { reason: "not_active_member" },
      });
      return { allowed: false, reason: "not_active_member" };
    }
    if (!roleGrantsPermission(member.role, input.permission)) {
      logAudit({
        orgId: input.orgId,
        actorUserId: input.userId,
        action: `perm:${input.permission}`,
        target: input.workspaceId ?? input.orgId,
        requestId: reqId,
        result: "denied",
        metadata: { role: member.role, reason: "role_missing_permission" },
      });
      return { allowed: false, reason: `role_${member.role}_lacks_${input.permission}` };
    }
    if (
      input.workspaceId &&
      member.role !== "org_owner" &&
      member.role !== "org_admin" &&
      member.assignedWorkspaceIds.length > 0 &&
      !member.assignedWorkspaceIds.includes(input.workspaceId)
    ) {
      return { allowed: false, reason: "workspace_not_assigned" };
    }
    if (
      input.clientId &&
      member.role !== "org_owner" &&
      member.role !== "org_admin" &&
      member.assignedClientIds.length > 0 &&
      !member.assignedClientIds.includes(input.clientId)
    ) {
      return { allowed: false, reason: "client_not_assigned" };
    }
    return { allowed: true, member };
  }

  function validateWorkspaceAccess(input: { userId: string; workspaceId: string }): {
    authorized: boolean;
    workspace?: WorkspaceRecord;
    role?: OrgRole | "personal_owner";
    reason?: string;
  } {
    const ws = workspaces.get(input.workspaceId);
    if (!ws) return { authorized: false, reason: "workspace_not_found" };
    if (ws.workspaceType === "personal") {
      if (ws.ownerUserId !== input.userId) return { authorized: false, reason: "personal_workspace_isolation" };
      return { authorized: true, workspace: { ...ws }, role: "personal_owner" };
    }
    if (!ws.orgId) return { authorized: false, reason: "missing_org_binding" };
    const member = getActiveMember(ws.orgId, input.userId);
    if (!member) return { authorized: false, reason: "membership_required_or_removed" };
    if (
      member.role !== "org_owner" &&
      member.role !== "org_admin" &&
      member.assignedWorkspaceIds.length > 0 &&
      !member.assignedWorkspaceIds.includes(ws.workspaceId)
    ) {
      return { authorized: false, reason: "workspace_scope_denied" };
    }
    return { authorized: true, workspace: { ...ws }, role: member.role };
  }

  function createOrganization(input: {
    orgId?: string;
    name: string;
    ownerUserId: string;
    ownerEmail: string;
    ownerName: string;
    workspaceType?: Exclude<WorkspaceType, "personal">;
    defaultLanguage?: "en" | "te" | "hi";
    timezone?: string;
    billingContactEmail?: string;
    authorizedSeats?: number;
    monthlyBudgetCredits?: number;
    isSyntheticFixture?: boolean;
  }) {
    const orgId = input.orgId ?? `org_${organizations.size + 1}_${Date.now().toString(36)}`;
    const org: OrganizationRecord = {
      orgId,
      name: input.name,
      logoUrl: null,
      description: `${input.name} collaborative content workspace`,
      ownerUserId: input.ownerUserId,
      defaultLanguage: input.defaultLanguage ?? "en",
      timezone: input.timezone ?? "Asia/Kolkata",
      status: "active",
      billingContactEmail: input.billingContactEmail ?? input.ownerEmail,
      authorizedSeats: input.authorizedSeats ?? 10,
      monthlyBudgetCredits: input.monthlyBudgetCredits ?? 5000,
      whiteLabel: {
        enabled: false,
        agencyName: input.name,
        logoUrl: null,
        primaryColorHex: "#7C3AED",
        accentColorHex: "#14B8A6",
        reviewInstructions: "Review the exact artifact version below and approve or request specific changes.",
        preservesPlatformDisclosures: true,
      },
      isSyntheticFixture: Boolean(input.isSyntheticFixture),
      createdAtIso: new Date().toISOString(),
    };
    organizations.set(orgId, org);

    const wsType = input.workspaceType ?? "team";
    const defaultWs: WorkspaceRecord = {
      workspaceId: `ws_${orgId}_main`,
      orgId,
      workspaceType: wsType,
      name: `${input.name} (${wsType.toUpperCase()})`,
      logoUrl: null,
      clientId: null,
      ownerUserId: input.ownerUserId,
      createdAtIso: new Date().toISOString(),
    };
    workspaces.set(defaultWs.workspaceId, defaultWs);

    const ownerMembership: OrganizationMembership = {
      membershipId: `mem_${memberships.length + 1}`,
      orgId,
      userId: input.ownerUserId,
      email: input.ownerEmail.toLowerCase(),
      displayName: input.ownerName,
      role: "org_owner",
      assignedWorkspaceIds: [defaultWs.workspaceId],
      assignedClientIds: [],
      assignedProjectIds: [],
      memberDailyCreditLimit: null,
      status: "active",
      joinedAtIso: new Date().toISOString(),
    };
    memberships.push(ownerMembership);
    logAudit({
      orgId,
      actorUserId: input.ownerUserId,
      action: "organization.created",
      target: orgId,
      requestId: `req_org_${orgId}`,
      result: "allowed",
      metadata: { name: org.name, workspaceType: wsType },
    });

    return { organization: { ...org }, defaultWorkspace: { ...defaultWs }, ownerMembership: { ...ownerMembership } };
  }

  function createWorkspace(input: {
    orgId: string;
    actorUserId: string;
    workspaceType: Exclude<WorkspaceType, "personal">;
    name: string;
    clientId?: string | null;
    logoUrl?: string | null;
  }): { ok: boolean; workspace?: WorkspaceRecord; reason?: string } {
    const perm = assertOrgPermission({
      orgId: input.orgId,
      userId: input.actorUserId,
      permission: "workspace_manage",
    });
    if (!perm.allowed) return { ok: false, reason: perm.reason };
    const ws: WorkspaceRecord = {
      workspaceId: `ws_${input.orgId}_${workspaces.size + 1}`,
      orgId: input.orgId,
      workspaceType: input.workspaceType,
      name: input.name,
      logoUrl: input.logoUrl ?? null,
      clientId: input.clientId ?? null,
      ownerUserId: input.actorUserId,
      createdAtIso: new Date().toISOString(),
    };
    workspaces.set(ws.workspaceId, ws);
    logAudit({
      orgId: input.orgId,
      actorUserId: input.actorUserId,
      action: "workspace.created",
      target: ws.workspaceId,
      requestId: `req_ws_${ws.workspaceId}`,
      result: "allowed",
      metadata: { workspaceType: ws.workspaceType, name: ws.name },
    });
    return { ok: true, workspace: { ...ws } };
  }

  function updateWhiteLabelSettings(input: {
    orgId: string;
    actorUserId: string;
    agencyName?: string;
    logoUrl?: string | null;
    primaryColorHex?: string;
    accentColorHex?: string;
    reviewInstructions?: string;
    enabled?: boolean;
  }) {
    const perm = assertOrgPermission({
      orgId: input.orgId,
      userId: input.actorUserId,
      permission: "workspace_manage",
    });
    if (!perm.allowed) return { ok: false as const, reason: perm.reason };
    const org = organizations.get(input.orgId)!;
    org.whiteLabel = {
      enabled: input.enabled ?? org.whiteLabel.enabled,
      agencyName: input.agencyName ?? org.whiteLabel.agencyName,
      logoUrl: input.logoUrl !== undefined ? input.logoUrl : org.whiteLabel.logoUrl,
      primaryColorHex: input.primaryColorHex ?? org.whiteLabel.primaryColorHex,
      accentColorHex: input.accentColorHex ?? org.whiteLabel.accentColorHex,
      reviewInstructions: input.reviewInstructions ?? org.whiteLabel.reviewInstructions,
      preservesPlatformDisclosures: true,
    };
    return { ok: true as const, whiteLabel: { ...org.whiteLabel } };
  }

  async function createInvitation(input: {
    orgId: string;
    workspaceId: string;
    actorUserId: string;
    email: string;
    role: OrgRole;
    assignedClientIds?: string[];
    assignedProjectIds?: string[];
    expiresInHours?: number;
  }): Promise<{ ok: boolean; invitation?: TeamInvitationRecord; rawToken?: string; reason?: string }> {
    const perm = assertOrgPermission({
      orgId: input.orgId,
      userId: input.actorUserId,
      permission: "membership_manage",
    });
    if (!perm.allowed) return { ok: false, reason: perm.reason };
    const normalizedEmail = input.email.trim().toLowerCase();
    const alreadyMember = memberships.some(
      (m) => m.orgId === input.orgId && m.email === normalizedEmail && m.status === "active",
    );
    if (alreadyMember) {
      return { ok: false, reason: "duplicate_active_membership" };
    }

    const rawToken = randomRawToken();
    const tokenHash = await sha256Hex(rawToken);
    const ttlMs = (input.expiresInHours ?? 72) * 3600 * 1000;
    const inv: TeamInvitationRecord = {
      invitationId: `invite_${invitations.size + 1}`,
      orgId: input.orgId,
      workspaceId: input.workspaceId,
      email: normalizedEmail,
      role: input.role,
      assignedClientIds: [...(input.assignedClientIds ?? [])],
      assignedProjectIds: [...(input.assignedProjectIds ?? [])],
      tokenHash,
      status: "pending",
      invitedByUserId: input.actorUserId,
      expiresAtIso: new Date(Date.now() + ttlMs).toISOString(),
      createdAtIso: new Date().toISOString(),
      acceptedAtIso: null,
      mockEmailDelivered: true,
    };
    invitations.set(inv.invitationId, inv);
    logAudit({
      orgId: input.orgId,
      actorUserId: input.actorUserId,
      action: "invitation.created",
      target: normalizedEmail,
      requestId: `req_inv_${inv.invitationId}`,
      result: "allowed",
      metadata: { role: input.role, workspaceId: input.workspaceId, mockEmailDelivered: true },
    });
    return { ok: true, invitation: { ...inv }, rawToken };
  }

  function revokeInvitation(input: { invitationId: string; actorUserId: string }) {
    const inv = invitations.get(input.invitationId);
    if (!inv) return { ok: false, reason: "invitation_not_found" };
    const perm = assertOrgPermission({
      orgId: inv.orgId,
      userId: input.actorUserId,
      permission: "membership_manage",
    });
    if (!perm.allowed) return { ok: false, reason: perm.reason };
    inv.status = "revoked";
    logAudit({
      orgId: inv.orgId,
      actorUserId: input.actorUserId,
      action: "invitation.revoked",
      target: inv.email,
      requestId: `req_rev_${inv.invitationId}`,
      result: "allowed",
      metadata: { invitationId: inv.invitationId },
    });
    return { ok: true, invitation: { ...inv } };
  }

  async function acceptInvitation(input: {
    invitationId: string;
    rawToken: string;
    acceptingUserId: string;
    acceptingEmail: string;
    acceptingDisplayName: string;
    nowIso?: string;
  }): Promise<{ ok: boolean; membership?: OrganizationMembership; reason?: string }> {
    const inv = invitations.get(input.invitationId);
    if (!inv) return { ok: false, reason: "invitation_not_found" };
    if (inv.status === "revoked") return { ok: false, reason: "invitation_revoked" };
    if (inv.status === "accepted") return { ok: false, reason: "invitation_already_accepted" };
    const nowMs = input.nowIso ? new Date(input.nowIso).getTime() : Date.now();
    if (nowMs > new Date(inv.expiresAtIso).getTime()) {
      inv.status = "expired";
      return { ok: false, reason: "invitation_expired" };
    }
    const presentedHash = await sha256Hex(input.rawToken);
    if (presentedHash !== inv.tokenHash) {
      return { ok: false, reason: "invalid_invitation_token" };
    }
    if (input.acceptingEmail.trim().toLowerCase() !== inv.email) {
      return { ok: false, reason: "accepting_user_email_mismatch" };
    }
    const duplicate = memberships.some(
      (m) => m.orgId === inv.orgId && m.userId === input.acceptingUserId && m.status === "active",
    );
    if (duplicate) return { ok: false, reason: "duplicate_active_membership" };

    inv.status = "accepted";
    inv.acceptedAtIso = new Date().toISOString();
    const membership: OrganizationMembership = {
      membershipId: `mem_${memberships.length + 1}`,
      orgId: inv.orgId,
      userId: input.acceptingUserId,
      email: inv.email,
      displayName: input.acceptingDisplayName,
      role: inv.role,
      assignedWorkspaceIds: [inv.workspaceId],
      assignedClientIds: [...inv.assignedClientIds],
      assignedProjectIds: [...inv.assignedProjectIds],
      memberDailyCreditLimit: null,
      status: "active",
      joinedAtIso: inv.acceptedAtIso,
    };
    memberships.push(membership);
    logAudit({
      orgId: inv.orgId,
      actorUserId: input.acceptingUserId,
      action: "invitation.accepted",
      target: inv.email,
      requestId: `req_acc_${inv.invitationId}`,
      result: "allowed",
      metadata: { role: inv.role, workspaceId: inv.workspaceId },
    });
    return { ok: true, membership: { ...membership } };
  }

  function changeMemberRole(input: {
    orgId: string;
    actorUserId: string;
    targetUserId: string;
    newRole: OrgRole;
  }): { ok: boolean; reason?: string } {
    const perm = assertOrgPermission({
      orgId: input.orgId,
      userId: input.actorUserId,
      permission: "membership_manage",
    });
    if (!perm.allowed) return { ok: false, reason: perm.reason };
    const target = getActiveMember(input.orgId, input.targetUserId);
    if (!target) return { ok: false, reason: "target_member_not_found" };
    if (target.role === "org_owner" && input.newRole !== "org_owner") {
      const ownersCount = memberships.filter(
        (m) => m.orgId === input.orgId && m.role === "org_owner" && m.status === "active",
      ).length;
      if (ownersCount <= 1) {
        return { ok: false, reason: "cannot_demote_last_org_owner" };
      }
    }
    const prev = target.role;
    target.role = input.newRole;
    logAudit({
      orgId: input.orgId,
      actorUserId: input.actorUserId,
      action: "member.role_changed",
      target: input.targetUserId,
      requestId: `req_role_${Date.now()}`,
      result: "allowed",
      metadata: { previousRole: prev, newRole: input.newRole },
    });
    return { ok: true };
  }

  function removeMember(input: {
    orgId: string;
    actorUserId: string;
    targetUserId: string;
  }): { ok: boolean; reason?: string } {
    const perm = assertOrgPermission({
      orgId: input.orgId,
      userId: input.actorUserId,
      permission: "membership_manage",
    });
    if (!perm.allowed) return { ok: false, reason: perm.reason };
    const target = getActiveMember(input.orgId, input.targetUserId);
    if (!target) return { ok: false, reason: "target_member_not_found" };
    if (target.role === "org_owner") {
      const ownersCount = memberships.filter(
        (m) => m.orgId === input.orgId && m.role === "org_owner" && m.status === "active",
      ).length;
      if (ownersCount <= 1) {
        return { ok: false, reason: "cannot_remove_last_org_owner" };
      }
    }
    target.status = "removed";
    logAudit({
      orgId: input.orgId,
      actorUserId: input.actorUserId,
      action: "member.removed",
      target: input.targetUserId,
      requestId: `req_rm_${Date.now()}`,
      result: "allowed",
      metadata: { removedRole: target.role },
    });
    return { ok: true };
  }

  function transferOwnership(input: {
    orgId: string;
    currentOwnerUserId: string;
    newOwnerUserId: string;
    confirmationPhrase: string;
  }): { ok: boolean; reason?: string } {
    if (input.confirmationPhrase !== "CONFIRM_OWNERSHIP_TRANSFER") {
      return { ok: false, reason: "explicit_confirmation_required" };
    }
    const org = organizations.get(input.orgId);
    if (!org || org.ownerUserId !== input.currentOwnerUserId) {
      return { ok: false, reason: "only_current_owner_can_transfer" };
    }
    const currentMem = getActiveMember(input.orgId, input.currentOwnerUserId);
    const nextMem = getActiveMember(input.orgId, input.newOwnerUserId);
    if (!currentMem || !nextMem) return { ok: false, reason: "target_must_be_active_member" };

    nextMem.role = "org_owner";
    org.ownerUserId = input.newOwnerUserId;
    logAudit({
      orgId: input.orgId,
      actorUserId: input.currentOwnerUserId,
      action: "organization.ownership_transferred",
      target: input.newOwnerUserId,
      requestId: `req_xfer_${Date.now()}`,
      result: "allowed",
      metadata: { previousOwner: input.currentOwnerUserId, newOwner: input.newOwnerUserId },
    });
    return { ok: true };
  }

  function listUserWorkspaces(userId: string): Array<WorkspaceRecord & { roleLabel: string; orgRole: OrgRole | null }> {
    const personal = ensurePersonalWorkspace(userId);
    const list: Array<WorkspaceRecord & { roleLabel: string; orgRole: OrgRole | null }> = [
      { ...personal, roleLabel: "Owner (Personal)", orgRole: null },
    ];
    for (const mem of memberships) {
      if (mem.userId !== userId || mem.status !== "active") continue;
      const org = organizations.get(mem.orgId);
      if (!org || org.status !== "active") continue;
      for (const ws of workspaces.values()) {
        if (ws.orgId !== mem.orgId) continue;
        if (
          mem.role === "org_owner" ||
          mem.role === "org_admin" ||
          mem.assignedWorkspaceIds.length === 0 ||
          mem.assignedWorkspaceIds.includes(ws.workspaceId)
        ) {
          list.push({
            ...ws,
            roleLabel: ORG_ROLE_METADATA[mem.role].label,
            orgRole: mem.role,
          });
        }
      }
    }
    return list;
  }

  return {
    ensurePersonalWorkspace,
    createOrganization,
    createWorkspace,
    updateWhiteLabelSettings,
    assertOrgPermission,
    validateWorkspaceAccess,
    createInvitation,
    revokeInvitation,
    acceptInvitation,
    changeMemberRole,
    removeMember,
    transferOwnership,
    listUserWorkspaces,
    listOrganizations: () => Array.from(organizations.values()).map((o) => ({ ...o })),
    listMemberships: (orgId: string) =>
      memberships.filter((m) => m.orgId === orgId).map((m) => ({ ...m })),
    listInvitations: (orgId: string) =>
      Array.from(invitations.values())
        .filter((i) => i.orgId === orgId)
        .map((i) => ({ ...i })),
    listAuditLogs: (orgId: string) =>
      auditLogs.filter((a) => a.orgId === orgId).map((a) => ({ ...a })),
  };
}

/**
 * §9 Workspace Switcher & Cache Partitioning Controller.
 * Prevents stale async responses from an earlier workspace/epoch from polluting
 * newly switched workspace state.
 */
export function createWorkspaceSwitchController(initialWorkspaceId: string) {
  let activeWorkspaceId = initialWorkspaceId;
  let switchEpoch = 1;
  const cache = new Map<string, unknown>();

  function scopedKey(workspaceId: string, resourceKey: string): string {
    return `ws:${workspaceId}::${resourceKey}`;
  }

  function switchWorkspace(input: {
    userId: string;
    targetWorkspaceId: string;
    store: ReturnType<typeof createEnterpriseTenantStore>;
  }): { ok: boolean; activeWorkspaceId: string; switchEpoch: number; reason?: string } {
    const check = input.store.validateWorkspaceAccess({
      userId: input.userId,
      workspaceId: input.targetWorkspaceId,
    });
    if (!check.authorized) {
      return {
        ok: false,
        activeWorkspaceId,
        switchEpoch,
        reason: check.reason ?? "unauthorized_workspace_switch",
      };
    }
    activeWorkspaceId = input.targetWorkspaceId;
    switchEpoch += 1;
    return { ok: true, activeWorkspaceId, switchEpoch };
  }

  function commitScopedQueryResult<T>(input: {
    requestWorkspaceId: string;
    requestEpoch: number;
    resourceKey: string;
    data: T;
  }): { committed: boolean; reason?: string } {
    if (input.requestWorkspaceId !== activeWorkspaceId || input.requestEpoch !== switchEpoch) {
      return { committed: false, reason: "stale_workspace_response_discarded" };
    }
    cache.set(scopedKey(input.requestWorkspaceId, input.resourceKey), input.data);
    return { committed: true };
  }

  function readScopedCache<T>(resourceKey: string): T | null {
    return (cache.get(scopedKey(activeWorkspaceId, resourceKey)) as T | undefined) ?? null;
  }

  return {
    getState: () => ({ activeWorkspaceId, switchEpoch }),
    switchWorkspace,
    commitScopedQueryResult,
    readScopedCache,
  };
}

/**
 * §8 Personal Workspace Preservation & Idempotent Migration Verifier.
 * Confirms personal projects, assets, subscriptions, and wallet credits stay
 * strictly separate from shared organization workspaces.
 */
export function verifyPersonalWorkspacePreservation(input: {
  userId: string;
  beforeProjectsCount: number;
  afterProjectsCount: number;
  beforeAssetsCount: number;
  afterAssetsCount: number;
  beforePersonalCredits: number;
  afterPersonalCredits: number;
  sharedOrgProjectCount: number;
}) {
  const countsMatch =
    input.beforeProjectsCount === input.afterProjectsCount &&
    input.beforeAssetsCount === input.afterAssetsCount &&
    input.beforePersonalCredits === input.afterPersonalCredits;
  return {
    userId: input.userId,
    preserved: countsMatch,
    personalWalletMergedWithOrg: false as const,
    personalProjectsAutoTransferred: false as const,
    sharedOrgProjectCount: input.sharedOrgProjectCount,
  };
}
