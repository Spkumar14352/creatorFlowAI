import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertTriangle,
  Bookmark,
  Bot,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  FileText,
  FolderKanban,
  History,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  Loader2,
  MessageSquare,
  Paperclip,
  Plus,
  RefreshCw,
  Save,
  Search,
  Send,
  Sparkles,
  Trash2,
  Video,
  X,
  Zap,
} from "lucide-react";
import { useAccess } from "@/lib/access";
import { usePlanAccess } from "@/lib/use-plan-access";
import {
  FLOW_WRITER_MODELS,
  generateMockProductionPlan,
  type FlowWriterProviderId,
  type ProductionPlan,
} from "@/lib/engines/flow-writer";
import {
  createProjectDraft,
  listWorkspaceProjects,
  type WorkspaceProject,
} from "@/lib/project-workspace";
import { PROJECT_STATUS_BADGE, PROJECT_TYPE_LABEL } from "@/lib/project-status";
import { MockDataBadge } from "@/components/studio/page-primitives";
import { createStandardVideoWorkflow } from "@/lib/production";

export const Route = createFileRoute("/_authenticated/assistant")({
  validateSearch: (s: Record<string, unknown>): { prompt?: string; projectId?: string } => ({
    ...(typeof s.prompt === "string" && s.prompt.trim() ? { prompt: s.prompt } : {}),
    ...(typeof s.projectId === "string" && s.projectId.trim() ? { projectId: s.projectId } : {}),
  }),
  component: AiAssistantPage,
});

type AssistantTab = "chat" | "plans" | "ideas" | "history" | "prompts";

type ChatAttachment = { id: string; name: string; sizeKb: number };

type ChatMessage = {
  id: string;
  role: "user" | "assistant";
  text: string;
  createdAt: string;
  attachments?: ChatAttachment[];
  plan?: ProductionPlan;
  savedProjectId?: string;
  error?: string;
};

type Conversation = {
  id: string;
  title: string;
  updatedAt: string;
  projectContextId?: string | null;
  messages: ChatMessage[];
};

const SUGGESTED_PROMPTS = [
  {
    label: "10-min Tech Documentary on AI Tools",
    prompt: "Create a 10-minute documentary-style YouTube video on Top AI Tools for Creators in English with storyboard and SEO.",
    lang: "English",
    icon: Video,
  },
  {
    label: "తెలుగు AI Shortcuts Video Plan",
    prompt: "తెలుగులో క్రియేటర్స్ కోసం Top 5 AI Shortcuts గురించి 8 నిమిషాల YouTube వీడియో ప్లాన్ తయారు చేయండి.",
    lang: "Telugu",
    icon: Sparkles,
  },
  {
    label: "हिंदी Productivity Reel Series",
    prompt: "हिंदी में क्रिएटर्स के लिए 45 सेकंड की Instagram Reel स्क्रिप्ट और प्रोडक्शन प्लान बनाएं।",
    lang: "Hindi",
    icon: Lightbulb,
  },
  {
    label: "Instagram Carousel on GitHub Repos",
    prompt: "Create a 7-slide Instagram carousel showcasing useful open-source GitHub repositories for creators.",
    lang: "English",
    icon: Layers,
  },
];

const SAVED_PROMPTS_DEFAULT = [
  "Turn a blog article into an 8-minute YouTube explainer with chapter hooks",
  "Generate 3 Telugu Shorts ideas with high-retention opening lines",
  "Plan a Hindi product promo video with clear CTA and thumbnail concepts",
];

const CONV_STORAGE_KEY = "cf:assistant:conversations";

function readConversations(userId: string): Conversation[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(`${CONV_STORAGE_KEY}:${userId}`);
    return raw ? (JSON.parse(raw) as Conversation[]) : [];
  } catch {
    return [];
  }
}

function writeConversations(userId: string, convs: Conversation[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(`${CONV_STORAGE_KEY}:${userId}`, JSON.stringify(convs.slice(0, 30)));
  } catch {
    /* ignore */
  }
}

function makeWelcomeConversation(): Conversation {
  return {
    id: `conv_${Date.now().toString(36)}`,
    title: "New Production Chat",
    updatedAt: new Date().toISOString(),
    projectContextId: null,
    messages: [
      {
        id: "msg_welcome",
        role: "assistant",
        text: "Welcome to CreatorFlowAI Assistant! Describe an idea in English, Telugu (తెలుగు), or Hindi (हिन्दी), and I'll prepare a structured production plan, script hook, and credit estimate using Mock FlowWriter (₹0 spend).",
        createdAt: new Date().toISOString(),
      },
    ],
  };
}

function AiAssistantPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: access } = useAccess();
  const { canPath } = usePlanAccess();
  const userId = access?.userId ?? "anon";
  const fileRef = useRef<HTMLInputElement | null>(null);

  const [tab, setTab] = useState<AssistantTab>("chat");
  const [conversations, setConversations] = useState<Conversation[]>(() => [makeWelcomeConversation()]);
  const [activeConvId, setActiveConvId] = useState<string>(() => conversations[0]?.id ?? "");
  const [convSearch, setConvSearch] = useState("");
  const [hydratedForUser, setHydratedForUser] = useState<string | null>(null);

  const [input, setInput] = useState(search.prompt ?? "");
  const [language, setLanguage] = useState<string>("auto");
  const [modelId, setModelId] = useState<FlowWriterProviderId>("flowwriter-mock");
  const [projectContextId, setProjectContextId] = useState<string>(search.projectId ?? "");
  const [attachments, setAttachments] = useState<ChatAttachment[]>([]);
  const [sending, setSending] = useState(false);
  const [savingDraftId, setSavingDraftId] = useState<string | null>(null);
  const [editingPlanMsgId, setEditingPlanMsgId] = useState<string | null>(null);
  const [editTitle, setEditTitle] = useState("");
  const [editLang, setEditLang] = useState("English");
  const [lastFailedPrompt, setLastFailedPrompt] = useState<string | null>(null);
  const [savedPrompts, setSavedPrompts] = useState<string[]>(SAVED_PROMPTS_DEFAULT);

  const projectsQ = useQuery({
    queryKey: ["workspace-projects", access?.userId],
    enabled: !!access?.userId,
    queryFn: () => listWorkspaceProjects(access!.userId),
  });

  // Load persisted conversations once userId resolves
  useEffect(() => {
    if (!access?.userId || hydratedForUser === access.userId) return;
    const stored = readConversations(access.userId);
    if (stored.length > 0) {
      setConversations(stored);
      setActiveConvId(stored[0].id);
    } else {
      const fresh = makeWelcomeConversation();
      setConversations([fresh]);
      setActiveConvId(fresh.id);
    }
    setHydratedForUser(access.userId);
  }, [access?.userId, hydratedForUser]);

  // Persist changes
  useEffect(() => {
    if (access?.userId && hydratedForUser === access.userId) {
      writeConversations(access.userId, conversations);
    }
  }, [conversations, access?.userId, hydratedForUser]);

  const activeConv = useMemo(
    () => conversations.find((c) => c.id === activeConvId) ?? conversations[0],
    [conversations, activeConvId],
  );

  const linkedProject: WorkspaceProject | null = useMemo(
    () => (projectsQ.data ?? []).find((p) => p.id === (projectContextId || activeConv?.projectContextId)) ?? null,
    [projectsQ.data, projectContextId, activeConv?.projectContextId],
  );

  const activePlan: ProductionPlan | null = useMemo(() => {
    const msgs = activeConv?.messages ?? [];
    for (let i = msgs.length - 1; i >= 0; i--) {
      if (msgs[i].plan) return msgs[i].plan!;
    }
    return null;
  }, [activeConv]);

  const allPlans = useMemo(() => {
    const list: Array<{ convId: string; msgId: string; plan: ProductionPlan }> = [];
    for (const c of conversations) {
      for (const m of c.messages) {
        if (m.plan) list.push({ convId: c.id, msgId: m.id, plan: m.plan });
      }
    }
    return list;
  }, [conversations]);

  const filteredConvs = useMemo(() => {
    const q = convSearch.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter(
      (c) =>
        c.title.toLowerCase().includes(q) ||
        c.messages.some((m) => m.text.toLowerCase().includes(q)),
    );
  }, [conversations, convSearch]);

  function startNewChat() {
    const fresh = makeWelcomeConversation();
    setConversations((prev) => [fresh, ...prev]);
    setActiveConvId(fresh.id);
    setTab("chat");
  }

  function deleteConversation(id: string) {
    setConversations((prev) => {
      const remaining = prev.filter((c) => c.id !== id);
      if (remaining.length === 0) {
        const fresh = makeWelcomeConversation();
        setActiveConvId(fresh.id);
        return [fresh];
      }
      if (activeConvId === id) setActiveConvId(remaining[0].id);
      return remaining;
    });
  }

  function handleAttachFiles(files: FileList | null) {
    if (!files?.length) return;
    const next: ChatAttachment[] = [];
    for (const f of Array.from(files).slice(0, 3)) {
      if (f.size > 10 * 1024 * 1024) {
        toast.error(`${f.name}: exceeds 10 MB limit.`);
        continue;
      }
      next.push({
        id: `att_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
        name: f.name,
        sizeKb: Math.max(1, Math.round(f.size / 1024)),
      });
    }
    setAttachments((prev) => [...prev, ...next].slice(0, 4));
  }

  async function sendPrompt(overrideText?: string, simulateError = false) {
    const text = (overrideText ?? input).trim();
    if (!text) return;
    if (modelId !== "flowwriter-mock") {
      toast.error("Live/local-weight models are disabled in Phase 02. Using Mock FlowWriter instead.");
      setModelId("flowwriter-mock");
    }

    const convId = activeConv.id;
    const userMsg: ChatMessage = {
      id: `u_${Date.now()}`,
      role: "user",
      text,
      createdAt: new Date().toISOString(),
      attachments: attachments.length ? attachments : undefined,
    };

    if (!overrideText) {
      setInput("");
      setAttachments([]);
    }
    setLastFailedPrompt(null);
    setTab("chat");
    setSending(true);

    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              title: c.messages.length <= 1 ? text.slice(0, 42) : c.title,
              updatedAt: new Date().toISOString(),
              projectContextId: projectContextId || c.projectContextId,
              messages: [...c.messages, userMsg],
            }
          : c,
      ),
    );

    try {
      if (simulateError) {
        throw new Error("Simulated FlowWriter timeout (mock retry test).");
      }
      const plan = await generateMockProductionPlan({
        prompt: text,
        language,
        projectTitle: linkedProject?.title,
        audience: linkedProject?.audience ?? undefined,
        style: linkedProject?.style ?? undefined,
      });

      const assistantMsg: ChatMessage = {
        id: `a_${Date.now()}`,
        role: "assistant",
        text: `I've prepared a structured ${plan.language} production plan for "${plan.title}". Review the breakdown, edit if needed, and approve to save it as a 0-credit draft project.`,
        createdAt: new Date().toISOString(),
        plan,
      };

      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId
            ? { ...c, updatedAt: new Date().toISOString(), messages: [...c.messages, assistantMsg] }
            : c,
        ),
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Assistant request failed";
      setLastFailedPrompt(text);
      const errMsg: ChatMessage = {
        id: `e_${Date.now()}`,
        role: "assistant",
        text: "Could not generate production plan.",
        error: msg,
        createdAt: new Date().toISOString(),
      };
      setConversations((prev) =>
        prev.map((c) =>
          c.id === convId ? { ...c, messages: [...c.messages, errMsg] } : c,
        ),
      );
    } finally {
      setSending(false);
    }
  }

  async function handleSavePlanAsDraft(msgId: string, plan: ProductionPlan, openEditorAfter: boolean) {
    if (!access?.userId) {
      toast.error("Please sign in to save a draft project.");
      return;
    }
    setSavingDraftId(msgId);
    try {
      const workflowPreview = createStandardVideoWorkflow({
        userId: access.userId,
        projectId: "pending",
        title: plan.title,
        productionMode: "smart_hybrid",
        qualityStrategy: "economy",
        language: plan.language === "Telugu" ? "te" : plan.language === "Hindi" ? "hi" : "en",
      });
      const created = await createProjectDraft({
        userId: access.userId,
        title: plan.title,
        topic: plan.topic,
        contentType: plan.contentType,
        audience: plan.audience,
        platform: plan.platform,
        language: plan.language,
        durationSec: plan.durationSec,
        aspectRatio: plan.aspectRatio,
        style: plan.style,
        script: plan.scriptPreview,
        status: "draft",
        metadata: {
          created_via: "screen04_assistant",
          is_mock_draft: true,
          quality_strategy: "economy",
          provider_mode: "hybrid",
          production_plan: {
            ...(plan as unknown as Record<string, unknown>),
            workflow_preview: workflowPreview as unknown as Record<string, unknown>,
          },
        },
      });

      setConversations((prev) =>
        prev.map((c) => ({
          ...c,
          messages: c.messages.map((m) =>
            m.id === msgId ? { ...m, savedProjectId: created.id } : m,
          ),
        })),
      );

      await Promise.all([
        qc.invalidateQueries({ queryKey: ["workspace-projects"] }),
        qc.invalidateQueries({ queryKey: ["dashboard-recent-projects"] }),
        qc.invalidateQueries({ queryKey: ["dashboard-counts"] }),
        qc.invalidateQueries({ queryKey: ["module-counts"] }),
      ]);

      toast.success(`Draft "${created.title}" created (0 credits charged).`);

      if (openEditorAfter) {
        void navigate({ to: "/projects/$id", params: { id: created.id } });
      } else if (canPath("/projects").allowed) {
        void navigate({ to: "/projects" });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save draft project");
    } finally {
      setSavingDraftId(null);
    }
  }

  function startEditPlan(msgId: string, plan: ProductionPlan) {
    setEditingPlanMsgId(msgId);
    setEditTitle(plan.title);
    setEditLang(plan.language);
  }

  function applyEditPlan(msgId: string) {
    setConversations((prev) =>
      prev.map((c) => ({
        ...c,
        messages: c.messages.map((m) =>
          m.id === msgId && m.plan
            ? {
                ...m,
                plan: {
                  ...m.plan,
                  title: editTitle.trim() || m.plan.title,
                  language: editLang,
                },
              }
            : m,
        ),
      })),
    );
    setEditingPlanMsgId(null);
    toast.success("Production plan updated");
  }

  return (
    <div className="space-y-5">
      {/* Header + Tabs */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl gradient-primary text-white shadow-[var(--shadow-glow)]">
            <Sparkles className="w-5 h-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                AI Assistant
              </h1>
              <MockDataBadge label="Mock FlowWriter · ₹0 Spend" />
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Your AI co-pilot for end-to-end planning in English, Telugu (తెలుగు), and Hindi (हिन्दी).
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="AI Assistant sections">
          {(
            [
              { id: "chat", label: "Chat", icon: MessageSquare },
              { id: "plans", label: `Production Plans (${allPlans.length})`, icon: Layers },
              { id: "ideas", label: "Content Ideas", icon: Lightbulb },
              { id: "history", label: "History", icon: History },
              { id: "prompts", label: "Saved Prompts", icon: Bookmark },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              type="button"
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold border transition ${
                tab === t.id
                  ? "gradient-primary text-white border-transparent shadow-[var(--shadow-glow)]"
                  : "border-border bg-card text-muted-foreground hover:text-foreground hover:bg-accent/60"
              }`}
            >
              <t.icon className="w-3.5 h-3.5" />
              <span>{t.label}</span>
            </button>
          ))}
        </div>
      </div>

      {/* 3-Column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-[260px_minmax(0,1fr)_300px] gap-5 items-start">
        {/* Left: Conversation History */}
        <aside className="glass rounded-2xl p-3.5 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Conversation History
            </h2>
            <button
              type="button"
              onClick={startNewChat}
              className="inline-flex items-center gap-1 rounded-lg gradient-primary px-2.5 py-1 text-[11px] font-semibold text-white shadow-sm hover:brightness-110 transition"
            >
              <Plus className="w-3 h-3" /> New Chat
            </button>
          </div>

          <div className="relative">
            <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              value={convSearch}
              onChange={(e) => setConvSearch(e.target.value)}
              placeholder="Search conversations…"
              aria-label="Search conversations"
              className="input-base h-8 pl-8 text-xs"
            />
          </div>

          <ul className="space-y-1 max-h-[420px] overflow-y-auto pr-0.5">
            {filteredConvs.map((c) => {
              const active = c.id === activeConv?.id;
              return (
                <li key={c.id} className="group relative flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      setActiveConvId(c.id);
                      setTab("chat");
                    }}
                    className={`flex-1 min-w-0 text-left rounded-xl px-2.5 py-2 transition border ${
                      active
                        ? "border-primary/40 bg-primary/12 text-foreground"
                        : "border-transparent hover:bg-accent/60 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    <div className="text-xs font-semibold truncate">{c.title}</div>
                    <div className="text-[10px] opacity-75 truncate">
                      {c.messages.length} msgs · {new Date(c.updatedAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                    </div>
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${c.title}`}
                    onClick={() => deleteConversation(c.id)}
                    className="opacity-0 group-hover:opacity-100 focus:opacity-100 p-1 rounded-lg text-muted-foreground hover:text-destructive transition"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        </aside>

        {/* Center: Chat / Sub-views */}
        <section className="glass rounded-2xl p-4 sm:p-5 flex flex-col gap-4 min-h-[540px]">
          {tab === "chat" && (
            <>
              <div className="flex-1 space-y-4 max-h-[560px] overflow-y-auto pr-1">
                {(activeConv?.messages ?? []).map((m) => (
                  <div
                    key={m.id}
                    className={`flex flex-col gap-2 ${m.role === "user" ? "items-end" : "items-start"}`}
                  >
                    <div
                      className={`max-w-[92%] rounded-2xl px-4 py-3 text-sm leading-relaxed ${
                        m.role === "user"
                          ? "gradient-primary text-white shadow-[var(--shadow-glow)]"
                          : m.error
                            ? "border border-destructive/40 bg-destructive/10 text-foreground"
                            : "border border-border bg-secondary/70 text-foreground"
                      }`}
                    >
                      <div className="flex items-center gap-2 mb-1 text-[11px] opacity-80">
                        <span className="font-semibold">
                          {m.role === "user" ? "You" : "CreatorFlowAI"}
                        </span>
                        <span>·</span>
                        <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                      </div>
                      <p className="whitespace-pre-wrap">{m.text}</p>
                      {m.attachments && m.attachments.length > 0 && (
                        <div className="mt-2 flex flex-wrap gap-1.5">
                          {m.attachments.map((att) => (
                            <span
                              key={att.id}
                              className="inline-flex items-center gap-1 rounded-lg bg-black/20 px-2 py-0.5 text-[11px]"
                            >
                              <Paperclip className="w-3 h-3" /> {att.name} ({att.sizeKb} KB)
                            </span>
                          ))}
                        </div>
                      )}
                      {m.error && (
                        <div className="mt-2 flex items-center gap-2 text-xs text-destructive">
                          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                          <span>{m.error}</span>
                          {lastFailedPrompt && (
                            <button
                              type="button"
                              onClick={() => void sendPrompt(lastFailedPrompt)}
                              className="ml-auto inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-semibold text-foreground hover:bg-accent"
                            >
                              <RefreshCw className="w-3 h-3" /> Retry
                            </button>
                          )}
                        </div>
                      )}
                    </div>

                    {/* Structured Production Plan Card */}
                    {m.plan && (
                      <div className="w-full rounded-2xl border border-primary/30 bg-card p-4 space-y-3.5 shadow-[var(--shadow-card)]">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2">
                            <Sparkles className="w-4 h-4 text-primary" />
                            <h3 className="text-sm font-bold text-foreground">
                              Complete Production Plan
                            </h3>
                          </div>
                          <div className="flex items-center gap-1.5">
                            <MockDataBadge label="Mock FlowWriter" />
                            <span className="rounded-full bg-primary/15 text-primary px-2.5 py-0.5 text-[11px] font-semibold">
                              {PROJECT_TYPE_LABEL[m.plan.contentType] ?? m.plan.contentType} · {m.plan.durationLabel}
                            </span>
                          </div>
                        </div>

                        {editingPlanMsgId === m.id ? (
                          <div className="rounded-xl border border-border bg-secondary/50 p-3 space-y-2.5">
                            <div className="text-xs font-semibold">Edit Plan Details</div>
                            <input
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              className="input-base h-8 text-xs"
                              placeholder="Project title"
                            />
                            <div className="flex items-center gap-2">
                              <select
                                value={editLang}
                                onChange={(e) => setEditLang(e.target.value)}
                                className="input-base h-8 text-xs w-44"
                              >
                                <option value="English">English</option>
                                <option value="Telugu">Telugu (తెలుగు)</option>
                                <option value="Hindi">Hindi (हिन्दी)</option>
                              </select>
                              <button
                                type="button"
                                onClick={() => applyEditPlan(m.id)}
                                className="rounded-lg gradient-primary text-white px-3 py-1.5 text-xs font-semibold"
                              >
                                Save Changes
                              </button>
                              <button
                                type="button"
                                onClick={() => setEditingPlanMsgId(null)}
                                className="rounded-lg border border-border px-3 py-1.5 text-xs"
                              >
                                Cancel
                              </button>
                            </div>
                          </div>
                        ) : (
                          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                            <div className="rounded-xl border border-border bg-secondary/40 px-2.5 py-2">
                              <div className="text-[10px] text-muted-foreground">Title</div>
                              <div className="font-semibold text-foreground truncate">{m.plan.title}</div>
                            </div>
                            <div className="rounded-xl border border-border bg-secondary/40 px-2.5 py-2">
                              <div className="text-[10px] text-muted-foreground">Language</div>
                              <div className="font-semibold text-foreground">{m.plan.language}</div>
                            </div>
                            <div className="rounded-xl border border-border bg-secondary/40 px-2.5 py-2">
                              <div className="text-[10px] text-muted-foreground">Platform / Ratio</div>
                              <div className="font-semibold text-foreground capitalize">
                                {m.plan.platform} · {m.plan.aspectRatio}
                              </div>
                            </div>
                            <div className="rounded-xl border border-border bg-secondary/40 px-2.5 py-2">
                              <div className="text-[10px] text-muted-foreground">Estimated Cost</div>
                              <div className="font-semibold text-primary">
                                ≈ {m.plan.creditBreakdown.total} Credits
                              </div>
                            </div>
                          </div>
                        )}

                        {/* Workflow Steps */}
                        <div className="grid grid-cols-1 sm:grid-cols-5 gap-1.5">
                          {m.plan.steps.map((s) => (
                            <div
                              key={s.id}
                              className="rounded-xl border border-border bg-secondary/40 px-2.5 py-2 text-[11px]"
                            >
                              <div className="flex items-center gap-1 font-semibold text-foreground">
                                {s.status === "ready" ? (
                                  <CheckCircle2 className="w-3 h-3 text-emerald-500 shrink-0" />
                                ) : (
                                  <Clock className="w-3 h-3 text-amber-500 shrink-0" />
                                )}
                                <span className="truncate">{s.label}</span>
                              </div>
                              <div className="text-[10px] text-muted-foreground mt-0.5 truncate">
                                {s.detail}
                              </div>
                            </div>
                          ))}
                        </div>

                        {/* Script Hook Preview */}
                        <div className="rounded-xl border border-border bg-secondary/40 p-3 space-y-1">
                          <div className="text-[11px] font-semibold text-foreground flex items-center gap-1.5">
                            <FileText className="w-3.5 h-3.5 text-primary" /> Draft Hook & Script Outline
                          </div>
                          <p className="text-xs text-muted-foreground whitespace-pre-wrap line-clamp-4">
                            {m.plan.scriptPreview}
                          </p>
                        </div>

                        {/* Approval & Draft Actions */}
                        <div className="flex flex-wrap items-center gap-2 pt-1">
                          <button
                            type="button"
                            disabled={savingDraftId === m.id}
                            onClick={() => void handleSavePlanAsDraft(m.id, m.plan!, false)}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white px-3.5 py-2 text-xs font-semibold transition disabled:opacity-60"
                          >
                            {savingDraftId === m.id ? (
                              <Loader2 className="w-3.5 h-3.5 animate-spin" />
                            ) : (
                              <Check className="w-3.5 h-3.5" />
                            )}
                            {m.savedProjectId ? "Saved as Draft ✓" : "Approve & Save Draft"}
                          </button>

                          <button
                            type="button"
                            disabled={savingDraftId === m.id}
                            onClick={() => void handleSavePlanAsDraft(m.id, m.plan!, true)}
                            className="inline-flex items-center gap-1.5 rounded-xl gradient-primary text-white px-3.5 py-2 text-xs font-semibold shadow-[var(--shadow-glow)] hover:brightness-110 transition disabled:opacity-60"
                          >
                            <FolderKanban className="w-3.5 h-3.5" /> Create & Open Editor
                          </button>

                          <button
                            type="button"
                            onClick={() => startEditPlan(m.id, m.plan!)}
                            className="inline-flex items-center gap-1 rounded-xl border border-border bg-secondary px-3 py-2 text-xs font-medium hover:bg-accent transition"
                          >
                            <Edit3 className="w-3.5 h-3.5" /> Edit Plan
                          </button>

                          <button
                            type="button"
                            disabled={sending}
                            onClick={() => void sendPrompt(m.plan!.topic)}
                            className="inline-flex items-center gap-1 rounded-xl border border-border bg-secondary px-3 py-2 text-xs font-medium hover:bg-accent transition"
                          >
                            <RefreshCw className="w-3.5 h-3.5" /> Regenerate
                          </button>

                          {m.savedProjectId && (
                            <Link
                              to="/projects/$id"
                              params={{ id: m.savedProjectId }}
                              className="ml-auto text-xs font-semibold text-primary hover:underline"
                            >
                              Open Saved Draft →
                            </Link>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
                ))}
                {sending && (
                  <div className="inline-flex items-center gap-2 rounded-xl border border-border bg-secondary/60 px-3.5 py-2 text-xs text-muted-foreground">
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-primary" />
                    Preparing structured production plan with Mock FlowWriter…
                  </div>
                )}
              </div>

              {/* Composer */}
              <div className="border-t border-border pt-3 space-y-2.5">
                {attachments.length > 0 && (
                  <div className="flex flex-wrap gap-1.5">
                    {attachments.map((a) => (
                      <span
                        key={a.id}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary px-2.5 py-1 text-xs"
                      >
                        <ImageIcon className="w-3 h-3 text-primary" />
                        <span>{a.name}</span>
                        <button
                          type="button"
                          aria-label={`Remove ${a.name}`}
                          onClick={() => setAttachments((prev) => prev.filter((x) => x.id !== a.id))}
                        >
                          <X className="w-3 h-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    void sendPrompt();
                  }}
                  className="flex items-center gap-2"
                >
                  <input
                    ref={fileRef}
                    type="file"
                    multiple
                    accept="image/*,.txt,.md,.pdf"
                    className="hidden"
                    onChange={(e) => {
                      handleAttachFiles(e.target.files);
                      e.target.value = "";
                    }}
                  />
                  <button
                    type="button"
                    onClick={() => fileRef.current?.click()}
                    aria-label="Attach reference file"
                    title="Attach reference file"
                    className="grid h-10 w-10 shrink-0 place-items-center rounded-xl border border-border bg-secondary hover:bg-accent text-muted-foreground hover:text-foreground transition"
                  >
                    <Paperclip className="w-4 h-4" />
                  </button>
                  <input
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Describe what you want to create (English, తెలుగు, हिन्दी)…"
                    aria-label="Describe what you want to create"
                    className="input-base h-10 flex-1"
                  />
                  <button
                    type="submit"
                    disabled={sending || !input.trim()}
                    aria-label="Send prompt"
                    className="inline-flex h-10 items-center gap-1.5 rounded-xl gradient-primary px-4 text-xs font-semibold text-white shadow-[var(--shadow-glow)] hover:brightness-110 transition disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" /> Send
                  </button>
                </form>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <select
                    aria-label="AI Model"
                    value={modelId}
                    onChange={(e) => setModelId(e.target.value as FlowWriterProviderId)}
                    className="input-base h-8 w-auto text-xs"
                  >
                    {FLOW_WRITER_MODELS.map((m) => (
                      <option key={m.id} value={m.id} disabled={!m.available}>
                        {m.label}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Content Language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value)}
                    className="input-base h-8 w-auto text-xs"
                  >
                    <option value="auto">Language: Auto-detect</option>
                    <option value="English">English</option>
                    <option value="Telugu">Telugu (తెలుగు)</option>
                    <option value="Hindi">Hindi (हिन्दी)</option>
                  </select>

                  <select
                    aria-label="Project Context"
                    value={projectContextId}
                    onChange={(e) => setProjectContextId(e.target.value)}
                    className="input-base h-8 w-auto max-w-[210px] text-xs"
                  >
                    <option value="">Context: New Project</option>
                    {(projectsQ.data ?? []).map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.title}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => void sendPrompt(input.trim() || "Test error recovery", true)}
                    className="ml-auto text-[11px] text-muted-foreground hover:text-foreground underline"
                  >
                    Test Retry State
                  </button>
                </div>
              </div>
            </>
          )}

          {tab === "plans" && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold">Generated Production Plans ({allPlans.length})</h2>
              {allPlans.length === 0 ? (
                <p className="text-xs text-muted-foreground">
                  No production plans generated yet. Send a prompt in Chat to create one.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {allPlans.map(({ msgId, plan }) => (
                    <div key={msgId} className="rounded-xl border border-border bg-secondary/40 p-3.5 flex items-center justify-between gap-3">
                      <div className="min-w-0">
                        <div className="text-sm font-semibold text-foreground truncate">{plan.title}</div>
                        <div className="text-xs text-muted-foreground">
                          {plan.language} · {plan.durationLabel} · ≈ {plan.creditBreakdown.total} credits
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void handleSavePlanAsDraft(msgId, plan, false)}
                        className="inline-flex items-center gap-1 rounded-lg gradient-primary text-white px-3 py-1.5 text-xs font-semibold shrink-0"
                      >
                        <Save className="w-3.5 h-3.5" /> Save Draft
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "ideas" && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold">Quick Content Ideas (English / Telugu / Hindi)</h2>
              <div className="grid sm:grid-cols-2 gap-3">
                {SUGGESTED_PROMPTS.map((sp) => (
                  <button
                    key={sp.label}
                    type="button"
                    onClick={() => void sendPrompt(sp.prompt)}
                    className="text-left rounded-xl border border-border bg-secondary/40 hover:border-primary/50 p-3.5 space-y-1.5 transition"
                  >
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-foreground">{sp.label}</span>
                      <span className="rounded-full bg-primary/15 text-primary px-2 py-0.5 text-[10px] font-semibold">
                        {sp.lang}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground line-clamp-2">{sp.prompt}</p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === "history" && (
            <div className="space-y-3">
              <h2 className="text-sm font-semibold">Saved Conversations ({conversations.length})</h2>
              <div className="space-y-2">
                {conversations.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setActiveConvId(c.id);
                      setTab("chat");
                    }}
                    className="w-full text-left rounded-xl border border-border bg-secondary/40 hover:border-primary/40 p-3 flex items-center justify-between gap-2"
                  >
                    <div className="min-w-0">
                      <div className="text-sm font-semibold truncate">{c.title}</div>
                      <div className="text-xs text-muted-foreground">
                        {c.messages.length} messages · Updated {new Date(c.updatedAt).toLocaleString()}
                      </div>
                    </div>
                    <span className="text-xs font-semibold text-primary">Open →</span>
                  </button>
                ))}
              </div>
            </div>
          )}

          {tab === "prompts" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Saved Prompts</h2>
                <button
                  type="button"
                  onClick={() => {
                    if (input.trim()) {
                      setSavedPrompts((p) => [input.trim(), ...p]);
                      toast.success("Current prompt saved");
                    } else {
                      toast.message("Type a prompt in Chat first to save it.");
                    }
                  }}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  + Save Current Prompt
                </button>
              </div>
              <div className="space-y-2">
                {savedPrompts.map((sp) => (
                  <div
                    key={sp}
                    className="rounded-xl border border-border bg-secondary/40 p-3 flex items-center justify-between gap-3"
                  >
                    <span className="text-xs text-foreground">{sp}</span>
                    <button
                      type="button"
                      onClick={() => void sendPrompt(sp)}
                      className="rounded-lg gradient-primary text-white px-3 py-1.5 text-xs font-semibold shrink-0"
                    >
                      Run
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </section>

        {/* Right Rail: Project Context, Credit Estimate, Recommendations, Suggested Prompts */}
        <aside className="space-y-4">
          {/* Project Context */}
          <section className="glass rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Project Context
              </h2>
              <Link to="/projects" className="text-xs font-semibold text-primary hover:underline">
                Projects →
              </Link>
            </div>
            {linkedProject ? (
              <div className="rounded-xl border border-border bg-secondary/50 p-3 space-y-1.5">
                <div className="text-sm font-semibold text-foreground truncate">{linkedProject.title}</div>
                <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                  <span>{PROJECT_TYPE_LABEL[linkedProject.content_type ?? ""] ?? "Project"}</span>
                  <span>·</span>
                  <span>{linkedProject.language || "English"}</span>
                </div>
                <span
                  className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                    (PROJECT_STATUS_BADGE[linkedProject.status ?? "draft"] ?? PROJECT_STATUS_BADGE.draft).cls
                  }`}
                >
                  {linkedProject.status ?? "draft"}
                </span>
              </div>
            ) : (
              <p className="text-xs text-muted-foreground">
                No existing project linked. Generated plans can be saved directly as new Draft projects.
              </p>
            )}
          </section>

          {/* Estimated Credit Usage */}
          <section className="glass rounded-2xl p-4 space-y-2.5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                <Zap className="w-3.5 h-3.5 text-primary" /> Estimated Credit Usage
              </h2>
            </div>
            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Script & Planning</dt>
                <dd className="font-semibold text-foreground">
                  {activePlan ? activePlan.creditBreakdown.script : 1}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">
                  Visuals ({activePlan ? activePlan.sceneCount : 8} scenes)
                </dt>
                <dd className="font-semibold text-foreground">
                  {activePlan ? activePlan.creditBreakdown.visuals : 8}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Voiceover & Audio</dt>
                <dd className="font-semibold text-foreground">
                  {activePlan ? activePlan.creditBreakdown.voiceover : 16}
                </dd>
              </div>
              <div className="flex justify-between border-t border-border pt-2">
                <dt className="font-semibold text-foreground">Estimated Total</dt>
                <dd className="font-bold text-primary">
                  ≈ {activePlan ? activePlan.creditBreakdown.total : 25} Credits
                </dd>
              </div>
            </dl>
            <div className="text-[11px] text-teal-600 dark:text-teal-300 font-medium">
              Mock FlowWriter chat & Draft saving: 0 credits charged.
            </div>
          </section>

          {/* Content Recommendations */}
          <section className="glass rounded-2xl p-4 space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Content Recommendations
            </h2>
            <ul className="space-y-1.5 text-xs text-muted-foreground">
              {(activePlan?.recommendations ?? [
                "Choose Telugu, Hindi, or English explicitly for regional script quality.",
                "Save your plan as a Draft first to review storyboard costs before rendering.",
                "Reuse one visual master across multiple regional language voiceovers.",
              ]).map((rec) => (
                <li key={rec} className="flex items-start gap-2">
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                  <span>{rec}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* Suggested Prompts */}
          <section className="glass rounded-2xl p-4 space-y-2">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              Suggested Prompts
            </h2>
            <div className="space-y-1.5">
              {SUGGESTED_PROMPTS.map((sp) => (
                <button
                  key={sp.label}
                  type="button"
                  onClick={() => void sendPrompt(sp.prompt)}
                  className="w-full text-left rounded-xl border border-border bg-secondary/50 hover:border-primary/40 px-3 py-2 text-xs flex items-center gap-2 transition"
                >
                  <sp.icon className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="truncate flex-1 font-medium text-foreground">{sp.label}</span>
                </button>
              ))}
            </div>
          </section>
        </aside>
      </div>
    </div>
  );
}
