import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { AI_AGENTS } from "@/lib/ai-agents";
import { AgentCard } from "@/components/agent-card";
import { AgentRunner } from "@/components/agent-runner";
import {
  Bot,
  Shield,
  Play,
  Pause,
  CheckCircle2,
  Cpu,
  Lock,
  Sparkles,
  Search,
} from "lucide-react";
import { toast } from "sonner";
import {
  AGENT_REGISTRY_25,
  createAgentControlCenter,
  readPhase07Workspace,
  savePhase07Workspace,
  PREBUILT_WORKFLOWS_A_TO_J,
  type AgentCategory,
} from "@/lib/production";

export const Route = createFileRoute("/_authenticated/agents")({
  head: () => ({
    meta: [
      { title: "AI Agent Control Center — CreatorFlow AI" },
      { name: "description", content: "Manage and monitor 25 specialized AI agents, least-privilege scopes, native engines, and human approval checkpoints." },
    ],
  }),
  component: AgentsControlCenterPage,
});

const CATEGORY_LABELS: Record<AgentCategory | "all", string> = {
  all: "All (25)",
  planning_research: "Planning & Research (5)",
  script_content: "Script & Content (4)",
  media_generation: "Media Generation (7)",
  production_publishing: "Production & Publishing (5)",
  management_operations: "Management & Operations (4)",
};

function AgentsControlCenterPage() {
  const [ws, setWs] = useState(() => readPhase07Workspace());
  const [viewMode, setViewMode] = useState<"control_center" | "legacy_campaigns">("control_center");
  const [category, setCategory] = useState<AgentCategory | "all">("all");
  const [query, setQuery] = useState("");
  const [selectedCode, setSelectedCode] = useState("A06");
  const [taskPrompt, setTaskPrompt] = useState("Prepare localized Telugu & English production outline for Episode 01");
  const [activeLegacyId, setActiveLegacyId] = useState<string | null>(null);

  const agents = useMemo(
    () =>
      AGENT_REGISTRY_25.map((a) => ({
        ...a,
        enabled: ws.agentStates[a.code]?.enabled ?? a.enabled,
      })),
    [ws.agentStates],
  );

  const filteredAgents = useMemo(() => {
    const q = query.trim().toLowerCase();
    return agents.filter((a) => {
      if (category !== "all" && a.category !== category) return false;
      if (!q) return true;
      return (
        a.code.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.description.toLowerCase().includes(q) ||
        a.engineId.toLowerCase().includes(q)
      );
    });
  }, [agents, category, query]);

  const selectedAgent = agents.find((a) => a.code === selectedCode) ?? agents[0];
  const activeCount = agents.filter((a) => a.enabled).length;

  function toggleAgent(code: string) {
    const current = ws.agentStates[code]?.enabled ?? true;
    const next = {
      ...ws,
      agentStates: { ...ws.agentStates, [code]: { enabled: !current } },
    };
    savePhase07Workspace(next);
    setWs(next);
    toast.success(`${code} ${!current ? "enabled" : "paused"}`);
  }

  function runBoundedTask() {
    const ctrl = createAgentControlCenter();
    ctrl.setAgentEnabled(selectedAgent.code, selectedAgent.enabled);
    const audit = ctrl.runAgentTask({
      agentCode: selectedAgent.code,
      prompt: taskPrompt,
      availableCredits: 100,
    });
    const next = {
      ...ws,
      agentAudits: [audit, ...ws.agentAudits].slice(0, 25),
    };
    savePhase07Workspace(next);
    setWs(next);
    if (audit.status === "completed" || audit.status === "awaiting_approval") {
      toast.success(`${selectedAgent.code}: ${audit.status.replace(/_/g, " ")}`);
    } else {
      toast.error(audit.summary);
    }
  }

  const activeLegacy = AI_AGENTS.find((a) => a.id === activeLegacyId);
  const campaigns = AI_AGENTS.filter((a) => a.kind === "campaign");
  const specialists = AI_AGENTS.filter((a) => a.kind === "specialist");

  return (
    <div className="max-w-7xl space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2">
            <Bot className="w-7 h-7 text-primary" /> AI Agent Control Center
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Orchestrate 25 specialized agents under least-privilege tool permissions, explicit verification status badges, and human approval checkpoints.
          </p>
        </div>
        <div className="inline-flex rounded-xl border border-border p-1 bg-card/60 text-xs">
          <button
            type="button"
            onClick={() => setViewMode("control_center")}
            className={`px-3 py-1.5 rounded-lg font-medium transition ${viewMode === "control_center" ? "gradient-primary text-white" : "text-muted-foreground hover:text-foreground"}`}
          >
            25-Agent Control Center
          </button>
          <button
            type="button"
            onClick={() => setViewMode("legacy_campaigns")}
            className={`px-3 py-1.5 rounded-lg font-medium transition ${viewMode === "legacy_campaigns" ? "gradient-primary text-white" : "text-muted-foreground hover:text-foreground"}`}
          >
            Campaign & Specialist Runners
          </button>
        </div>
      </header>

      {viewMode === "control_center" ? (
        <>
          {/* KPI Bar */}
          <section className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="glass rounded-2xl p-4 border border-border">
              <div className="text-xs text-muted-foreground">Total Registry Agents</div>
              <div className="text-2xl font-bold mt-1">{agents.length}</div>
              <div className="text-[11px] text-emerald-400 mt-0.5">{activeCount} enabled • {agents.length - activeCount} paused</div>
            </div>
            <div className="glass rounded-2xl p-4 border border-border">
              <div className="text-xs text-muted-foreground">Prebuilt Workflows</div>
              <div className="text-2xl font-bold mt-1">{PREBUILT_WORKFLOWS_A_TO_J.length}</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">DAG A–J Templates</div>
            </div>
            <div className="glass rounded-2xl p-4 border border-border">
              <div className="text-xs text-muted-foreground">Bounded Runs Logged</div>
              <div className="text-2xl font-bold mt-1">{ws.agentAudits.length}</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">Zero unauthorized API spend</div>
            </div>
            <div className="glass rounded-2xl p-4 border border-border">
              <div className="text-xs text-muted-foreground">Security Policy</div>
              <div className="text-sm font-semibold mt-1 flex items-center gap-1.5 text-emerald-400"><Lock className="w-4 h-4" /> Least Privilege</div>
              <div className="text-[11px] text-muted-foreground mt-0.5">No self-approval / no service_role</div>
            </div>
          </section>

          <div className="grid lg:grid-cols-3 gap-6">
            {/* Left/Center: Directory */}
            <div className="lg:col-span-2 glass rounded-2xl p-5 border border-border space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-semibold text-base">AI Agent Directory (25)</h2>
                <div className="relative w-60">
                  <Search className="w-3.5 h-3.5 absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground" />
                  <input
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder="Filter agents..."
                    className="input-base w-full pl-8 text-xs"
                  />
                </div>
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(Object.keys(CATEGORY_LABELS) as Array<AgentCategory | "all">).map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setCategory(cat)}
                    className={`px-2.5 py-1 rounded-full text-[11px] border transition ${
                      category === cat ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {CATEGORY_LABELS[cat]}
                  </button>
                ))}
              </div>

              <div className="grid sm:grid-cols-2 gap-3 max-h-[540px] overflow-y-auto pr-1">
                {filteredAgents.map((a) => (
                  <div
                    key={a.code}
                    onClick={() => setSelectedCode(a.code)}
                    className={`cursor-pointer rounded-xl p-3.5 border transition space-y-1.5 ${
                      a.code === selectedAgent.code ? "border-primary bg-primary/10" : "border-border bg-card/50 hover:bg-accent/50"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-primary">{a.code} • {a.name}</span>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleAgent(a.code);
                        }}
                        className={`text-[10px] px-2 py-0.5 rounded-full inline-flex items-center gap-1 ${
                          a.enabled ? "bg-emerald-500/15 text-emerald-400" : "bg-muted text-muted-foreground"
                        }`}
                      >
                        {a.enabled ? <Play className="w-2.5 h-2.5" /> : <Pause className="w-2.5 h-2.5" />}
                        {a.enabled ? "Enabled" : "Paused"}
                      </button>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{a.description}</p>
                    <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
                      <span className="px-2 py-0.5 rounded bg-background/60 border border-border">{a.state}</span>
                      <span className="text-muted-foreground">Engine: {a.engineId}</span>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Right Inspector */}
            <aside className="space-y-4">
              <div className="glass rounded-2xl p-5 border border-border space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-primary">{selectedAgent.code} • Master Inspector</span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-400">{selectedAgent.state}</span>
                </div>
                <h3 className="font-semibold text-base">{selectedAgent.name}</h3>
                <p className="text-xs text-muted-foreground">{selectedAgent.description}</p>
                <div className="text-xs space-y-1 pt-1">
                  <div className="flex justify-between"><span className="text-muted-foreground">Engine Binding:</span><span className="font-mono">{selectedAgent.engineId}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Model / Adapter:</span><span className="font-mono">{selectedAgent.defaultModel}</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Step Credit Cap:</span><span>{selectedAgent.maxCreditsPerRun} cr</span></div>
                  <div className="flex justify-between"><span className="text-muted-foreground">Approval Gate:</span><span>{selectedAgent.requiresHumanApprovalOnOutput ? "Required" : "Direct Draft"}</span></div>
                </div>

                <div className="pt-2 border-t border-border space-y-1.5">
                  <div className="text-[11px] font-medium flex items-center gap-1"><Shield className="w-3.5 h-3.5 text-primary" /> Scoped Permissions</div>
                  <div className="flex flex-wrap gap-1">
                    {selectedAgent.permissions.map((p) => (
                      <span key={p} className="text-[10px] px-2 py-0.5 rounded bg-card border border-border font-mono">{p}</span>
                    ))}
                  </div>
                </div>

                <div className="pt-2 space-y-2">
                  <textarea
                    value={taskPrompt}
                    onChange={(e) => setTaskPrompt(e.target.value)}
                    className="input-base w-full text-xs min-h-[64px]"
                  />
                  <button
                    type="button"
                    onClick={runBoundedTask}
                    className="w-full rounded-xl gradient-primary text-white py-2 text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                  >
                    <Sparkles className="w-3.5 h-3.5" /> Run Bounded Agent Check (₹0)
                  </button>
                </div>
              </div>

              <div className="glass rounded-2xl p-5 border border-border space-y-3">
                <h3 className="font-semibold text-sm flex items-center gap-2"><Cpu className="w-4 h-4 text-primary" /> Recent Agent Audit Log</h3>
                {ws.agentAudits.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No bounded checks executed yet in this session.</p>
                ) : (
                  <div className="space-y-2 max-h-56 overflow-y-auto">
                    {ws.agentAudits.slice(0, 6).map((log) => (
                      <div key={log.runId} className="rounded-lg border border-border/70 p-2.5 text-xs space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="font-semibold">{log.agentCode}</span>
                          <span className="inline-flex items-center gap-1 text-[10px] text-emerald-400">
                            <CheckCircle2 className="w-3 h-3" /> {log.status.replace(/_/g, " ")}
                          </span>
                        </div>
                        <p className="text-[11px] text-muted-foreground line-clamp-2">{log.summary}</p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </aside>
          </div>
        </>
      ) : (
        <div className="space-y-8">
          {activeLegacy && <AgentRunner agent={activeLegacy} onClose={() => setActiveLegacyId(null)} />}
          <section className="space-y-3">
            <div className="flex items-baseline justify-between">
              <h2 className="text-lg font-semibold">Campaign Agents</h2>
              <span className="text-xs text-muted-foreground">Full campaigns • strategy + calendar + assets</span>
            </div>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {campaigns.map((a) => (
                <AgentCard key={a.id} agent={a} onClick={() => setActiveLegacyId(a.id)} active={a.id === activeLegacyId} />
              ))}
            </div>
          </section>
          <section className="space-y-3">
            <h2 className="text-lg font-semibold">Specialists</h2>
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
              {specialists.map((a) => (
                <AgentCard key={a.id} agent={a} onClick={() => setActiveLegacyId(a.id)} active={a.id === activeLegacyId} />
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
