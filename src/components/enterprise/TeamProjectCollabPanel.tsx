import { useState } from "react";
import { Calendar, CheckCircle2, FolderKanban, Kanban, Lock, MessageSquare, Users } from "lucide-react";
import { toast } from "sonner";
import { readPhase17ClientState, savePhase17ClientState } from "@/lib/production/workspace-client";
import type { ProjectTaskStatus } from "@/lib/production/enterprise-collaboration";

type ViewMode = "board" | "calendar" | "awaiting_review";

export function TeamProjectCollabPanel() {
  const [state, setState] = useState(() => readPhase17ClientState());
  const [view, setView] = useState<ViewMode>("board");
  const [clientFilter, setClientFilter] = useState<string>("all");

  const activeWs =
    state.workspaces.find((w) => w.workspaceId === state.activeWorkspaceId) ?? state.workspaces[0];

  const tasks = state.tasks.filter(
    (t) => clientFilter === "all" || t.clientId === clientFilter,
  );
  const filteredTasks =
    view === "awaiting_review" ? tasks.filter((t) => t.status === "in_review") : tasks;

  function cycleTaskStatus(taskId: string, nextStatus: ProjectTaskStatus) {
    const next = savePhase17ClientState({
      ...state,
      tasks: state.tasks.map((t) => (t.taskId === taskId ? { ...t, status: nextStatus } : t)),
    });
    setState(next);
    toast.success(`Task ${taskId} moved to ${nextStatus}`);
  }

  return (
    <section className="glass rounded-2xl p-5 border border-border/80 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="text-xs font-semibold text-primary flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" /> 34H Team Production Tasks & Revision Control · {activeWs.name}
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Optimistic version locks prevent silent overwrites; internal comments never leak to external clients.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <select
            aria-label="Filter tasks by agency client"
            value={clientFilter}
            onChange={(e) => setClientFilter(e.target.value)}
            className="rounded-lg border border-border bg-input/50 px-2.5 py-1.5 text-xs"
          >
            <option value="all">All Clients</option>
            {state.clients.map((c) => (
              <option key={c.clientId} value={c.clientId}>{c.businessName}</option>
            ))}
          </select>
          <div className="inline-flex rounded-lg border border-border p-0.5 bg-secondary/40 text-xs">
            <button type="button" onClick={() => setView("board")} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded ${view === "board" ? "bg-primary text-white" : "text-muted-foreground"}`}>
              <Kanban className="w-3 h-3" /> Board
            </button>
            <button type="button" onClick={() => setView("awaiting_review")} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded ${view === "awaiting_review" ? "bg-primary text-white" : "text-muted-foreground"}`}>
              <CheckCircle2 className="w-3 h-3" /> Awaiting Review
            </button>
            <button type="button" onClick={() => setView("calendar")} className={`inline-flex items-center gap-1 px-2.5 py-1 rounded ${view === "calendar" ? "bg-primary text-white" : "text-muted-foreground"}`}>
              <Calendar className="w-3 h-3" /> Deadlines
            </button>
          </div>
        </div>
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {filteredTasks.map((t) => (
          <div key={t.taskId} className="rounded-xl border border-border/70 bg-card/50 p-3.5 space-y-2">
            <div className="flex items-center justify-between gap-2 text-[11px]">
              <span className="rounded bg-primary/15 text-primary px-2 py-0.5 font-medium capitalize">
                {t.category.replace(/_/g, " ")}
              </span>
              <span className="text-muted-foreground">Due {t.deadlineDate}</span>
            </div>
            <div className="text-xs font-semibold flex items-center gap-1.5">
              <FolderKanban className="w-3.5 h-3.5 text-[#A78BFA]" /> {t.projectTitle}
            </div>
            <div className="text-[11px] text-muted-foreground flex items-center justify-between">
              <span>Assignee: {t.assigneeName}</span>
              {t.agentCode && <span className="rounded bg-secondary px-1.5 py-0.5">Agent {t.agentCode}</span>}
            </div>
            <div className="flex items-center justify-between pt-1 border-t border-border/50 text-[11px]">
              <span className="inline-flex items-center gap-1 text-muted-foreground">
                <Lock className="w-3 h-3" /> Rev-Locked
                <MessageSquare className="w-3 h-3 ml-1" /> Scoped Notes
              </span>
              <select
                value={t.status}
                onChange={(e) => cycleTaskStatus(t.taskId, e.target.value as ProjectTaskStatus)}
                className="rounded border border-border bg-input/60 px-2 py-0.5 text-[11px]"
              >
                <option value="todo">To Do</option>
                <option value="in_progress">In Progress</option>
                <option value="in_review">In Review</option>
                <option value="completed">Completed</option>
                <option value="reopened">Reopened</option>
              </select>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
