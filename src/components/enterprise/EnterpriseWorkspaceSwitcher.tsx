import { useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQueryClient } from "@tanstack/react-query";
import { Building2, Check, ChevronDown, Plus, Settings, Shield, Users } from "lucide-react";
import { toast } from "sonner";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  WORKSPACE_CHANGED_EVENT,
  readPhase17ClientState,
  savePhase17ClientState,
  type ClientWorkspaceEntry,
} from "@/lib/production/workspace-client";

export function EnterpriseWorkspaceSwitcher() {
  const qc = useQueryClient();
  const [state, setState] = useState(() => readPhase17ClientState());

  useEffect(() => {
    const onSync = () => setState(readPhase17ClientState());
    window.addEventListener(WORKSPACE_CHANGED_EVENT, onSync);
    return () => window.removeEventListener(WORKSPACE_CHANGED_EVENT, onSync);
  }, []);

  const active =
    state.workspaces.find((w) => w.workspaceId === state.activeWorkspaceId) ??
    state.workspaces[0];

  function handleSelect(ws: ClientWorkspaceEntry) {
    if (ws.workspaceId === state.activeWorkspaceId) return;
    const next = {
      ...state,
      activeWorkspaceId: ws.workspaceId,
      switchEpoch: state.switchEpoch + 1,
    };
    savePhase17ClientState(next);
    setState(next);
    // Partition & clear stale workspace queries on transition (§9)
    qc.removeQueries({ queryKey: ["module-counts"] });
    qc.invalidateQueries({ queryKey: ["projects"] });
    qc.invalidateQueries({ queryKey: ["analytics"] });
    toast.success(`Switched to ${ws.name} (${ws.roleLabel})`);
  }

  function handleQuickCreate() {
    const idx = state.workspaces.length + 1;
    const ws: ClientWorkspaceEntry = {
      workspaceId: `ws_team_${idx}`,
      orgId: "org_prodx_agency",
      workspaceType: "team",
      name: `Team Studio ${idx}`,
      roleLabel: "Organization Owner",
      orgRole: "org_owner",
      logoLabel: `T${idx}`,
      isSyntheticFixture: true,
    };
    const next = {
      ...state,
      activeWorkspaceId: ws.workspaceId,
      switchEpoch: state.switchEpoch + 1,
      workspaces: [...state.workspaces, ws],
    };
    savePhase17ClientState(next);
    setState(next);
    toast.success(`Created & activated ${ws.name}`);
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label="Switch workspace"
          className="hidden sm:inline-flex items-center gap-2 rounded-xl border border-border/80 bg-card/85 hover:bg-accent/60 px-3 py-1.5 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <span className="grid h-5 w-5 place-items-center rounded-md bg-[#7C3AED]/15 text-[#A78BFA] text-[10px] font-bold">
            {active?.logoLabel ?? "PW"}
          </span>
          <span className="max-w-[140px] truncate text-foreground">{active?.name ?? "Personal Workspace"}</span>
          <span className="hidden lg:inline rounded bg-[#14B8A6]/15 text-[#14B8A6] px-1.5 py-0.5 text-[10px] font-semibold uppercase">
            {active?.workspaceType ?? "personal"}
          </span>
          <ChevronDown className="w-3.5 h-3.5 text-muted-foreground" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-72">
        <DropdownMenuLabel className="text-xs text-muted-foreground flex items-center justify-between">
          <span>Active Context · Epoch #{state.switchEpoch}</span>
          <span className="inline-flex items-center gap-1 text-[10px] text-[#14B8A6]">
            <Shield className="w-3 h-3" /> Isolated
          </span>
        </DropdownMenuLabel>
        <DropdownMenuSeparator />
        {state.workspaces.map((ws) => {
          const isCurrent = ws.workspaceId === active?.workspaceId;
          return (
            <DropdownMenuItem key={ws.workspaceId} onSelect={() => handleSelect(ws)} className="gap-2.5 py-2">
              <span className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-primary/15 text-primary text-[10px] font-bold">
                {ws.logoLabel}
              </span>
              <div className="min-w-0 flex-1">
                <div className="truncate text-xs font-semibold flex items-center gap-1.5">
                  {ws.name}
                  {ws.isSyntheticFixture && (
                    <span className="text-[9px] rounded bg-amber-500/15 text-amber-400 px-1">DEMO</span>
                  )}
                </div>
                <div className="truncate text-[10px] text-muted-foreground flex items-center gap-1">
                  {ws.workspaceType === "personal" ? <Users className="w-2.5 h-2.5" /> : <Building2 className="w-2.5 h-2.5" />}
                  {ws.workspaceType} · {ws.roleLabel}
                </div>
              </div>
              {isCurrent && <Check className="w-3.5 h-3.5 text-primary shrink-0" />}
            </DropdownMenuItem>
          );
        })}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={handleQuickCreate} className="gap-2 text-xs">
          <Plus className="w-3.5 h-3.5 text-primary" /> Create Team Workspace
        </DropdownMenuItem>
        <DropdownMenuItem asChild className="gap-2 text-xs">
          <Link to="/settings">
            <Settings className="w-3.5 h-3.5" /> Manage Workspaces & Organization
          </Link>
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
