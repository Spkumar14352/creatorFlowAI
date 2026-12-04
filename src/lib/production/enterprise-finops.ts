/**
 * Phase 17 — Shared Organization Credit Wallet, 9-Layer Spending Controls,
 * Proposed Commercial Seat Accounting (Read-Only), Shared Scoped Media Library,
 * Agency Content Factories, Org AI Agent Permission Guard, Connected Account Governance,
 * Team Notifications & Permission-Scoped Analytics (§§22–30, §32).
 */

import type {
  createEnterpriseTenantStore,
  OrgPermission,
} from "./enterprise-multitenant";

export type PayerScope =
  | { kind: "personal"; userId: string }
  | { kind: "organization"; orgId: string; clientId?: string | null };

export type BudgetLimitsConfig = {
  orgLimitCredits?: number;
  workspaceLimitCredits?: number;
  clientLimitCredits?: number;
  projectLimitCredits?: number;
  memberLimitCredits?: number;
  agentLimitCredits?: number;
  workflowLimitCredits?: number;
  dailyLimitCredits?: number;
  monthlyLimitCredits?: number;
};

export type WalletReservationRecord = {
  reservationId: string;
  idempotencyKey: string;
  payerKey: string;
  actorUserId: string;
  orgId: string | null;
  clientId: string | null;
  projectId: string | null;
  credits: number;
  operation: string;
  status: "reserved" | "settled" | "released";
  createdAtIso: string;
};

// ---------------------------------------------------------------------------
// §§22–23 Shared Organization Wallet & 9-Layer Budget Enforcer
// ---------------------------------------------------------------------------

export function createEnterpriseWalletSystem(tenantStore: ReturnType<typeof createEnterpriseTenantStore>) {
  const balances = new Map<string, number>(); // key = "personal:<uid>" | "org:<orgId>"
  const reservations = new Map<string, WalletReservationRecord>();
  const idempotencyIndex = new Map<string, string>();
  const spentBuckets = new Map<string, number>();

  const payerKeyFor = (p: PayerScope) => (p.kind === "personal" ? `personal:${p.userId}` : `org:${p.orgId}`);

  function seedWallet(payer: PayerScope, credits: number) {
    balances.set(payerKeyFor(payer), Math.max(0, Math.floor(credits)));
  }

  function getWalletSnapshot(payer: PayerScope) {
    const key = payerKeyFor(payer);
    const available = balances.get(key) ?? 0;
    let reserved = 0;
    let settled = 0;
    let released = 0;
    for (const r of reservations.values()) {
      if (r.payerKey !== key) continue;
      if (r.status === "reserved") reserved += r.credits;
      else if (r.status === "settled") settled += r.credits;
      else if (r.status === "released") released += r.credits;
    }
    return { payerKey: key, availableCredits: available, reservedCredits: reserved, settledCredits: settled, releasedCredits: released };
  }

  function authorizeAndReserveSpend(input: {
    idempotencyKey: string;
    actorUserId: string;
    payer: PayerScope;
    declaredContextKind: "personal" | "organization";
    orgId?: string | null;
    workspaceId?: string | null;
    clientId?: string | null;
    projectId?: string | null;
    agentCode?: string | null;
    workflowId?: string | null;
    requiredPermission: OrgPermission;
    credits: number;
    operation: string;
    limits?: BudgetLimitsConfig;
  }): { ok: boolean; reservation?: WalletReservationRecord; reason?: string } {
    // 1. Prevent cross-payer silent fallback (§22)
    if (input.declaredContextKind === "personal" && input.payer.kind !== "personal") {
      return { ok: false, reason: "cannot_charge_org_wallet_for_personal_context" };
    }
    if (input.declaredContextKind === "organization" && input.payer.kind !== "organization") {
      return { ok: false, reason: "cannot_charge_personal_wallet_for_organization_context" };
    }

    // 2. Idempotent deduplication
    const existingId = idempotencyIndex.get(input.idempotencyKey);
    if (existingId && reservations.has(existingId)) {
      return { ok: true, reservation: { ...reservations.get(existingId)! } };
    }

    const amount = Math.max(0, Math.floor(input.credits));

    // 3. Validate membership + permission for org work
    if (input.payer.kind === "organization") {
      const targetOrgId = input.payer.orgId;
      if (input.orgId && input.orgId !== targetOrgId) {
        return { ok: false, reason: "payer_org_mismatch" };
      }
      const perm = tenantStore.assertOrgPermission({
        orgId: targetOrgId,
        userId: input.actorUserId,
        permission: input.requiredPermission,
        workspaceId: input.workspaceId ?? undefined,
        clientId: input.clientId ?? undefined,
      });
      if (!perm.allowed) return { ok: false, reason: perm.reason };
    }

    // 4. Enforce all 9 hierarchical budget ceilings before deducting wallet
    const L = input.limits ?? {};
    const dayKey = new Date().toISOString().slice(0, 10);
    const monthKey = dayKey.slice(0, 7);
    const checks: Array<[string, number | undefined]> = [
      [`org:${input.orgId ?? "none"}`, L.orgLimitCredits],
      [`ws:${input.workspaceId ?? "none"}`, L.workspaceLimitCredits],
      [`cli:${input.clientId ?? "none"}`, L.clientLimitCredits],
      [`prj:${input.projectId ?? "none"}`, L.projectLimitCredits],
      [`mem:${input.actorUserId}`, L.memberLimitCredits],
      [`agt:${input.agentCode ?? "none"}`, L.agentLimitCredits],
      [`wf:${input.workflowId ?? "none"}`, L.workflowLimitCredits],
      [`day:${input.orgId ?? input.actorUserId}:${dayKey}`, L.dailyLimitCredits],
      [`mo:${input.orgId ?? input.actorUserId}:${monthKey}`, L.monthlyLimitCredits],
    ];
    for (const [bKey, cap] of checks) {
      if (typeof cap === "number") {
        const cur = spentBuckets.get(bKey) ?? 0;
        if (cur + amount > cap) {
          return { ok: false, reason: `budget_exceeded_${bKey}` };
        }
      }
    }

    // 5. Atomic check-and-deduct on single authoritative payer balance
    const pKey = payerKeyFor(input.payer);
    const curBal = balances.get(pKey) ?? 0;
    if (curBal < amount) {
      return { ok: false, reason: "insufficient_wallet_credits" };
    }
    balances.set(pKey, curBal - amount);
    for (const [bKey] of checks) {
      spentBuckets.set(bKey, (spentBuckets.get(bKey) ?? 0) + amount);
    }

    const rsv: WalletReservationRecord = {
      reservationId: `wrs_${reservations.size + 1}`,
      idempotencyKey: input.idempotencyKey,
      payerKey: pKey,
      actorUserId: input.actorUserId,
      orgId: input.payer.kind === "organization" ? input.payer.orgId : null,
      clientId: input.clientId ?? null,
      projectId: input.projectId ?? null,
      credits: amount,
      operation: input.operation,
      status: "reserved",
      createdAtIso: new Date().toISOString(),
    };
    reservations.set(rsv.reservationId, rsv);
    idempotencyIndex.set(input.idempotencyKey, rsv.reservationId);
    return { ok: true, reservation: { ...rsv } };
  }

  function settleReservation(reservationId: string) {
    const r = reservations.get(reservationId);
    if (!r || r.status !== "reserved") return false;
    r.status = "settled";
    return true;
  }

  function releaseReservation(reservationId: string) {
    const r = reservations.get(reservationId);
    if (!r || r.status !== "reserved") return false;
    r.status = "released";
    balances.set(r.payerKey, (balances.get(r.payerKey) ?? 0) + r.credits);
    return true;
  }

  function rejectAgentBudgetSelfIncrease(input: { initiatorIsAutomatedAgent: boolean }) {
    if (input.initiatorIsAutomatedAgent) {
      return { allowed: false as const, reason: "automated_agents_cannot_increase_budgets" };
    }
    return { allowed: true as const };
  }

  return {
    seedWallet,
    getWalletSnapshot,
    authorizeAndReserveSpend,
    settleReservation,
    releaseReservation,
    rejectAgentBudgetSelfIncrease,
  };
}

// ---------------------------------------------------------------------------
// §24 Proposed Commercial Categories & Seat Counting (Proposal Only)
// ---------------------------------------------------------------------------

export const PROPOSED_ORG_BILLING_CATEGORIES = [
  { code: "individual_tier", label: "Individual Creators (Active Plans Untouched)", minSeats: 1, proposalOnly: true },
  { code: "team_tier", label: "Team Workspace (Proposed)", minSeats: 3, proposalOnly: true },
  { code: "agency_tier", label: "Agency Multi-Client Workspace (Proposed)", minSeats: 5, proposalOnly: true },
  { code: "enterprise_custom", label: "Organization / Custom Enterprise Agreement (Proposed)", minSeats: 15, proposalOnly: true },
] as const;

export function previewProposedSeatSummary(input: {
  orgId: string;
  authorizedSeats: number;
  activeMembersCount: number;
  pendingInvitationsCount: number;
  sharedCreditAllowance: number;
  billingContactEmail: string;
}) {
  const occupiedOrHeld = input.activeMembersCount + input.pendingInvitationsCount;
  return {
    orgId: input.orgId,
    authorizedSeats: input.authorizedSeats,
    activeMembersCount: input.activeMembersCount,
    pendingInvitationsCount: input.pendingInvitationsCount,
    remainingSeats: Math.max(0, input.authorizedSeats - occupiedOrHeld),
    seatCapacityExceeded: occupiedOrHeld > input.authorizedSeats,
    sharedCreditAllowance: input.sharedCreditAllowance,
    billingContactEmail: input.billingContactEmail,
    createsLiveRazorpayPlan: false as const,
    chargesAutomatically: false as const,
  };
}

// ---------------------------------------------------------------------------
// §§25–30 Shared Media, Agency Content Factories, Agents, Connected Accounts, Notifications & Analytics
// ---------------------------------------------------------------------------

export type SharedMediaCollection =
  | "personal_assets"
  | "organization_assets"
  | "client_assets"
  | "brand_assets"
  | "project_assets"
  | "approved_shared_assets"
  | "completed_productions";

export type SharedMediaAssetRecord = {
  assetId: string;
  orgId: string | null;
  workspaceId: string;
  clientId: string | null;
  projectId: string | null;
  collection: SharedMediaCollection;
  title: string;
  mimeType: string;
  uploadedByUserId: string;
  licenseNote: string;
  scopedCacheKey: string;
  createdAtIso: string;
};

export function createAgencyOperationsSuite(tenantStore: ReturnType<typeof createEnterpriseTenantStore>) {
  const mediaAssets: SharedMediaAssetRecord[] = [];
  const clientFactories = new Map<
    string,
    {
      factoryId: string;
      orgId: string;
      clientId: string;
      workspaceId: string;
      brandKitId: string;
      title: string;
      cadenceLabel: string;
      language: "en" | "te" | "hi";
      spendingLimitCredits: number;
      emergencyPaused: boolean;
      approvalRequired: boolean;
      assignedMemberIds: string[];
      allowedAgentCodes: string[];
      authorizedDestinationIds: string[];
    }
  >();
  const connectedAccounts = new Map<
    string,
    {
      connectionId: string;
      orgId: string;
      clientId: string | null;
      workspaceId: string;
      platform: "youtube" | "instagram" | "facebook" | "linkedin" | "tiktok" | "x";
      handle: string;
      authorizedPublisherIds: string[];
      status: "connected" | "disconnected" | "revoked";
      isMock: true;
    }
  >();
  const notifications: Array<{
    notificationId: string;
    orgId: string;
    recipientUserId: string;
    eventType: string;
    targetPath: string;
    dedupeKey: string;
    read: boolean;
    simulatedDelivery: true;
    createdAtIso: string;
  }> = [];

  function addMediaAsset(input: {
    orgId: string | null;
    workspaceId: string;
    clientId?: string | null;
    projectId?: string | null;
    collection: SharedMediaCollection;
    title: string;
    mimeType: string;
    actorUserId: string;
    licenseNote: string;
  }) {
    if (input.orgId) {
      const perm = tenantStore.assertOrgPermission({
        orgId: input.orgId,
        userId: input.actorUserId,
        permission: "project_edit",
        workspaceId: input.workspaceId,
        clientId: input.clientId ?? undefined,
      });
      if (!perm.allowed) return { ok: false as const, reason: perm.reason };
    }
    const id = `sh_ast_${mediaAssets.length + 1}`;
    const rec: SharedMediaAssetRecord = {
      assetId: id,
      orgId: input.orgId,
      workspaceId: input.workspaceId,
      clientId: input.clientId ?? null,
      projectId: input.projectId ?? null,
      collection: input.collection,
      title: input.title,
      mimeType: input.mimeType,
      uploadedByUserId: input.actorUserId,
      licenseNote: input.licenseNote,
      scopedCacheKey: `ws:${input.workspaceId}:cli:${input.clientId ?? "none"}:${id}`,
      createdAtIso: new Date().toISOString(),
    };
    mediaAssets.push(rec);
    return { ok: true as const, asset: { ...rec } };
  }

  function readMediaAsset(input: { assetId: string; actorUserId: string; requestingOrgId: string | null }) {
    const asset = mediaAssets.find((a) => a.assetId === input.assetId);
    if (!asset) return { allowed: false as const, reason: "asset_not_found" };
    if (asset.orgId !== input.requestingOrgId) return { allowed: false as const, reason: "cross_org_asset_denied" };
    if (asset.orgId) {
      const perm = tenantStore.assertOrgPermission({
        orgId: asset.orgId,
        userId: input.actorUserId,
        permission: "media_access",
        workspaceId: asset.workspaceId,
        clientId: asset.clientId ?? undefined,
      });
      if (!perm.allowed) return { allowed: false as const, reason: perm.reason };
    } else if (asset.uploadedByUserId !== input.actorUserId) {
      return { allowed: false as const, reason: "personal_asset_private" };
    }
    return { allowed: true as const, asset: { ...asset } };
  }

  function configureClientFactory(input: {
    factoryId?: string;
    orgId: string;
    clientId: string;
    workspaceId: string;
    brandKitId: string;
    actorUserId: string;
    title: string;
    cadenceLabel: string;
    language: "en" | "te" | "hi";
    spendingLimitCredits: number;
    assignedMemberIds: string[];
    allowedAgentCodes: string[];
    authorizedDestinationIds: string[];
  }) {
    const perm = tenantStore.assertOrgPermission({
      orgId: input.orgId,
      userId: input.actorUserId,
      permission: "automation_activate",
      workspaceId: input.workspaceId,
      clientId: input.clientId,
    });
    if (!perm.allowed) return { ok: false as const, reason: perm.reason };
    const id = input.factoryId ?? `fac_${clientFactories.size + 1}`;
    const rec = {
      factoryId: id,
      orgId: input.orgId,
      clientId: input.clientId,
      workspaceId: input.workspaceId,
      brandKitId: input.brandKitId,
      title: input.title,
      cadenceLabel: input.cadenceLabel,
      language: input.language,
      spendingLimitCredits: Math.max(0, Math.floor(input.spendingLimitCredits)),
      emergencyPaused: false,
      approvalRequired: true,
      assignedMemberIds: [...input.assignedMemberIds],
      allowedAgentCodes: [...input.allowedAgentCodes],
      authorizedDestinationIds: [...input.authorizedDestinationIds],
    };
    clientFactories.set(id, rec);
    return { ok: true as const, factory: { ...rec } };
  }

  function validateQueuedAgentExecution(input: {
    orgId: string;
    workspaceId: string;
    clientId?: string | null;
    initiatingUserId: string;
    separateAuthorizedOrgActorId?: string | null;
    factoryId?: string;
    agentCode: string;
  }) {
    if (input.factoryId) {
      const fac = clientFactories.get(input.factoryId);
      if (!fac || fac.orgId !== input.orgId || fac.clientId !== (input.clientId ?? fac.clientId)) {
        return { allowed: false as const, reason: "factory_cross_client_mismatch" };
      }
      if (fac.emergencyPaused) return { allowed: false as const, reason: "factory_emergency_paused" };
      if (!fac.allowedAgentCodes.includes(input.agentCode)) {
        return { allowed: false as const, reason: "agent_not_enabled_for_factory" };
      }
    }

    const actorToValidate = input.separateAuthorizedOrgActorId ?? input.initiatingUserId;
    const perm = tenantStore.assertOrgPermission({
      orgId: input.orgId,
      userId: actorToValidate,
      permission: "automation_activate",
      workspaceId: input.workspaceId,
      clientId: input.clientId ?? undefined,
    });
    if (!perm.allowed) {
      return { allowed: false as const, reason: `queued_agent_halted_${perm.reason}` };
    }
    return { allowed: true as const, executingActorUserId: actorToValidate };
  }

  function registerConnectedAccount(input: {
    orgId: string;
    clientId?: string | null;
    workspaceId: string;
    actorUserId: string;
    platform: "youtube" | "instagram" | "facebook" | "linkedin" | "tiktok" | "x";
    handle: string;
    authorizedPublisherIds: string[];
  }) {
    const perm = tenantStore.assertOrgPermission({
      orgId: input.orgId,
      userId: input.actorUserId,
      permission: "social_manage",
      workspaceId: input.workspaceId,
      clientId: input.clientId ?? undefined,
    });
    if (!perm.allowed) return { ok: false as const, reason: perm.reason };
    const id = `con_${connectedAccounts.size + 1}`;
    const rec = {
      connectionId: id,
      orgId: input.orgId,
      clientId: input.clientId ?? null,
      workspaceId: input.workspaceId,
      platform: input.platform,
      handle: input.handle,
      authorizedPublisherIds: [...input.authorizedPublisherIds],
      status: "connected" as const,
      isMock: true as const,
    };
    connectedAccounts.set(id, rec);
    return { ok: true as const, account: { ...rec } };
  }

  function assertAuthorizedAccountPublish(input: {
    connectionId: string;
    actorUserId: string;
    targetClientId: string | null;
  }) {
    const acc = connectedAccounts.get(input.connectionId);
    if (!acc) return { allowed: false as const, reason: "connection_not_found" };
    if (acc.status !== "connected") return { allowed: false as const, reason: `account_${acc.status}` };
    if (acc.clientId !== input.targetClientId) return { allowed: false as const, reason: "cross_client_account_blocked" };
    if (!acc.authorizedPublisherIds.includes(input.actorUserId)) {
      return { allowed: false as const, reason: "member_not_authorized_to_publish_destination" };
    }
    const perm = tenantStore.assertOrgPermission({
      orgId: acc.orgId,
      userId: input.actorUserId,
      permission: "publishing_approve",
      workspaceId: acc.workspaceId,
      clientId: acc.clientId ?? undefined,
    });
    if (!perm.allowed) return { allowed: false as const, reason: perm.reason };
    return { allowed: true as const, account: { ...acc } };
  }

  function disconnectConnectedAccount(connectionId: string) {
    const acc = connectedAccounts.get(connectionId);
    if (acc) acc.status = "disconnected";
  }

  function pushTeamNotification(input: {
    orgId: string;
    recipientUserId: string;
    eventType: string;
    targetPath: string;
    dedupeKey: string;
  }) {
    if (notifications.some((n) => n.dedupeKey === input.dedupeKey)) {
      return { delivered: false as const, duplicate: true as const };
    }
    const n = {
      notificationId: `tnot_${notifications.length + 1}`,
      orgId: input.orgId,
      recipientUserId: input.recipientUserId,
      eventType: input.eventType,
      targetPath: input.targetPath,
      dedupeKey: input.dedupeKey,
      read: false,
      simulatedDelivery: true as const,
      createdAtIso: new Date().toISOString(),
    };
    notifications.push(n);
    return { delivered: true as const, duplicate: false as const, notification: n };
  }

  function summarizeOrgAnalytics(input: {
    orgId: string;
    actorUserId: string;
    activeProjectsCount: number;
    completedProjectsCount: number;
    pendingReviewsCount: number;
    creditsConsumed: number;
    productionExpenseUsd: number;
    isFixtureData: boolean;
  }) {
    const baseAccess = tenantStore.assertOrgPermission({
      orgId: input.orgId,
      userId: input.actorUserId,
      permission: "media_access",
    });
    if (!baseAccess.allowed) return { allowed: false as const, reason: baseAccess.reason };

    const finPerm = tenantStore.assertOrgPermission({
      orgId: input.orgId,
      userId: input.actorUserId,
      permission: "financial_visibility",
    });
    return {
      allowed: true as const,
      isFixtureData: input.isFixtureData,
      activeProjectsCount: input.activeProjectsCount,
      completedProjectsCount: input.completedProjectsCount,
      pendingReviewsCount: input.pendingReviewsCount,
      // Financial metrics stripped unless actor role holds `financial_visibility`
      creditsConsumed: finPerm.allowed ? input.creditsConsumed : null,
      productionExpenseUsd: finPerm.allowed ? input.productionExpenseUsd : null,
      costPerProjectUsd:
        finPerm.allowed && input.completedProjectsCount > 0
          ? Number((input.productionExpenseUsd / input.completedProjectsCount).toFixed(2))
          : null,
      employeeKeystrokeSurveillance: false as const,
    };
  }

  return {
    addMediaAsset,
    readMediaAsset,
    configureClientFactory,
    validateQueuedAgentExecution,
    registerConnectedAccount,
    assertAuthorizedAccountPublish,
    disconnectConnectedAccount,
    pushTeamNotification,
    summarizeOrgAnalytics,
    listFactories: (orgId: string) =>
      Array.from(clientFactories.values()).filter((f) => f.orgId === orgId),
  };
}
