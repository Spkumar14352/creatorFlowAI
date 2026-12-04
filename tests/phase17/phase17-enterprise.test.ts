import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import test from "node:test";
import {
  ALL_ORG_PERMISSIONS,
  canAccessGlobalPlatformAdmin,
  createEnterpriseTenantStore,
  createWorkspaceSwitchController,
  verifyPersonalWorkspacePreservation,
} from "../../src/lib/production/enterprise-multitenant.ts";
import {
  createAgencyClientManager,
  createClientPortalAndApprovals,
  createTeamCollaborationEngine,
} from "../../src/lib/production/enterprise-collaboration.ts";
import {
  PROPOSED_ORG_BILLING_CATEGORIES,
  createAgencyOperationsSuite,
  createEnterpriseWalletSystem,
  previewProposedSeatSummary,
} from "../../src/lib/production/enterprise-finops.ts";

const ROOT = resolve(process.cwd());

test("Scenario A & Personal Preservation (§§8, 35, 39): Personal Workspace & Wallet Remain Strictly Isolated", () => {
  const store = createEnterpriseTenantStore();
  const ws = store.ensurePersonalWorkspace("user_personal_1");
  assert.equal(ws.workspaceType, "personal");

  const otherAccess = store.validateWorkspaceAccess({
    userId: "user_attacker",
    workspaceId: ws.workspaceId,
  });
  assert.equal(otherAccess.authorized, false);

  const check = verifyPersonalWorkspacePreservation({
    userId: "user_personal_1",
    beforeProjectsCount: 7,
    afterProjectsCount: 7,
    beforeAssetsCount: 19,
    afterAssetsCount: 19,
    beforePersonalCredits: 250,
    afterPersonalCredits: 250,
    sharedOrgProjectCount: 2,
  });
  assert.equal(check.preserved, true);
  assert.equal(check.personalWalletMergedWithOrg, false);
  assert.equal(check.personalProjectsAutoTransferred, false);
});

test("Scenario B, D, H & §38 Invitations/RBAC: Org Lifecycle, Single-Use Invites, Last-Owner Guard & Revocation", async () => {
  const store = createEnterpriseTenantStore();
  const created = store.createOrganization({
    name: "ProdXStore Creative Agency",
    ownerUserId: "u_owner",
    ownerEmail: "owner@prodx.example",
    ownerName: "Owner",
    workspaceType: "agency",
    isSyntheticFixture: true,
  });
  const orgId = created.organization.orgId;
  const wsId = created.defaultWorkspace.workspaceId;

  // No org role (including owner) grants global platform admin (§12)
  assert.equal(canAccessGlobalPlatformAdmin("org_owner", false), false);
  assert.equal(canAccessGlobalPlatformAdmin("org_admin", false), false);
  assert.equal(ALL_ORG_PERMISSIONS.length, 23);

  // Last-owner demotion/removal blocked (§10)
  assert.equal(store.changeMemberRole({ orgId, actorUserId: "u_owner", targetUserId: "u_owner", newRole: "org_admin" }).ok, false);
  assert.equal(store.removeMember({ orgId, actorUserId: "u_owner", targetUserId: "u_owner" }).ok, false);

  // Invitations lifecycle: expired, revoked, mismatch, valid, duplicate accept (§11)
  const invExpired = await store.createInvitation({
    orgId,
    workspaceId: wsId,
    actorUserId: "u_owner",
    email: "expired@prodx.example",
    role: "viewer",
    expiresInHours: -1,
  });
  assert.equal(invExpired.ok, true);
  assert.equal(
    (
      await store.acceptInvitation({
        invitationId: invExpired.invitation!.invitationId,
        rawToken: invExpired.rawToken!,
        acceptingUserId: "u_exp",
        acceptingEmail: "expired@prodx.example",
        acceptingDisplayName: "Expired",
      })
    ).reason,
    "invitation_expired",
  );

  const invRev = await store.createInvitation({
    orgId,
    workspaceId: wsId,
    actorUserId: "u_owner",
    email: "revoked@prodx.example",
    role: "designer",
  });
  store.revokeInvitation({ invitationId: invRev.invitation!.invitationId, actorUserId: "u_owner" });
  assert.equal(
    (
      await store.acceptInvitation({
        invitationId: invRev.invitation!.invitationId,
        rawToken: invRev.rawToken!,
        acceptingUserId: "u_rev",
        acceptingEmail: "revoked@prodx.example",
        acceptingDisplayName: "Revoked",
      })
    ).reason,
    "invitation_revoked",
  );

  const invWriter = await store.createInvitation({
    orgId,
    workspaceId: wsId,
    actorUserId: "u_owner",
    email: "writer@prodx.example",
    role: "scriptwriter",
  });
  // Identity mismatch rejected
  assert.equal(
    (
      await store.acceptInvitation({
        invitationId: invWriter.invitation!.invitationId,
        rawToken: invWriter.rawToken!,
        acceptingUserId: "u_wrong",
        acceptingEmail: "attacker@prodx.example",
        acceptingDisplayName: "Wrong User",
      })
    ).reason,
    "accepting_user_email_mismatch",
  );
  // Valid acceptance
  const accepted = await store.acceptInvitation({
    invitationId: invWriter.invitation!.invitationId,
    rawToken: invWriter.rawToken!,
    acceptingUserId: "u_writer",
    acceptingEmail: "writer@prodx.example",
    acceptingDisplayName: "Meera Scriptwriter",
  });
  assert.equal(accepted.ok, true);
  // Replay single-use token blocked
  assert.equal(
    (
      await store.acceptInvitation({
        invitationId: invWriter.invitation!.invitationId,
        rawToken: invWriter.rawToken!,
        acceptingUserId: "u_writer",
        acceptingEmail: "writer@prodx.example",
        acceptingDisplayName: "Replay",
      })
    ).reason,
    "invitation_already_accepted",
  );

  // Scriptwriter cannot authorize spending or change memberships
  assert.equal(
    store.assertOrgPermission({ orgId, userId: "u_writer", permission: "spending_authorize" }).allowed,
    false,
  );
  assert.equal(
    store.assertOrgPermission({ orgId, userId: "u_writer", permission: "membership_manage" }).allowed,
    false,
  );

  // Workspace switcher partitions cache & discards stale responses (§9)
  const switcher = createWorkspaceSwitchController(store.ensurePersonalWorkspace("u_writer").workspaceId);
  const swOk = switcher.switchWorkspace({ userId: "u_writer", targetWorkspaceId: wsId, store });
  assert.equal(swOk.ok, true);
  const oldEpochWrite = switcher.commitScopedQueryResult({
    requestWorkspaceId: wsId,
    requestEpoch: 1, // stale epoch!
    resourceKey: "projects",
    data: ["stale"],
  });
  assert.equal(oldEpochWrite.committed, false);

  // Membership revocation immediately blocks workspace access & permissions
  assert.equal(store.removeMember({ orgId, actorUserId: "u_owner", targetUserId: "u_writer" }).ok, true);
  assert.equal(store.validateWorkspaceAccess({ userId: "u_writer", workspaceId: wsId }).authorized, false);
  assert.equal(store.assertOrgPermission({ orgId, userId: "u_writer", permission: "script_edit" }).allowed, false);

  // Ownership transfer requires explicit confirmation phrase (§10)
  const invAdmin = await store.createInvitation({ orgId, workspaceId: wsId, actorUserId: "u_owner", email: "pm@prodx.example", role: "org_admin" });
  await store.acceptInvitation({ invitationId: invAdmin.invitation!.invitationId, rawToken: invAdmin.rawToken!, acceptingUserId: "u_pm", acceptingEmail: "pm@prodx.example", acceptingDisplayName: "PM" });
  assert.equal(
    store.transferOwnership({ orgId, currentOwnerUserId: "u_owner", newOwnerUserId: "u_pm", confirmationPhrase: "nope" }).ok,
    false,
  );
  assert.equal(
    store.transferOwnership({ orgId, currentOwnerUserId: "u_owner", newOwnerUserId: "u_pm", confirmationPhrase: "CONFIRM_OWNERSHIP_TRANSFER" }).ok,
    true,
  );
});

test("Scenario C, E, F & J (§§14–21, §31): Agency Clients, Brand Versioning, Collab Conflicts & White-Label Client Portal", async () => {
  const store = createEnterpriseTenantStore();
  const org = store.createOrganization({
    name: "ProdXStore Creative Agency",
    ownerUserId: "u_owner",
    ownerEmail: "owner@prodx.example",
    ownerName: "Owner",
    workspaceType: "agency",
    isSyntheticFixture: true,
  });
  const orgId = org.organization.orgId;
  store.updateWhiteLabelSettings({
    orgId,
    actorUserId: "u_owner",
    enabled: true,
    agencyName: "ProdXStore Studio",
    primaryColorHex: "#7C3AED",
    accentColorHex: "#14B8A6",
  });

  // Add Member A assigned ONLY to Client A, and Member B assigned ONLY to Client B
  const invA = await store.createInvitation({ orgId, workspaceId: org.defaultWorkspace.workspaceId, actorUserId: "u_owner", email: "mema@prodx.example", role: "scriptwriter", assignedClientIds: ["cli_a"] });
  await store.acceptInvitation({ invitationId: invA.invitation!.invitationId, rawToken: invA.rawToken!, acceptingUserId: "u_a", acceptingEmail: "mema@prodx.example", acceptingDisplayName: "Member A" });

  const clients = createAgencyClientManager(store);
  const cliA = clients.createClient({
    clientId: "cli_a",
    orgId,
    actorUserId: "u_owner",
    businessName: "Client A — Educational YouTube Channel",
    description: "Telugu EdTech",
    projectManagerId: "u_owner",
    assignedMemberIds: ["u_a"],
    authorizedContacts: [{ email: "clienta@example.com", name: "Client A Contact" }],
    approvedBudgetCredits: 500,
    isSyntheticFixture: true,
  });
  const cliB = clients.createClient({
    clientId: "cli_b",
    orgId,
    actorUserId: "u_owner",
    businessName: "Client B — Technology Business",
    description: "SaaS Demos",
    projectManagerId: "u_owner",
    assignedMemberIds: [],
    authorizedContacts: [{ email: "clientb@example.com", name: "Client B Contact" }],
    approvedBudgetCredits: 600,
    isSyntheticFixture: true,
  });
  assert.equal(cliA.ok && cliB.ok, true);
  // Cross-client isolation check
  assert.equal(clients.getClientForActor({ orgId, clientId: "cli_b", userId: "u_a" }).allowed, false);

  // Brand Kit versioning preserves historical project binding (§15)
  const bk1 = clients.saveBrandKit({
    brandKitId: "bk_cli_a",
    orgId,
    workspaceId: cliA.workspaceId!,
    clientId: "cli_a",
    actorUserId: "u_owner",
    brandName: "EduTelugu v1",
    primaryColor: "#7C3AED",
    secondaryColor: "#14B8A6",
  });
  clients.bindBrandSnapshotToProject("prj_old", bk1.brandKit!.brandKitId);
  clients.saveBrandKit({
    brandKitId: "bk_cli_a",
    orgId,
    workspaceId: cliA.workspaceId!,
    clientId: "cli_a",
    actorUserId: "u_owner",
    brandName: "EduTelugu v2 Rebrand",
    primaryColor: "#111111",
    secondaryColor: "#222222",
  });
  assert.equal(clients.getProjectBoundBrandSnapshot("prj_old")?.brandName, "EduTelugu v1");

  // Collaboration: task assignment never grants finance authority; conflict detection blocks silent overwrite (§§17–19)
  const collab = createTeamCollaborationEngine(store);
  const tsk = collab.assignTask({
    orgId,
    workspaceId: org.defaultWorkspace.workspaceId,
    clientId: "cli_a",
    projectId: "prj_1",
    actorUserId: "u_owner",
    category: "scriptwriting",
    assignedMemberId: "u_a",
    description: "Write Episode 12 script",
  });
  assert.equal(tsk.task?.grantsFinancialAuthority, false);

  const s1 = collab.saveRevisionWithConflictCheck({
    orgId,
    workspaceId: org.defaultWorkspace.workspaceId,
    resourceId: "scr_1",
    resourceType: "script_editor",
    actorUserId: "u_a",
    expectedVersion: 0,
    contentSnapshot: "Draft v1",
    summary: "Initial draft",
  });
  assert.equal(s1.saved, true);
  assert.equal(s1.realtimeCoEditingActive, false);
  // Concurrent stale editor save rejected with conflict=true
  const staleSave = collab.saveRevisionWithConflictCheck({
    orgId,
    workspaceId: org.defaultWorkspace.workspaceId,
    resourceId: "scr_1",
    resourceType: "script_editor",
    actorUserId: "u_owner",
    expectedVersion: 0,
    contentSnapshot: "Conflicting overwrite",
    summary: "Stale save",
  });
  assert.equal(staleSave.conflict, true);
  assert.equal(staleSave.saved, false);

  // Comments separate internal vs external client visibility (§19)
  collab.addComment({
    orgId,
    projectId: "prj_1",
    clientId: "cli_a",
    targetKind: "script_paragraph",
    targetLocation: "Scene 1",
    artifactVersionHash: "hash_v1",
    authorUserId: "u_owner",
    authorName: "PM",
    visibility: "internal_team",
    body: "Keep FAL budget under $0.25",
  });
  collab.addComment({
    orgId,
    projectId: "prj_1",
    clientId: "cli_a",
    targetKind: "final_media_artifact",
    targetLocation: "00:14",
    artifactVersionHash: "hash_v1",
    authorUserId: "u_owner",
    authorName: "PM",
    visibility: "client_visible",
    body: "Please check logo alignment at 0:14.",
  });

  // Client Portal & Multi-Stage Approval exact-hash & stale invalidation (§§20–21)
  const portal = createClientPortalAndApprovals(store, collab);
  const linkRes = portal.createClientReviewLink({
    orgId,
    clientId: "cli_a",
    projectId: "prj_1",
    projectTitle: "Ep 12 Explainer",
    artifactId: "art_v1",
    artifactVersionHash: "hash_v1",
    reviewedVideoUrl: "/vault/ep12.mp4",
    thumbnailUrl: "/vault/thumb.png",
    captionsPreview: "Telugu sample",
    actorUserId: "u_owner",
  });
  const payload = portal.resolveClientPortalPayload(linkRes.link!.token);
  assert.equal(payload.ok, true);
  if (payload.ok) {
    assert.equal(payload.portal.comments.length, 1);
    assert.equal(payload.portal.exposesInternalFinancials, false);
    assert.equal(payload.portal.grantsPublishingAuthority, false);
    assert.equal(payload.portal.whiteLabel.preservesPlatformDisclosures, true);
  }
  const clientApprove = portal.submitClientPortalDecision({
    token: linkRes.link!.token,
    reviewerName: "Client A",
    decision: "approved",
    notes: "Looks crisp",
    expectedArtifactVersionHash: "hash_v1",
  });
  assert.equal(clientApprove.ok, true);
  // Multi-stage edit invalidates prior approval & blocks publishing re-check
  portal.configureApprovalStages({
    orgId,
    projectId: "prj_1",
    artifactId: "art_v1",
    artifactVersionHash: "hash_v1",
    stageOrder: ["script_review", "final_publish_authorization"],
  });
  portal.approveStage({ projectId: "prj_1", stageKind: "script_review", approverUserId: "u_owner", artifactVersionHash: "hash_v1" });
  portal.approveStage({ projectId: "prj_1", stageKind: "final_publish_authorization", approverUserId: "u_owner", artifactVersionHash: "hash_v1", destination: "youtube" });
  assert.equal(portal.assertPublishAuthorizationValid("prj_1", "hash_v1").valid, true);
  portal.invalidateProjectApprovalsOnEdit("prj_1", "hash_v2");
  assert.equal(portal.assertPublishAuthorizationValid("prj_1", "hash_v2").valid, false);
});

test("Scenario G, I, K & Cross-Tenant Isolation (§§22–30, §35): Shared Wallet Concurrency, 9-Layer Budgets, DAM, Factories & Agents", async () => {
  const store = createEnterpriseTenantStore();
  const org1 = store.createOrganization({ name: "Org One", ownerUserId: "u_o1", ownerEmail: "o1@x.test", ownerName: "O1", workspaceType: "agency" });
  const org2 = store.createOrganization({ name: "Org Two", ownerUserId: "u_o2", ownerEmail: "o2@x.test", ownerName: "O2", workspaceType: "team" });
  const org1Id = org1.organization.orgId;
  const ws1Id = org1.defaultWorkspace.workspaceId;

  const invEd = await store.createInvitation({ orgId: org1Id, workspaceId: ws1Id, actorUserId: "u_o1", email: "ed@x.test", role: "video_editor" });
  await store.acceptInvitation({ invitationId: invEd.invitation!.invitationId, rawToken: invEd.rawToken!, acceptingUserId: "u_ed", acceptingEmail: "ed@x.test", acceptingDisplayName: "Editor" });
  const invView = await store.createInvitation({ orgId: org1Id, workspaceId: ws1Id, actorUserId: "u_o1", email: "view@x.test", role: "viewer" });
  await store.acceptInvitation({ invitationId: invView.invitation!.invitationId, rawToken: invView.rawToken!, acceptingUserId: "u_view", acceptingEmail: "view@x.test", acceptingDisplayName: "Viewer" });

  // Wallet concurrency & isolation
  const wallet = createEnterpriseWalletSystem(store);
  wallet.seedWallet({ kind: "personal", userId: "u_ed" }, 500);
  wallet.seedWallet({ kind: "organization", orgId: org1Id }, 100);

  // Never silently use org wallet for personal work or vice versa
  assert.equal(
    wallet.authorizeAndReserveSpend({
      idempotencyKey: "bad_mix_1",
      actorUserId: "u_ed",
      payer: { kind: "organization", orgId: org1Id },
      declaredContextKind: "personal",
      requiredPermission: "video_generate",
      credits: 10,
      operation: "clip",
    }).reason,
    "cannot_charge_org_wallet_for_personal_context",
  );

  // Viewer cannot generate chargeable content
  assert.equal(
    wallet.authorizeAndReserveSpend({
      idempotencyKey: "view_gen_1",
      actorUserId: "u_view",
      payer: { kind: "organization", orgId: org1Id },
      declaredContextKind: "organization",
      orgId: org1Id,
      requiredPermission: "video_generate",
      credits: 10,
      operation: "clip",
    }).ok,
    false,
  );

  // Concurrent spending respects atomic remaining pool (70 + 70 > 100 -> second fails!)
  const r1 = wallet.authorizeAndReserveSpend({
    idempotencyKey: "conc_1",
    actorUserId: "u_ed",
    payer: { kind: "organization", orgId: org1Id },
    declaredContextKind: "organization",
    orgId: org1Id,
    workspaceId: ws1Id,
    clientId: "cli_1",
    projectId: "prj_1",
    requiredPermission: "video_generate",
    credits: 70,
    operation: "render_clip",
    limits: { clientLimitCredits: 80, dailyLimitCredits: 90 },
  });
  const r2 = wallet.authorizeAndReserveSpend({
    idempotencyKey: "conc_2",
    actorUserId: "u_ed",
    payer: { kind: "organization", orgId: org1Id },
    declaredContextKind: "organization",
    orgId: org1Id,
    workspaceId: ws1Id,
    clientId: "cli_1",
    projectId: "prj_1",
    requiredPermission: "video_generate",
    credits: 70,
    operation: "render_clip",
    limits: { clientLimitCredits: 80, dailyLimitCredits: 90 },
  });
  assert.equal(r1.ok, true);
  assert.equal(r2.ok, false);
  // Personal wallet remains untouched at 500
  assert.equal(wallet.getWalletSnapshot({ kind: "personal", userId: "u_ed" }).availableCredits, 500);
  // Automated agent cannot increase budget (§23)
  assert.equal(wallet.rejectAgentBudgetSelfIncrease({ initiatorIsAutomatedAgent: true }).allowed, false);

  // Org billing preview never creates live Stripe/Razorpay plans (§24)
  assert.equal(PROPOSED_ORG_BILLING_CATEGORIES.every((c) => c.proposalOnly), true);
  const seats = previewProposedSeatSummary({
    orgId: org1Id,
    authorizedSeats: 10,
    activeMembersCount: 3,
    pendingInvitationsCount: 1,
    sharedCreditAllowance: 5000,
    billingContactEmail: "fin@x.test",
  });
  assert.equal(seats.createsLiveRazorpayPlan, false);

  // Shared DAM, Content Factories, Agent Queued Revalidation, Connected Accounts & Analytics
  const ops = createAgencyOperationsSuite(store);
  const sharedAsset = ops.addMediaAsset({
    orgId: org1Id,
    workspaceId: ws1Id,
    clientId: "cli_1",
    collection: "client_assets",
    title: "Client 1 Master Intro",
    mimeType: "video/mp4",
    actorUserId: "u_ed",
    licenseNote: "Client-owned",
  });
  assert.equal(sharedAsset.ok, true);
  // Org 2 cannot read Org 1 asset
  assert.equal(ops.readMediaAsset({ assetId: sharedAsset.asset!.assetId, actorUserId: "u_o2", requestingOrgId: org2.organization.orgId }).allowed, false);

  // Analytics hides financials from viewer without financial_visibility
  const analyticsViewer = ops.summarizeOrgAnalytics({
    orgId: org1Id,
    actorUserId: "u_view",
    activeProjectsCount: 4,
    completedProjectsCount: 2,
    pendingReviewsCount: 1,
    creditsConsumed: 320,
    productionExpenseUsd: 12.5,
    isFixtureData: true,
  });
  assert.equal(analyticsViewer.allowed, true);
  if (analyticsViewer.allowed) {
    assert.equal(analyticsViewer.creditsConsumed, null);
    assert.equal(analyticsViewer.employeeKeystrokeSurveillance, false);
  }

  // Factory & Agent queued execution: revoking initiator halts queued agent run (§27)
  const fac = ops.configureClientFactory({
    orgId: org1Id,
    clientId: "cli_1",
    workspaceId: ws1Id,
    brandKitId: "bk_1",
    actorUserId: "u_o1",
    title: "Daily Telugu EdTech",
    cadenceLabel: "daily",
    language: "te",
    spendingLimitCredits: 100,
    assignedMemberIds: ["u_ed"],
    allowedAgentCodes: ["A04"],
    authorizedDestinationIds: [],
  });
  assert.equal(fac.ok, true);
  assert.equal(
    ops.validateQueuedAgentExecution({
      orgId: org1Id,
      workspaceId: ws1Id,
      clientId: "cli_1",
      initiatingUserId: "u_ed", // Editor lacks automation_activate; check passes ONLY if authorized
      agentCode: "A04",
    }).allowed,
    false,
  );
  assert.equal(
    ops.validateQueuedAgentExecution({
      orgId: org1Id,
      workspaceId: ws1Id,
      clientId: "cli_1",
      initiatingUserId: "u_o1",
      agentCode: "A04",
    }).allowed,
    true,
  );

  // SQL Draft Check
  const sql = readFileSync(resolve(ROOT, "supabase/migrations/20261202000800_phase17_teams_agencies_enterprise.sql"), "utf8");
  assert.equal(sql.includes("ENABLE ROW LEVEL SECURITY"), true);
  assert.equal(sql.includes("prevent_last_org_owner_removal"), true);
  assert.equal(sql.includes("prevent_org_audit_mutation"), true);
  assert.equal(sql.includes("backfill_personal_workspaces_idempotent"), true);
});
