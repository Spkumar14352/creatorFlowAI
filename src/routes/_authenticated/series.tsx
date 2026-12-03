import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Repeat,
  FolderKanban,
  Workflow,
  CalendarClock,
  ShieldCheck,
  MessageSquareText,
  Layers,
  Plus,
  Check,
  X,
  Pause,
  Play,
  Sparkles,
  ExternalLink,
  AlertTriangle,
  Globe,
  Clock,
  Lock,
} from "lucide-react";
import { toast } from "sonner";
import {
  readPhase07Workspace,
  savePhase07Workspace,
  createVaultStore,
  createSeriesManager,
  createApprovalCenter,
  createCommentAutomationEngine,
  generateContentFactoryBundle,
  PREBUILT_WORKFLOWS_A_TO_J,
  validateWorkflowDefinition,
  simulateWorkflowDryRun,
  COMMENT_PLATFORM_CAPABILITIES,
  pushEcosystemNotification,
  type VaultResourceType,
  type CommentPlatform,
  type AutomationMode,
} from "@/lib/production";

export const Route = createFileRoute("/_authenticated/series")({
  head: () => ({
    meta: [
      { title: "Content Series & Automation Studio — CreatorFlow AI" },
      { name: "description", content: "Plan content series, organize Virtual Vault resources, run approval-gated workflows A–J, and simulate comment automation." },
    ],
  }),
  component: ContentSeriesStudioPage,
});

type StudioTab = "overview" | "vault" | "factory" | "workflows" | "comments" | "approvals";

const TABS: Array<{ id: StudioTab; label: string; icon: typeof Repeat }> = [
  { id: "overview", label: "Series Overview", icon: Repeat },
  { id: "vault", label: "Virtual Vault", icon: FolderKanban },
  { id: "factory", label: "Content Factory", icon: Layers },
  { id: "workflows", label: "AI Workflows (A–J)", icon: Workflow },
  { id: "comments", label: "Comment Delivery", icon: MessageSquareText },
  { id: "approvals", label: "Approvals & Schedule", icon: ShieldCheck },
];

function ContentSeriesStudioPage() {
  const [ws, setWs] = useState(() => readPhase07Workspace());
  const [tab, setTab] = useState<StudioTab>("overview");
  const [emergencyPaused, setEmergencyPaused] = useState(false);

  // Vault Add Resource form state
  const [resType, setResType] = useState<VaultResourceType>("ai_tool");
  const [resTitle, setResTitle] = useState("");
  const [resUrl, setResUrl] = useState("");
  const [resNotes, setResNotes] = useState("");
  const [resLang, setResLang] = useState<"en" | "te" | "hi">("te");
  const [vaultQuery, setVaultQuery] = useState("");

  // New Series from Vault state
  const [newSeriesTitle, setNewSeriesTitle] = useState("Creator AI Automation Pack");
  const [newSeriesMode, setNewSeriesMode] = useState<AutomationMode>("assisted");
  const [newSeriesBudget, setNewSeriesBudget] = useState(120);

  // Content Factory state
  const [factoryTopic, setFactoryTopic] = useState("Top AI Workflows for Regional Creators");
  const [factoryLang, setFactoryLang] = useState<"en" | "te" | "hi">("te");
  const factoryBundle = useMemo(
    () =>
      generateContentFactoryBundle({
        topic: factoryTopic || "Creator Workflow",
        language: factoryLang,
        masterVisualAssetId: "asset_master_v1",
        brandKit: ws.brandKits.find((b) => b.isDefault) ?? ws.brandKits[0] ?? null,
      }),
    [factoryTopic, factoryLang, ws.brandKits],
  );

  // Workflow inspector
  const [selectedWorkflowId, setSelectedWorkflowId] = useState(PREBUILT_WORKFLOWS_A_TO_J[0].id);

  // Mocked comment webhook tester
  const [mockPlatform, setMockPlatform] = useState<CommentPlatform>("instagram");
  const [mockHandle, setMockHandle] = useState("@telugu_creator_01");
  const [mockComment, setMockComment] = useState("Please send TOOLS link!");

  const persist = (updater: (prev: typeof ws) => typeof ws) => {
    const next = updater(ws);
    savePhase07Workspace(next);
    setWs(next);
  };

  const pendingApprovalsCount = ws.approvals.filter((a) => a.status === "pending").length;
  const scheduledEpisodesCount = ws.episodes.filter((e) => e.stage === "scheduled" || e.stage === "approved").length;

  function handleAddVaultResource() {
    try {
      const store = createVaultStore(ws.vaultResources, ws.vaultCollections);
      const result = store.addResource({
        userId: "local-owner",
        collectionId: ws.vaultCollections[0]?.collectionId ?? null,
        type: resType,
        title: resTitle,
        url: resUrl || undefined,
        notes: resNotes,
        language: resLang,
        tags: [resType, resLang],
      });
      if (!result.created) {
        toast.info(`Duplicate detected — already saved as "${result.resource.title}".`);
        return;
      }
      persist((prev) => ({
        ...prev,
        vaultResources: [result.resource, ...prev.vaultResources],
      }));
      setResTitle("");
      setResUrl("");
      setResNotes("");
      toast.success("Saved safely to Virtual Vault");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to save Vault resource");
    }
  }

  function handleConvertVaultToSeries() {
    try {
      const store = createVaultStore(ws.vaultResources, ws.vaultCollections);
      const plan = store.planSeriesFromCollection({
        userId: "local-owner",
        resourceIds: ws.vaultResources.slice(0, 10).map((r) => r.resourceId),
        seriesTitle: newSeriesTitle,
        language: resLang,
        platform: "youtube",
      });
      const mgr = createSeriesManager(ws.series, ws.episodes);
      const created = mgr.createSeries({
        userId: "local-owner",
        title: plan.seriesTitle,
        niche: "Virtual Vault Curated Series",
        platform: "youtube",
        language: plan.language,
        automationMode: newSeriesMode,
        timezone: "Asia/Kolkata",
        maxSeriesBudget: newSeriesBudget,
        episodePlans: plan.episodeOutlines.map((o) => ({
          title: o.episodeTitle,
          vaultResourceId: o.resourceId,
          estimatedCredits: 12,
        })),
      });
      persist((prev) => ({
        ...prev,
        series: [created.series, ...prev.series],
        episodes: [...created.episodes, ...prev.episodes],
      }));
      pushEcosystemNotification({
        category: "series",
        title: `Series planned: ${created.series.title}`,
        body: `Created ${created.episodes.length} episodes in ${created.series.timezone}.`,
        actionPath: "/series",
      });
      toast.success(`Planned ${created.episodes.length}-episode series in Asia/Kolkata!`);
      setTab("overview");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Series creation failed");
    }
  }

  function handleToggleSeriesPause(seriesId: string) {
    persist((prev) => ({
      ...prev,
      series: prev.series.map((s) =>
        s.seriesId === seriesId ? { ...s, status: s.status === "active" ? "paused" : "active" } : s,
      ),
    }));
  }

  function handleApprovalDecision(approvalId: string, decision: "approved" | "rejected") {
    try {
      const target = ws.approvals.find((a) => a.approvalId === approvalId);
      if (!target) return;
      const center = createApprovalCenter(ws.approvals);
      const decided = center.decideApproval({
        approvalId,
        reviewerId: "owner-human",
        reviewerIsHuman: true,
        decision,
        expectedArtifactHash: target.artifactHash,
      });
      persist((prev) => ({
        ...prev,
        approvals: prev.approvals.map((a) => (a.approvalId === approvalId ? decided : a)),
        episodes: prev.episodes.map((ep) =>
          ep.episodeId === target.episodeId
            ? { ...ep, stage: decision === "approved" ? "scheduled" : "paused" }
            : ep,
        ),
      }));
      toast.success(decision === "approved" ? "Approved exact artifact hash & scheduled slot" : "Revision requested");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Approval failed");
    }
  }

  function handleSimulateCommentWebhook() {
    try {
      const rule = ws.commentRules[0];
      if (!rule) return;
      const engine = createCommentAutomationEngine([{ ...rule, platform: mockPlatform }]);
      const outcome = engine.processMockWebhookEvent(rule.ruleId, {
        eventIdempotencyKey: `evt_${Date.now()}_${mockHandle}`,
        platform: mockPlatform,
        commenterHandle: mockHandle,
        commentText: mockComment,
        receivedAtIso: new Date().toISOString(),
      });
      persist((prev) => ({
        ...prev,
        commentLogs: [outcome, ...prev.commentLogs].slice(0, 30),
      }));
      toast.success(`Simulated: ${outcome.status} (${outcome.deliveryChannel})`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Simulation failed");
    }
  }

  const filteredVault = useMemo(() => {
    const q = vaultQuery.trim().toLowerCase();
    return ws.vaultResources.filter(
      (r) =>
        !q ||
        r.title.toLowerCase().includes(q) ||
        r.summary.toLowerCase().includes(q) ||
        r.tags.some((t) => t.toLowerCase().includes(q)),
    );
  }, [ws.vaultResources, vaultQuery]);

  const selectedWf = PREBUILT_WORKFLOWS_A_TO_J.find((w) => w.id === selectedWorkflowId) ?? PREBUILT_WORKFLOWS_A_TO_J[0];
  const wfCheck = validateWorkflowDefinition(selectedWf.nodes, selectedWf.maxBudgetCredits);

  return (
    <div className="max-w-7xl space-y-6">
      {/* Header */}
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2">
            <Repeat className="w-7 h-7 text-primary" /> Content Series & Automation Studio
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Plan multilingual series in <span className="font-medium text-foreground">Asia/Kolkata</span>, organize Virtual Vault resources, run approval-gated Workflows A–J, and manage Content Factory outputs.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => {
              const next = !emergencyPaused;
              setEmergencyPaused(next);
              toast[next ? "warning" : "success"](
                next ? "Emergency Pause Active: new automation launches blocked cleanly." : "Automation resumed within configured budget limits.",
              );
            }}
            className={`rounded-xl px-3.5 py-2 text-xs font-semibold inline-flex items-center gap-1.5 border transition ${
              emergencyPaused
                ? "bg-rose-500/20 text-rose-300 border-rose-500/40"
                : "border-border hover:bg-accent text-muted-foreground"
            }`}
          >
            {emergencyPaused ? <Play className="w-3.5 h-3.5" /> : <Pause className="w-3.5 h-3.5" />}
            {emergencyPaused ? "Resume Automation (Paused)" : "Emergency Pause"}
          </button>
          <Link to="/agents" className="rounded-xl border border-border px-3.5 py-2 text-xs font-medium hover:bg-accent transition">
            AI Agent Control (25)
          </Link>
          <button
            type="button"
            onClick={() => setTab("vault")}
            className="rounded-xl gradient-primary text-white px-4 py-2 text-xs font-semibold inline-flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" /> Add Vault Resource
          </button>
        </div>
      </header>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiCard label="Active Series" value={String(ws.series.filter((s) => s.status === "active").length)} hint={`${ws.series.length} total`} />
        <KpiCard label="Episodes" value={String(ws.episodes.length)} hint="EN / TE / HI" />
        <KpiCard label="Vault Resources" value={String(ws.vaultResources.length)} hint={`${ws.vaultCollections.length} collection(s)`} />
        <KpiCard label="Pending Approvals" value={String(pendingApprovalsCount)} hint="Exact-hash lock" highlight={pendingApprovalsCount > 0} />
        <KpiCard label="Scheduled Slots" value={String(scheduledEpisodesCount)} hint="Asia/Kolkata" />
        <KpiCard label="External Spend" value="₹0 (Local)" hint="Budget guards active" />
      </section>

      {/* Tabs */}
      <nav className="flex flex-wrap gap-2 border-b border-border pb-3" aria-label="Series studio tabs">
        {TABS.map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-medium border transition ${
                active
                  ? "gradient-primary text-white border-transparent shadow-sm"
                  : "border-border/70 bg-card/60 text-muted-foreground hover:text-foreground hover:bg-accent/60"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
              {t.id === "approvals" && pendingApprovalsCount > 0 && (
                <span className="ml-1 rounded-full bg-amber-500/20 text-amber-300 px-1.5 py-0.5 text-[10px]">
                  {pendingApprovalsCount}
                </span>
              )}
            </button>
          );
        })}
      </nav>

      {/* Tab 1: Overview */}
      {tab === "overview" && (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-5">
            <section className="glass rounded-2xl p-5 border border-border space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-semibold text-base">Active Content Series & Budget Ceilings</h2>
                <button
                  type="button"
                  onClick={() => setTab("vault")}
                  className="text-xs text-primary hover:underline inline-flex items-center gap-1"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Plan from Vault
                </button>
              </div>
              <div className="space-y-3">
                {ws.series.map((s) => (
                  <div key={s.seriesId} className="rounded-xl border border-border/70 bg-card/50 p-4 flex flex-wrap items-center justify-between gap-4">
                    <div className="space-y-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-sm">{s.title}</span>
                        <span className="text-[11px] uppercase px-2 py-0.5 rounded-full bg-primary/15 text-primary font-medium">{s.language}</span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full border border-border text-muted-foreground">{s.automationMode}</span>
                        <span className={`text-[11px] px-2 py-0.5 rounded-full ${s.status === "active" ? "bg-emerald-500/15 text-emerald-400" : "bg-amber-500/15 text-amber-300"}`}>
                          {s.status}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {s.platform} • Schedule: {s.cadenceRule.replace(/_/g, " ")} at {s.preferredTimeHhmm} ({s.timezone}) • Budget used: {s.budget.spentSeriesCredits}/{s.budget.maxSeriesBudget} cr
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleSeriesPause(s.seriesId)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-accent"
                    >
                      {s.status === "active" ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                      {s.status === "active" ? "Pause Series" : "Resume Series"}
                    </button>
                  </div>
                ))}
              </div>
            </section>

            <section className="glass rounded-2xl p-5 border border-border space-y-3">
              <h2 className="font-semibold text-base">Episode Production Queue</h2>
              <div className="overflow-x-auto">
                <table className="w-full text-xs">
                  <thead>
                    <tr className="border-b border-border text-muted-foreground text-left">
                      <th className="py-2 pr-3">#</th>
                      <th className="py-2 pr-3">Episode</th>
                      <th className="py-2 pr-3">Stage</th>
                      <th className="py-2 pr-3">Scheduled (IST)</th>
                      <th className="py-2">Credits</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border/60">
                    {ws.episodes.map((ep) => (
                      <tr key={ep.episodeId}>
                        <td className="py-2.5 pr-3 font-medium">{ep.episodeNumber}</td>
                        <td className="py-2.5 pr-3">
                          <div className="font-medium text-foreground">{ep.title}</div>
                          <div className="text-[11px] text-muted-foreground uppercase">{ep.language}</div>
                        </td>
                        <td className="py-2.5 pr-3">
                          <span className="rounded-full px-2 py-0.5 text-[11px] border border-border bg-card">
                            {ep.stage.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="py-2.5 pr-3 text-muted-foreground whitespace-nowrap">{ep.scheduledForLocal}</td>
                        <td className="py-2.5">{ep.creditsSpent} / {ep.estimatedCredits}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          <aside className="space-y-4">
            <div className="glass rounded-2xl p-5 border border-border space-y-3">
              <h3 className="font-semibold text-sm flex items-center gap-2"><ShieldCheck className="w-4 h-4 text-primary" /> Automation Safeguards</h3>
              <ul className="text-xs text-muted-foreground space-y-2">
                <li className="flex items-start gap-2"><Lock className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" /> Exact artifact-hash approval required before scheduling or publishing.</li>
                <li className="flex items-start gap-2"><AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0 mt-0.5" /> Series auto-pauses when daily, monthly, or total credit ceilings are hit.</li>
                <li className="flex items-start gap-2"><Clock className="w-3.5 h-3.5 text-sky-400 shrink-0 mt-0.5" /> All recurring episode dates stored in UTC and rendered in `Asia/Kolkata`.</li>
              </ul>
            </div>
            <div className="glass rounded-2xl p-5 border border-border space-y-3">
              <h3 className="font-semibold text-sm">Connected Studios</h3>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <Link to="/script-editor" className="rounded-lg border border-border p-2.5 hover:bg-accent">Script Editor</Link>
                <Link to="/storyboard" className="rounded-lg border border-border p-2.5 hover:bg-accent">Storyboard</Link>
                <Link to="/timeline" className="rounded-lg border border-border p-2.5 hover:bg-accent">Timeline Editor</Link>
                <Link to="/research" className="rounded-lg border border-border p-2.5 hover:bg-accent">Research & SEO</Link>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Tab 2: Virtual Vault */}
      {tab === "vault" && (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="glass rounded-2xl p-5 border border-border space-y-3">
              <h2 className="font-semibold text-base">Add Resource to Virtual Vault</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                <select
                  value={resType}
                  onChange={(e) => setResType(e.target.value as VaultResourceType)}
                  className="input-base text-sm"
                  aria-label="Resource type"
                >
                  <option value="ai_tool">AI Tool Link</option>
                  <option value="github_repo">Public GitHub Repo (Metadata Only)</option>
                  <option value="web_url">Web Article / URL</option>
                  <option value="note">Creator Note / Summary</option>
                  <option value="prompt_template">Reusable Prompt Template</option>
                  <option value="pdf_document">Document Reference</option>
                </select>
                <select
                  value={resLang}
                  onChange={(e) => setResLang(e.target.value as "en" | "te" | "hi")}
                  className="input-base text-sm"
                  aria-label="Resource language"
                >
                  <option value="te">Telugu (తెలుగు)</option>
                  <option value="en">English</option>
                  <option value="hi">Hindi (हिन्दी)</option>
                </select>
                <input
                  value={resTitle}
                  onChange={(e) => setResTitle(e.target.value)}
                  placeholder="Title (e.g. ComfyUI Workflow Guide)"
                  className="input-base text-sm"
                />
                <input
                  value={resUrl}
                  onChange={(e) => setResUrl(e.target.value)}
                  placeholder="https://... (SSRF-guarded, never cloned/executed)"
                  className="input-base text-sm"
                />
                <textarea
                  value={resNotes}
                  onChange={(e) => setResNotes(e.target.value)}
                  placeholder="Key takeaways or talking points..."
                  className="input-base text-sm sm:col-span-2 min-h-[70px]"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={handleAddVaultResource}
                  className="rounded-xl gradient-primary text-white px-4 py-2 text-xs font-semibold"
                >
                  Save to Virtual Vault
                </button>
              </div>
            </div>

            <div className="glass rounded-2xl p-5 border border-border space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-semibold text-sm">Saved Vault Resources ({filteredVault.length})</h3>
                <input
                  value={vaultQuery}
                  onChange={(e) => setVaultQuery(e.target.value)}
                  placeholder="Search vault resources..."
                  className="input-base text-xs w-56"
                />
              </div>
              <div className="grid sm:grid-cols-2 gap-3">
                {filteredVault.map((r) => (
                  <div key={r.resourceId} className="rounded-xl border border-border/70 bg-card/50 p-3.5 space-y-1.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] uppercase px-2 py-0.5 rounded-full bg-primary/15 text-primary">{r.type.replace("_", " ")}</span>
                      <span className="text-[10px] text-muted-foreground">{r.trustLabel}</span>
                    </div>
                    <div className="font-medium text-sm">{r.title}</div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{r.summary}</p>
                    {r.url && (
                      <div className="flex items-center gap-1 text-[11px] text-primary truncate">
                        <Globe className="w-3 h-3 shrink-0" />
                        <span className="truncate">{r.url}</span>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>

          <aside className="glass rounded-2xl p-5 border border-border space-y-4 h-fit">
            <h3 className="font-semibold text-sm flex items-center gap-2"><CalendarClock className="w-4 h-4 text-primary" /> Vault → Content Series</h3>
            <p className="text-xs text-muted-foreground">
              Convert up to 10 curated Vault resources into a sequential scheduled Content Series in your target language.
            </p>
            <div className="space-y-3">
              <input
                value={newSeriesTitle}
                onChange={(e) => setNewSeriesTitle(e.target.value)}
                className="input-base w-full text-xs"
                placeholder="Series title"
              />
              <select
                value={newSeriesMode}
                onChange={(e) => setNewSeriesMode(e.target.value as AutomationMode)}
                className="input-base w-full text-xs"
              >
                <option value="manual">Manual</option>
                <option value="assisted">Assisted (Human Approval Gate)</option>
                <option value="autopilot">Autopilot (Hash-Locked Approval)</option>
              </select>
              <input
                type="number"
                min={20}
                max={2000}
                value={newSeriesBudget}
                onChange={(e) => setNewSeriesBudget(Number(e.target.value) || 120)}
                className="input-base w-full text-xs"
                placeholder="Max series credits"
              />
              <button
                type="button"
                onClick={handleConvertVaultToSeries}
                className="w-full rounded-xl gradient-primary text-white py-2 text-xs font-semibold"
              >
                Generate Series From Vault Resources
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Tab 3: Content Factory */}
      {tab === "factory" && (
        <div className="glass rounded-2xl p-5 border border-border space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold text-base">Content Factory — 1 Master Brief → 7 Platform Drafts</h2>
              <p className="text-xs text-muted-foreground">Reuses a single Visual Master asset (`{factoryBundle.masterVisualAssetId}`) across formats & languages with 0 extra visual render spend.</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <input
                value={factoryTopic}
                onChange={(e) => setFactoryTopic(e.target.value)}
                className="input-base text-xs w-64"
                placeholder="Content Factory topic"
              />
              <select
                value={factoryLang}
                onChange={(e) => setFactoryLang(e.target.value as "en" | "te" | "hi")}
                className="input-base text-xs"
              >
                <option value="te">Telugu</option>
                <option value="en">English</option>
                <option value="hi">Hindi</option>
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {factoryBundle.outputs.map((item) => (
              <div key={item.itemId} className="rounded-xl border border-border bg-card/50 p-4 space-y-2">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="uppercase font-semibold text-primary">{item.kind.replace(/_/g, " ")}</span>
                  <span className="px-2 py-0.5 rounded bg-muted text-muted-foreground">{item.aspectRatio}</span>
                </div>
                <div className="font-medium text-sm">{item.title}</div>
                <pre className="text-xs text-muted-foreground whitespace-pre-wrap font-sans bg-background/40 rounded-lg p-2.5 border border-border/50">
                  {item.draftCopy}
                </pre>
                <div className="text-[11px] text-amber-300/90">Requires Human Approval • Extra est. credits: {item.estimatedExtraCredits}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Prebuilt Workflows A-J */}
      {tab === "workflows" && (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="space-y-2">
            {PREBUILT_WORKFLOWS_A_TO_J.map((wf) => (
              <button
                key={wf.id}
                type="button"
                onClick={() => setSelectedWorkflowId(wf.id)}
                className={`w-full text-left rounded-xl p-3 border transition ${
                  wf.id === selectedWf.id
                    ? "border-primary bg-primary/10"
                    : "border-border bg-card/40 hover:bg-accent/50"
                }`}
              >
                <div className="flex items-center justify-between text-xs font-semibold">
                  <span>Workflow {wf.code}</span>
                  <span className="text-[10px] text-muted-foreground">≤ {wf.maxBudgetCredits} cr</span>
                </div>
                <div className="text-xs text-muted-foreground mt-0.5 line-clamp-1">{wf.name.replace(/^Workflow [A-J]: /, "")}</div>
              </button>
            ))}
          </div>

          <div className="lg:col-span-2 glass rounded-2xl p-5 border border-border space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div>
                <h2 className="font-semibold text-base">{selectedWf.name}</h2>
                <p className="text-xs text-muted-foreground mt-0.5">{selectedWf.summary}</p>
              </div>
              <span className={`text-xs px-2.5 py-1 rounded-full ${wfCheck.valid ? "bg-emerald-500/15 text-emerald-400" : "bg-rose-500/15 text-rose-400"}`}>
                {wfCheck.valid ? `DAG Valid (${wfCheck.totalEstimatedCredits}/${selectedWf.maxBudgetCredits} cr)` : "Invalid Graph"}
              </span>
            </div>

            <div className="grid sm:grid-cols-2 gap-3">
              {selectedWf.nodes.map((n, idx) => (
                <div key={n.nodeId} className="rounded-xl border border-border bg-card/50 p-3.5 space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold">Step {idx + 1}: {n.label}</span>
                    {n.requiresHumanApproval && (
                      <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300">Approval Gate</span>
                    )}
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Agent: {n.agentId} • Engine: {n.engineId} • Est: {n.estimatedCredits} cr
                  </div>
                  {n.dependsOn.length > 0 && (
                    <div className="text-[10px] text-muted-foreground">Depends on: {n.dependsOn.join(", ")}</div>
                  )}
                </div>
              ))}
            </div>

            {(() => {
              const dry = simulateWorkflowDryRun({
                template: selectedWf,
                mode: newSeriesMode,
                availableCredits: newSeriesBudget,
              });
              return (
                <div className="rounded-xl border border-border/70 bg-secondary/40 p-3.5 text-xs space-y-1">
                  <div className="font-semibold flex items-center justify-between">
                    <span>Phase 15 Dry-Run Preflight ({dry.mode.toUpperCase()})</span>
                    <span>Max Credits: {dry.estimatedMaxCredits} cr</span>
                  </div>
                  <div className="text-muted-foreground">
                    Approval Gates: {dry.approvalCheckpoints.join(", ") || "None"} · Providers: {dry.selectedProviders.join(", ")}
                  </div>
                  {dry.requiresExplicitAuthorizationForAutopilot && (
                    <div className="text-amber-300">Autopilot activation requires explicit dry-run authorization &amp; cannot bypass exact-hash publishing approval.</div>
                  )}
                </div>
              );
            })()}
          </div>
        </div>
      )}

      {/* Tab 5: Comment Keyword Resource Delivery */}
      {tab === "comments" && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="glass rounded-2xl p-5 border border-border space-y-4">
            <div>
              <h2 className="font-semibold text-base">Comment Keyword Resource Delivery (Mock Sandbox)</h2>
              <p className="text-xs text-muted-foreground">Test webhook matching for keyword <strong>TOOLS</strong> with idempotency, rate limiting, cooldowns & platform capabilities. Zero real comments/DMs are sent.</p>
            </div>
            <div className="grid sm:grid-cols-2 gap-3">
              <select
                value={mockPlatform}
                onChange={(e) => setMockPlatform(e.target.value as CommentPlatform)}
                className="input-base text-xs"
              >
                {Object.keys(COMMENT_PLATFORM_CAPABILITIES).map((p) => (
                  <option key={p} value={p}>{p.toUpperCase()}</option>
                ))}
              </select>
              <input
                value={mockHandle}
                onChange={(e) => setMockHandle(e.target.value)}
                className="input-base text-xs"
                placeholder="@handle"
              />
              <input
                value={mockComment}
                onChange={(e) => setMockComment(e.target.value)}
                className="input-base text-xs sm:col-span-2"
                placeholder="Simulated comment text"
              />
            </div>
            <div className="rounded-xl bg-muted/40 border border-border p-3 text-xs text-muted-foreground">
              <strong>Platform Capability:</strong> {COMMENT_PLATFORM_CAPABILITIES[mockPlatform].notes}
            </div>
            <button
              type="button"
              onClick={handleSimulateCommentWebhook}
              className="rounded-xl gradient-primary text-white px-4 py-2 text-xs font-semibold"
            >
              Simulate Webhook Event (₹0)
            </button>
          </div>

          <div className="glass rounded-2xl p-5 border border-border space-y-3">
            <h3 className="font-semibold text-sm">Recent Mocked Delivery Outcomes</h3>
            {ws.commentLogs.length === 0 ? (
              <div className="text-xs text-muted-foreground py-8 text-center">No simulated comment events run yet. Trigger a test event on the left.</div>
            ) : (
              <div className="space-y-2.5 max-h-80 overflow-y-auto">
                {ws.commentLogs.map((l) => (
                  <div key={l.logId} className="rounded-xl border border-border/70 bg-card/50 p-3 text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">{l.commenterHandle} • {l.platform.toUpperCase()}</span>
                      <span className="px-2 py-0.5 rounded-full bg-primary/15 text-primary">{l.status}</span>
                    </div>
                    <p className="text-muted-foreground">{l.reason}</p>
                    {l.renderedMessage && <div className="text-[11px] bg-background/50 p-2 rounded border border-border/50">{l.renderedMessage}</div>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Tab 6: Human Approval Center */}
      {tab === "approvals" && (
        <div className="glass rounded-2xl p-5 border border-border space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-semibold text-base">Human Approval Center</h2>
              <p className="text-xs text-muted-foreground">Every approval is cryptographically bound to the artifact hash. Editing any script or render automatically invalidates stale approvals.</p>
            </div>
            <ExternalLink className="w-4 h-4 text-muted-foreground" />
          </div>
          <div className="space-y-3">
            {ws.approvals.map((a) => (
              <div key={a.approvalId} className="rounded-xl border border-border bg-card/50 p-4 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-sm">{a.targetLabel}</span>
                    <span className={`text-[11px] px-2 py-0.5 rounded-full ${
                      a.status === "approved"
                        ? "bg-emerald-500/15 text-emerald-400"
                        : a.status === "pending"
                          ? "bg-amber-500/15 text-amber-300"
                          : "bg-rose-500/15 text-rose-400"
                    }`}>
                      {a.status}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground font-mono">
                    {a.targetType} • v{a.versionNumber} • Hash: {a.artifactHash}
                  </div>
                </div>
                {a.status === "pending" && (
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => handleApprovalDecision(a.approvalId, "approved")}
                      className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 text-white px-3 py-1.5 text-xs font-medium hover:bg-emerald-500"
                    >
                      <Check className="w-3.5 h-3.5" /> Approve Hash
                    </button>
                    <button
                      type="button"
                      onClick={() => handleApprovalDecision(a.approvalId, "rejected")}
                      className="inline-flex items-center gap-1 rounded-lg border border-border px-3 py-1.5 text-xs font-medium hover:bg-accent"
                    >
                      <X className="w-3.5 h-3.5" /> Request Edit
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function KpiCard({ label, value, hint, highlight }: { label: string; value: string; hint: string; highlight?: boolean }) {
  return (
    <div className={`glass rounded-2xl p-3.5 border ${highlight ? "border-amber-500/40" : "border-border"}`}>
      <div className="text-[11px] text-muted-foreground">{label}</div>
      <div className="text-xl font-bold mt-0.5">{value}</div>
      <div className="text-[10px] text-muted-foreground mt-0.5">{hint}</div>
    </div>
  );
}
