import { useState } from "react";
import { BarChart3, Building2, ShieldAlert } from "lucide-react";
import { readPhase17ClientState } from "@/lib/production/workspace-client";

export function TeamAnalyticsPanel() {
  const [state] = useState(() => readPhase17ClientState());
  const [clientFilter, setClientFilter] = useState("all");

  const clients = state.clients.filter(
    (c) => clientFilter === "all" || c.clientId === clientFilter,
  );
  const totalBudgetUsed = clients.reduce((s, c) => s + c.usedBudgetCredits, 0);
  const totalTasks = state.tasks.filter(
    (t) => clientFilter === "all" || t.clientId === clientFilter,
  );
  const pendingReviewCount = totalTasks.filter((t) => t.status === "in_review").length;

  return (
    <section className="glass rounded-2xl p-6 border border-border/80 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/15 text-amber-400 px-2.5 py-0.5 text-[10px] font-semibold">
            <ShieldAlert className="w-3 h-3" /> 34L Organization & Agency Analytics · Synthetic Test Fixtures
          </span>
          <h2 className="text-lg font-bold mt-1 flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-primary" /> {state.organizationName} Production Metrics
          </h2>
        </div>
        <select
          aria-label="Filter analytics by client"
          value={clientFilter}
          onChange={(e) => setClientFilter(e.target.value)}
          className="rounded-lg border border-border bg-input/50 px-3 py-1.5 text-xs"
        >
          <option value="all">All Agency Clients ({state.clients.length})</option>
          {state.clients.map((c) => (
            <option key={c.clientId} value={c.clientId}>{c.businessName}</option>
          ))}
        </select>
      </div>

      <div className="grid gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-border bg-card/50 p-3.5">
          <div className="text-[11px] text-muted-foreground">Active Client Workspaces</div>
          <div className="text-xl font-bold mt-1">{clients.length}</div>
        </div>
        <div className="rounded-xl border border-border bg-card/50 p-3.5">
          <div className="text-[11px] text-muted-foreground">Tracked Production Tasks</div>
          <div className="text-xl font-bold mt-1">{totalTasks.length}</div>
        </div>
        <div className="rounded-xl border border-border bg-card/50 p-3.5">
          <div className="text-[11px] text-muted-foreground">Pending Review Gates</div>
          <div className="text-xl font-bold mt-1">{pendingReviewCount}</div>
        </div>
        <div className="rounded-xl border border-border bg-card/50 p-3.5">
          <div className="text-[11px] text-muted-foreground">Scoped Credits Consumed</div>
          <div className="text-xl font-bold mt-1">{totalBudgetUsed} cr</div>
        </div>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {clients.map((cli) => (
          <div key={cli.clientId} className="rounded-xl border border-border/70 bg-card/40 p-3 text-xs flex items-center justify-between gap-2">
            <div className="flex items-center gap-2 min-w-0">
              <Building2 className="w-4 h-4 text-primary shrink-0" />
              <div className="min-w-0">
                <div className="font-semibold truncate">{cli.businessName}</div>
                <div className="text-[11px] text-muted-foreground">{cli.category}</div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="font-semibold">{cli.usedBudgetCredits} cr used</div>
              <div className="text-[10px] text-muted-foreground">of {cli.approvedBudgetCredits} cap</div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
