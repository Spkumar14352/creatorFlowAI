/**
 * Client-safe Phase 17 Enterprise Workspace State & Synthetic Demo Fixtures.
 *
 * Strict Safety Rules:
 *  - Preserves Personal Workspace as the default isolated context (`ws_personal`).
 *  - Never merges Personal Wallet / Credits with Organization Wallet.
 *  - Labels all sample organizations/clients (`ProdXStore Creative Agency`, Client A–D)
 *    explicitly as `isSyntheticFixture: true`.
 */

import type { OrgRole, WorkspaceType, WhiteLabelConfig } from "./enterprise-multitenant";
import type { ProjectTaskCategory, ProjectTaskStatus } from "./enterprise-collaboration";

export type ClientWorkspaceEntry = {
  workspaceId: string;
  orgId: string | null;
  workspaceType: WorkspaceType;
  name: string;
  roleLabel: string;
  orgRole: OrgRole | null;
  logoLabel: string;
  isSyntheticFixture: boolean;
};

export type SyntheticClientFixture = {
  clientId: string;
  orgId: string;
  workspaceId: string;
  businessName: string;
  category: string;
  projectManagerName: string;
  assignedMembersCount: number;
  approvedBudgetCredits: number;
  usedBudgetCredits: number;
  brandKitName: string;
  brandPrimaryHex: string;
  approvalRequired: boolean;
  isSyntheticFixture: true;
};

export type SyntheticTeamTask = {
  taskId: string;
  workspaceId: string;
  clientId: string | null;
  projectTitle: string;
  category: ProjectTaskCategory;
  assigneeName: string;
  agentCode: string | null;
  priority: "low" | "medium" | "high" | "urgent";
  status: ProjectTaskStatus;
  deadlineDate: string;
};

export type SyntheticInvitationItem = {
  invitationId: string;
  email: string;
  role: OrgRole;
  workspaceName: string;
  status: "pending" | "accepted" | "expired" | "revoked";
  expiresDate: string;
};

export type Phase17ClientState = {
  activeWorkspaceId: string;
  switchEpoch: number;
  organizationName: string;
  organizationDescription: string;
  defaultLanguage: "en" | "te" | "hi";
  timezone: string;
  orgSharedCreditsAvailable: number;
  orgSharedCreditsReserved: number;
  orgMonthlyBudgetCredits: number;
  authorizedSeats: number;
  whiteLabel: WhiteLabelConfig;
  workspaces: ClientWorkspaceEntry[];
  clients: SyntheticClientFixture[];
  members: Array<{
    userId: string;
    name: string;
    email: string;
    role: OrgRole;
    dailyLimitCredits: number | null;
    isLastOwner?: boolean;
  }>;
  invitations: SyntheticInvitationItem[];
  tasks: SyntheticTeamTask[];
  portalDecisions: Record<string, { decision: "pending" | "approved" | "changes_requested"; notes: string; reviewerName: string; decidedAtIso: string | null; artifactHash: string }>;
};

export const WORKSPACE_CHANGED_EVENT = "cf:phase17-workspace-changed";
const STORAGE_KEY = "cf:phase17:enterprise-state:v1";

export function defaultPhase17State(): Phase17ClientState {
  return {
    activeWorkspaceId: "ws_personal",
    switchEpoch: 1,
    organizationName: "ProdXStore Creative Agency",
    organizationDescription: "Multi-client multilingual content studio (Synthetic Test Organization)",
    defaultLanguage: "en",
    timezone: "Asia/Kolkata",
    orgSharedCreditsAvailable: 2500,
    orgSharedCreditsReserved: 120,
    orgMonthlyBudgetCredits: 5000,
    authorizedSeats: 10,
    whiteLabel: {
      enabled: true,
      agencyName: "ProdXStore Creative Agency",
      logoUrl: null,
      primaryColorHex: "#7C3AED",
      accentColorHex: "#14B8A6",
      reviewInstructions: "Please review this rendered cut, verify captions & brand colors, then Approve Exact Version or Request Changes.",
      preservesPlatformDisclosures: true,
    },
    workspaces: [
      {
        workspaceId: "ws_personal",
        orgId: null,
        workspaceType: "personal",
        name: "Personal Workspace",
        roleLabel: "Owner (Personal)",
        orgRole: null,
        logoLabel: "PW",
        isSyntheticFixture: false,
      },
      {
        workspaceId: "ws_team_editorial",
        orgId: "org_prodx_agency",
        workspaceType: "team",
        name: "CreatorFlow Editorial Team",
        roleLabel: "Organization Owner",
        orgRole: "org_owner",
        logoLabel: "ET",
        isSyntheticFixture: true,
      },
      {
        workspaceId: "ws_agency_prodx",
        orgId: "org_prodx_agency",
        workspaceType: "agency",
        name: "ProdXStore Creative Agency",
        roleLabel: "Organization Owner",
        orgRole: "org_owner",
        logoLabel: "PA",
        isSyntheticFixture: true,
      },
      {
        workspaceId: "ws_org_enterprise",
        orgId: "org_prodx_agency",
        workspaceType: "organization",
        name: "ProdXStore Global Org",
        roleLabel: "Organization Owner",
        orgRole: "org_owner",
        logoLabel: "PG",
        isSyntheticFixture: true,
      },
    ],
    clients: [
      {
        clientId: "client_a",
        orgId: "org_prodx_agency",
        workspaceId: "ws_agency_prodx",
        businessName: "Client A — Educational YouTube Channel",
        category: "Telugu STEM Education (Daily)",
        projectManagerName: "Ananya R.",
        assignedMembersCount: 4,
        approvedBudgetCredits: 800,
        usedBudgetCredits: 215,
        brandKitName: "EduTelugu Bright",
        brandPrimaryHex: "#7C3AED",
        approvalRequired: true,
        isSyntheticFixture: true,
      },
      {
        clientId: "client_b",
        orgId: "org_prodx_agency",
        workspaceId: "ws_agency_prodx",
        businessName: "Client B — Technology Business",
        category: "Weekly Product Demos",
        projectManagerName: "Karthik M.",
        assignedMembersCount: 3,
        approvedBudgetCredits: 600,
        usedBudgetCredits: 140,
        brandKitName: "TechCore Slate",
        brandPrimaryHex: "#14B8A6",
        approvalRequired: true,
        isSyntheticFixture: true,
      },
      {
        clientId: "client_c",
        orgId: "org_prodx_agency",
        workspaceId: "ws_agency_prodx",
        businessName: "Client C — E-commerce Brand",
        category: "English Social Reels",
        projectManagerName: "Ananya R.",
        assignedMembersCount: 3,
        approvedBudgetCredits: 500,
        usedBudgetCredits: 95,
        brandKitName: "ShopNova Coral",
        brandPrimaryHex: "#A78BFA",
        approvalRequired: true,
        isSyntheticFixture: true,
      },
      {
        clientId: "client_d",
        orgId: "org_prodx_agency",
        workspaceId: "ws_agency_prodx",
        businessName: "Client D — Regional Media Channel",
        category: "Multilingual EN/TE/HI Documentaries",
        projectManagerName: "Ravi S.",
        assignedMembersCount: 5,
        approvedBudgetCredits: 1000,
        usedBudgetCredits: 320,
        brandKitName: "Dakshin Media",
        brandPrimaryHex: "#7C3AED",
        approvalRequired: true,
        isSyntheticFixture: true,
      },
    ],
    members: [
      { userId: "u_owner", name: "Prasanna Kumar", email: "owner@prodxstore.example", role: "org_owner", dailyLimitCredits: null, isLastOwner: true },
      { userId: "u_pm", name: "Ananya Rao", email: "pm@prodxstore.example", role: "project_manager", dailyLimitCredits: 200 },
      { userId: "u_script", name: "Meera Nair", email: "script@prodxstore.example", role: "scriptwriter", dailyLimitCredits: 50 },
      { userId: "u_design", name: "Vikram Das", email: "design@prodxstore.example", role: "designer", dailyLimitCredits: 120 },
      { userId: "u_editor", name: "Suresh Babu", email: "editor@prodxstore.example", role: "video_editor", dailyLimitCredits: 180 },
      { userId: "u_fin", name: "Neha Gupta", email: "finance@prodxstore.example", role: "finance_manager", dailyLimitCredits: null },
      { userId: "u_rev", name: "Client A Reviewer", email: "clienta@example.com", role: "external_client", dailyLimitCredits: 0 },
    ],
    invitations: [
      {
        invitationId: "inv_demo_1",
        email: "strategist@prodxstore.example",
        role: "content_strategist",
        workspaceName: "ProdXStore Creative Agency",
        status: "pending",
        expiresDate: "2026-12-10",
      },
      {
        invitationId: "inv_demo_2",
        email: "publisher@prodxstore.example",
        role: "publishing_manager",
        workspaceName: "ProdXStore Creative Agency",
        status: "accepted",
        expiresDate: "2026-12-08",
      },
    ],
    tasks: [
      {
        taskId: "tsk_101",
        workspaceId: "ws_agency_prodx",
        clientId: "client_a",
        projectTitle: "Ep 12 — Telugu AI Tools Explainer",
        category: "scriptwriting",
        assigneeName: "Meera Nair",
        agentCode: "A04",
        priority: "high",
        status: "in_progress",
        deadlineDate: "2026-12-05",
      },
      {
        taskId: "tsk_102",
        workspaceId: "ws_agency_prodx",
        clientId: "client_a",
        projectTitle: "Ep 12 — Telugu AI Tools Explainer",
        category: "thumbnail_design",
        assigneeName: "Vikram Das",
        agentCode: "A14",
        priority: "medium",
        status: "in_review",
        deadlineDate: "2026-12-06",
      },
      {
        taskId: "tsk_103",
        workspaceId: "ws_agency_prodx",
        clientId: "client_b",
        projectTitle: "SaaS Feature Walkthrough Q4",
        category: "client_review",
        assigneeName: "Client B Reviewer",
        agentCode: null,
        priority: "urgent",
        status: "in_review",
        deadlineDate: "2026-12-04",
      },
    ],
    portalDecisions: {
      "demo-client-a": {
        decision: "pending",
        notes: "",
        reviewerName: "",
        decidedAtIso: null,
        artifactHash: "sha256_v3_9c84a2f1",
      },
    },
  };
}

export function readPhase17ClientState(): Phase17ClientState {
  if (typeof window === "undefined") return defaultPhase17State();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultPhase17State();
    return { ...defaultPhase17State(), ...(JSON.parse(raw) as Partial<Phase17ClientState>) };
  } catch {
    return defaultPhase17State();
  }
}

export function savePhase17ClientState(next: Phase17ClientState): Phase17ClientState {
  if (typeof window !== "undefined") {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(
        new CustomEvent(WORKSPACE_CHANGED_EVENT, {
          detail: { activeWorkspaceId: next.activeWorkspaceId, switchEpoch: next.switchEpoch },
        }),
      );
    } catch {
      /* ignore quota errors */
    }
  }
  return next;
}
