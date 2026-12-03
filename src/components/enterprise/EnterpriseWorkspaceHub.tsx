import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Building2,
  Briefcase,
  CheckCircle2,
  ExternalLink,
  Mail,
  Palette,
  Plus,
  ShieldCheck,
  UserCheck,
  Users,
  XCircle,
} from "lucide-react";
import { toast } from "sonner";
import {
  ALL_ORG_PERMISSIONS,
  ORG_PERMISSION_MATRIX,
  ORG_ROLE_METADATA,
  type OrgRole,
} from "@/lib/production/enterprise-multitenant";
import {
  readPhase17ClientState,
  savePhase17ClientState,
} from "@/lib/production/workspace-client";

type HubTab = "workspaces" | "organization" | "members" | "invitations" | "permissions" | "clients";

export function EnterpriseWorkspaceHub() {
  const [state, setState] = useState(() => readPhase17ClientState());
  const [tab, setTab] = useState<HubTab>("workspaces");
  const [inviteEmail, setInviteEmail] = useState("");
  const [inviteRole, setInviteRole] = useState<OrgRole>("scriptwriter");
  const [newClientName, setNewClientName] = useState("");

  function update(updater: (prev: typeof state) => typeof state) {
    const next = savePhase17ClientState(updater(state));
    setState(next);
  }

  function sendMockInvite(e: React.FormEvent) {
    e.preventDefault();
    const clean = inviteEmail.trim().toLowerCase();
    if (!clean || !clean.includes("@")) {
      toast.error("Enter a valid member email");
      return;
    }
    if (state.members.some((m) => m.email.toLowerCase() === clean)) {
      toast.error("User is already an active organization member");
      return;
    }
    update((prev) => ({
      ...prev,
      invitations: [
        {
          invitationId: `inv_${prev.invitations.length + 1}_${Date.now().toString(36)}`,
          email: clean,
          role: inviteRole,
          workspaceName: prev.organizationName,
          status: "pending",
          expiresDate: "2026-12-10",
        },
        ...prev.invitations,
      ],
    }));
    setInviteEmail("");
    toast.success(`Mock invitation created for ${clean} (0 real emails sent)`);
  }

  function revokeInvite(invitationId: string) {
    update((prev) => ({
      ...prev,
      invitations: prev.invitations.map((i) =>
        i.invitationId === invitationId ? { ...i, status: "revoked" } : i,
      ),
    }));
    toast.success("Invitation revoked cleanly");
  }

  function addSyntheticClient(e: React.FormEvent) {
    e.preventDefault();
    if (!newClientName.trim()) return;
    const id = `client_${state.clients.length + 1}`;
    update((prev) => ({
      ...prev,
      clients: [
        ...prev.clients,
        {
          clientId: id,
          orgId: "org_prodx_agency",
          workspaceId: "ws_agency_prodx",
          businessName: newClientName.trim(),
          category: "Agency Client Workspace",
          projectManagerName: "Ananya R.",
          assignedMembersCount: 2,
          approvedBudgetCredits: 400,
          usedBudgetCredits: 0,
          brandKitName: `${newClientName.trim().split(" ")[0]} Brand`,
          brandPrimaryHex: "#7C3AED",
          approvalRequired: true,
          isSyntheticFixture: true,
        },
      ],
    }));
    setNewClientName("");
    toast.success("Added synthetic agency client workspace");
  }

  const tabs: Array<{ id: HubTab; label: string }> = [
    { id: "workspaces", label: "34A Workspaces" },
    { id: "organization", label: "34B Org & White-Label" },
    { id: "members", label: "34C Members" },
    { id: "invitations", label: "34D Invitations" },
    { id: "permissions", label: "34E Role Matrix" },
    { id: "clients", label: "34F/G Agency Clients" },
  ];

  return (
    <section className="glass rounded-2xl p-6 border border-border/80 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/15 text-primary px-2.5 py-0.5 text-[11px] font-semibold">
            <Building2 className="w-3 h-3" /> Phase 17 Enterprise & Agency Controls (Synthetic Sandbox Data)
          </span>
          <h2 className="text-xl font-bold mt-1.5">Teams, Agencies & Multi-Tenant Workspaces</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Personal data and credits remain strictly separate from organization workspaces. Client approvals do not grant publish or spend authority.
          </p>
        </div>
        <Link
          to="/review/$token"
          params={{ token: "demo-client-a" }}
          className="inline-flex items-center gap-1.5 rounded-lg border border-primary/40 bg-primary/10 px-3 py-1.5 text-xs font-medium text-primary hover:bg-primary/20 transition"
        >
          <ExternalLink className="w-3.5 h-3.5" /> Open Client Review Portal (34I)
        </Link>
      </div>

      <div className="flex flex-wrap gap-1.5 border-b border-border/70 pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium transition ${
              tab === t.id
                ? "gradient-primary text-white shadow-sm"
                : "bg-secondary/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "workspaces" && (
        <div className="grid gap-3 sm:grid-cols-2">
          {state.workspaces.map((ws) => {
            const active = ws.workspaceId === state.activeWorkspaceId;
            return (
              <div
                key={ws.workspaceId}
                className={`rounded-xl border p-4 space-y-2 ${
                  active ? "border-primary bg-primary/5" : "border-border bg-card/50"
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="font-semibold text-sm flex items-center gap-2">
                    <span className="grid h-6 w-6 place-items-center rounded bg-primary/15 text-primary text-[10px] font-bold">
                      {ws.logoLabel}
                    </span>
                    {ws.name}
                  </div>
                  <span className="rounded bg-secondary px-2 py-0.5 text-[10px] font-semibold uppercase">
                    {ws.workspaceType}
                  </span>
                </div>
                <div className="text-xs text-muted-foreground">
                  Role: {ws.roleLabel} {ws.isSyntheticFixture ? "· Synthetic Fixture" : "· Your Private Account"}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    update((prev) => ({
                      ...prev,
                      activeWorkspaceId: ws.workspaceId,
                      switchEpoch: prev.switchEpoch + 1,
                    }));
                    toast.success(`Activated ${ws.name}`);
                  }}
                  disabled={active}
                  className="rounded-lg border border-border px-3 py-1 text-xs font-medium hover:bg-accent disabled:opacity-50"
                >
                  {active ? "Active Workspace" : "Switch to Workspace"}
                </button>
              </div>
            );
          })}
        </div>
      )}

      {tab === "organization" && (
        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-3">
            <label className="block text-xs font-medium">
              Organization Name
              <input
                value={state.organizationName}
                onChange={(e) => update((prev) => ({ ...prev, organizationName: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-border bg-input/50 px-3 py-2 text-xs"
              />
            </label>
            <label className="block text-xs font-medium">
              Timezone & Default Language
              <div className="mt-1 flex gap-2">
                <input
                  value={state.timezone}
                  onChange={(e) => update((prev) => ({ ...prev, timezone: e.target.value }))}
                  className="flex-1 rounded-lg border border-border bg-input/50 px-3 py-2 text-xs"
                />
                <select
                  value={state.defaultLanguage}
                  onChange={(e) =>
                    update((prev) => ({ ...prev, defaultLanguage: e.target.value as "en" | "te" | "hi" }))
                  }
                  className="rounded-lg border border-border bg-input/50 px-3 py-2 text-xs"
                >
                  <option value="en">EN</option>
                  <option value="te">TE</option>
                  <option value="hi">HI</option>
                </select>
              </div>
            </label>
          </div>
          <div className="space-y-3 rounded-xl border border-border/80 bg-card/50 p-4">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold flex items-center gap-1.5">
                <Palette className="w-3.5 h-3.5 text-[#A78BFA]" /> Optional White-Label Client Portal (§31)
              </div>
              <input
                type="checkbox"
                checked={state.whiteLabel.enabled}
                onChange={(e) =>
                  update((prev) => ({
                    ...prev,
                    whiteLabel: { ...prev.whiteLabel, enabled: e.target.checked },
                  }))
                }
              />
            </div>
            <input
              value={state.whiteLabel.agencyName}
              onChange={(e) =>
                update((prev) => ({
                  ...prev,
                  whiteLabel: { ...prev.whiteLabel, agencyName: e.target.value },
                }))
              }
              placeholder="Agency portal display name"
              className="w-full rounded-lg border border-border bg-input/50 px-3 py-1.5 text-xs"
            />
            <div className="flex gap-2 items-center text-xs">
              <span>Primary:</span>
              <input
                type="color"
                value={state.whiteLabel.primaryColorHex}
                onChange={(e) =>
                  update((prev) => ({
                    ...prev,
                    whiteLabel: { ...prev.whiteLabel, primaryColorHex: e.target.value },
                  }))
                }
              />
              <span>Accent:</span>
              <input
                type="color"
                value={state.whiteLabel.accentColorHex}
                onChange={(e) =>
                  update((prev) => ({
                    ...prev,
                    whiteLabel: { ...prev.whiteLabel, accentColorHex: e.target.value },
                  }))
                }
              />
            </div>
            <p className="text-[11px] text-muted-foreground">
              Custom domains deferred until approved; CreatorFlowAI disclosures remain preserved.
            </p>
          </div>
        </div>
      )}

      {tab === "members" && (
        <div className="space-y-2.5">
          {state.members.map((m) => (
            <div key={m.userId} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 bg-card/40 px-3.5 py-2.5 text-xs">
              <div>
                <div className="font-semibold flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-primary" /> {m.name}
                  {m.isLastOwner && (
                    <span className="rounded bg-amber-500/15 text-amber-400 px-1.5 py-0.5 text-[10px]">
                      Last Owner Protected
                    </span>
                  )}
                </div>
                <div className="text-muted-foreground">{m.email} · Daily cap: {m.dailyLimitCredits ?? "Org limit"}</div>
              </div>
              <span className="rounded-md bg-secondary px-2 py-1 font-medium">{ORG_ROLE_METADATA[m.role].label}</span>
            </div>
          ))}
        </div>
      )}

      {tab === "invitations" && (
        <div className="space-y-4">
          <form onSubmit={sendMockInvite} className="flex flex-wrap gap-2">
            <input
              type="email"
              value={inviteEmail}
              onChange={(e) => setInviteEmail(e.target.value)}
              placeholder="teammate@agency.example"
              className="flex-1 min-w-[200px] rounded-lg border border-border bg-input/50 px-3 py-1.5 text-xs"
            />
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as OrgRole)}
              className="rounded-lg border border-border bg-input/50 px-3 py-1.5 text-xs"
            >
              {(Object.keys(ORG_ROLE_METADATA) as OrgRole[]).map((r) => (
                <option key={r} value={r}>{ORG_ROLE_METADATA[r].label}</option>
              ))}
            </select>
            <button type="submit" className="inline-flex items-center gap-1.5 rounded-lg gradient-primary px-3 py-1.5 text-xs font-semibold text-white">
              <Mail className="w-3.5 h-3.5" /> Mock Invite ($0)
            </button>
          </form>
          <div className="space-y-2">
            {state.invitations.map((inv) => (
              <div key={inv.invitationId} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-border/70 px-3.5 py-2 text-xs">
                <div>
                  <div className="font-medium">{inv.email}</div>
                  <div className="text-muted-foreground">{ORG_ROLE_METADATA[inv.role].label} · Expires {inv.expiresDate}</div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="rounded bg-secondary px-2 py-0.5 capitalize">{inv.status}</span>
                  {inv.status === "pending" && (
                    <button type="button" onClick={() => revokeInvite(inv.invitationId)} className="text-destructive hover:underline">
                      <XCircle className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "permissions" && (
        <div className="space-y-3">
          <div className="flex items-center gap-2 text-xs text-[#14B8A6]">
            <ShieldCheck className="w-4 h-4" /> Deny-by-default across {ALL_ORG_PERMISSIONS.length} permissions · Zero organization role grants Platform Admin
          </div>
          <div className="overflow-x-auto max-h-72 border border-border/70 rounded-xl">
            <table className="w-full text-left text-[11px]">
              <thead className="bg-secondary/60 sticky top-0">
                <tr>
                  <th className="p-2">Role</th>
                  <th className="p-2">Capabilities Granted ({ALL_ORG_PERMISSIONS.length} total)</th>
                </tr>
              </thead>
              <tbody>
                {(Object.keys(ORG_PERMISSION_MATRIX) as OrgRole[]).map((role) => (
                  <tr key={role} className="border-t border-border/50">
                    <td className="p-2 font-semibold whitespace-nowrap">{ORG_ROLE_METADATA[role].label}</td>
                    <td className="p-2 text-muted-foreground">{ORG_PERMISSION_MATRIX[role].join(", ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === "clients" && (
        <div className="space-y-4">
          <form onSubmit={addSyntheticClient} className="flex gap-2">
            <input
              value={newClientName}
              onChange={(e) => setNewClientName(e.target.value)}
              placeholder="Add synthetic client workspace..."
              className="flex-1 rounded-lg border border-border bg-input/50 px-3 py-1.5 text-xs"
            />
            <button type="submit" className="inline-flex items-center gap-1 rounded-lg gradient-primary px-3 py-1.5 text-xs font-semibold text-white">
              <Plus className="w-3.5 h-3.5" /> Add Client
            </button>
          </form>
          <div className="grid gap-3 sm:grid-cols-2">
            {state.clients.map((cli) => (
              <div key={cli.clientId} className="rounded-xl border border-border/80 bg-card/50 p-4 space-y-1.5">
                <div className="flex items-center justify-between gap-2">
                  <div className="text-xs font-bold flex items-center gap-1.5">
                    <Briefcase className="w-3.5 h-3.5 text-primary" /> {cli.businessName}
                  </div>
                  <span className="rounded bg-amber-500/15 text-amber-400 px-1.5 py-0.5 text-[9px] font-semibold">SYNTHETIC</span>
                </div>
                <div className="text-[11px] text-muted-foreground">{cli.category} · PM: {cli.projectManagerName}</div>
                <div className="flex items-center justify-between text-[11px] pt-1">
                  <span>Brand Kit: <strong>{cli.brandKitName}</strong></span>
                  <span className="inline-flex items-center gap-1 text-[#14B8A6]">
                    <CheckCircle2 className="w-3 h-3" /> {cli.usedBudgetCredits}/{cli.approvedBudgetCredits} cr
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
