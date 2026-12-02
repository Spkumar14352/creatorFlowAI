import { useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import {
  Activity,
  ArrowRight,
  BarChart3,
  Bot,
  Calendar as CalendarIcon,
  Check,
  Clapperboard,
  Clock,
  Crown,
  FileText,
  Film,
  FolderKanban,
  Image as ImageIcon,
  Layers,
  Lightbulb,
  Lock,
  Megaphone,
  Palette as PaletteIcon,
  Play,
  Plus,
  Send,
  Sparkles,
  Target,
  Trash2,
  TrendingUp,
  Type,
  Video,
  Youtube,
  Instagram,
  Facebook,
  Linkedin,
  Zap,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useAccess, getAvailableCredits } from "@/lib/access";
import { useProjectDelete } from "@/hooks/use-project-delete";
import { getDefaultBrandKitFn } from "@/lib/brand-kit.functions";
import { listMyConnections } from "@/lib/oauth-user.functions";
import { listTemplatesFn, type TemplateRecord } from "@/lib/templates.functions";
import { listJobs, isResumable, type JobRecord } from "@/lib/video-job-store";
import { ProjectThumbnail } from "@/components/project-thumbnail";
import { PROJECT_STATUS_BADGE, PROJECT_TYPE_LABEL } from "@/lib/project-status";
import { OfferCard } from "@/components/offer-code";
import { openCreateMenu } from "@/components/create-menu";
import { isHiddenPath, CONNECTIONS_PATH } from "@/lib/hidden-features";
import { useSocialPublishingAvailable } from "@/lib/use-social-publishing";
import { usePlanAccess, useUpgradeDialog } from "@/lib/use-plan-access";
import { TIER_LABEL } from "@/lib/plan-access";
import {
  EmptyState,
  ErrorRetryState,
  SectionHeader,
  StatCard,
} from "@/components/studio/page-primitives";
import { Progress } from "@/components/ui/progress";

export const Route = createFileRoute("/_authenticated/dashboard")({
  component: Dashboard,
});

type QuickAction = {
  to: string;
  search?: Record<string, string>;
  gate: string;
  label: string;
  sub: string;
  icon: typeof Video;
  tone: string;
};

const QUICK_ACTIONS: QuickAction[] = [
  {
    to: "/videos",
    search: { new: "idea" },
    gate: "/videos",
    label: "Video",
    sub: "Long-form / Idea",
    icon: Video,
    tone: "bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-500/25",
  },
  {
    to: "/videos",
    search: { new: "script" },
    gate: "/videos",
    label: "Script → Video",
    sub: "Keep every word",
    icon: FileText,
    tone: "bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/25",
  },
  {
    to: "/create",
    search: { type: "documentary" },
    gate: "/create",
    label: "Documentary",
    sub: "Story-driven film",
    icon: Film,
    tone: "bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/25",
  },
  {
    to: "/images",
    gate: "/images",
    label: "Image Studio",
    sub: "AI generation & edit",
    icon: ImageIcon,
    tone: "bg-teal-500/15 text-teal-600 dark:text-teal-300 border-teal-500/25",
  },
  {
    to: "/thumbnails",
    gate: "/thumbnails",
    label: "Thumbnail",
    sub: "YouTube & Reels",
    icon: Sparkles,
    tone: "bg-pink-500/15 text-pink-600 dark:text-pink-300 border-pink-500/25",
  },
  {
    to: "/carousels",
    gate: "/carousels",
    label: "Carousel",
    sub: "Swipeable slides",
    icon: Layers,
    tone: "bg-sky-500/15 text-sky-600 dark:text-sky-300 border-sky-500/25",
  },
  {
    to: "/promo-videos",
    gate: "/promo-videos",
    label: "Business Promo",
    sub: "Product showcase",
    icon: Megaphone,
    tone: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300 border-emerald-500/25",
  },
  {
    to: "/captions",
    gate: "/captions",
    label: "Captions & SEO",
    sub: "Hooks & hashtags",
    icon: Type,
    tone: "bg-orange-500/15 text-orange-600 dark:text-orange-300 border-orange-500/25",
  },
];

type ProjectFilter = "all" | "videos" | "images" | "carousels" | "documentaries";

const PROJECT_FILTERS: Array<{ id: ProjectFilter; label: string }> = [
  { id: "all", label: "All" },
  { id: "videos", label: "Videos" },
  { id: "images", label: "Images" },
  { id: "carousels", label: "Carousels" },
  { id: "documentaries", label: "Documentaries" },
];

const ASSISTANT_PROMPTS: Array<{ label: string; icon: typeof Video; to: string; search?: Record<string, string> }> = [
  {
    label: "Build a Telugu/Hindi/English video plan",
    icon: Sparkles,
    to: "/assistant",
    search: { prompt: "Plan a 60-second creator video with hook, scenes, and narration script" },
  },
  {
    label: "Create a YouTube video from an idea",
    icon: Video,
    to: "/assistant",
    search: { prompt: "Create a YouTube video production plan from a topic idea" },
  },
  { label: "Research a topic and build a video plan", icon: Lightbulb, to: "/research" },
  { label: "Turn my script into a complete video", icon: FileText, to: "/create" },
];

const STATUS = PROJECT_STATUS_BADGE;
const TYPE_LABEL = PROJECT_TYPE_LABEL;
const PORTRAIT = new Set(["short_reel", "ugc", "talking_object"]);

type RecentProject = {
  id: string;
  title: string;
  content_type: string | null;
  status: string | null;
  updated_at: string | null;
  style: string | null;
  platform: string | null;
  thumbnail_url: string | null;
  cover_image_url: string | null;
  poster_url: string | null;
};

type ScheduledItem = {
  id: string;
  platform: string;
  caption: string | null;
  scheduled_at: string | null;
  status: string;
};

type ServerJobRow = {
  id: string;
  project_id: string | null;
  module_type: string;
  job_type: string;
  status: string;
  progress: number;
  current_step: string | null;
  created_at: string;
  updated_at: string;
};

type UsageRow = {
  id: string;
  description: string | null;
  credits_used: number;
  created_at: string;
};

function timeGreeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

function matchesFilter(ct: string | null, filter: ProjectFilter): boolean {
  if (filter === "all") return true;
  const v = (ct ?? "").toLowerCase();
  if (filter === "videos") {
    return ["long_video", "short_reel", "talking_object", "product_promo", "promo_video", "ugc"].includes(v);
  }
  if (filter === "images") return v === "ai_image" || v === "thumbnail";
  if (filter === "carousels") return v === "carousel";
  if (filter === "documentaries") return v === "documentary";
  return true;
}

function Dashboard() {
  const navigate = useNavigate();
  const { data: access, isLoading, isError: accessError, refetch: refetchAccess } = useAccess();
  const userId = access?.userId;
  const socialAvailable = useSocialPublishingAvailable();
  const myConns = useServerFn(listMyConnections);
  const getTemplates = useServerFn(listTemplatesFn);
  const showConnect = !isHiddenPath(CONNECTIONS_PATH) && (socialAvailable || !!access?.isAdmin);
  const [projectFilter, setProjectFilter] = useState<ProjectFilter>("all");
  const [assistantQuery, setAssistantQuery] = useState("");

  const { data: brandKit } = useQuery({
    queryKey: ["default-brand-kit"],
    queryFn: () => getDefaultBrandKitFn(),
  });

  const projectsQ = useQuery({
    queryKey: ["dashboard-recent-projects", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("projects")
        .select(
          "id, title, content_type, status, updated_at, style, platform, thumbnail_url, cover_image_url, poster_url",
        )
        .eq("user_id", userId!)
        .order("updated_at", { ascending: false })
        .limit(12);
      if (error) throw error;
      return (data ?? []) as RecentProject[];
    },
  });

  const usageQ = useQuery({
    queryKey: ["dashboard-usage", userId],
    enabled: !!userId,
    queryFn: async () => {
      const d30 = new Date(Date.now() - 30 * 86400_000).toISOString();
      const { data, error } = await supabase
        .from("usage_history")
        .select("id, description, credits_used, created_at")
        .eq("user_id", userId!)
        .gte("created_at", d30)
        .order("created_at", { ascending: false })
        .limit(50);
      if (error) throw error;
      return (data ?? []) as UsageRow[];
    },
  });

  const countsQ = useQuery({
    queryKey: ["dashboard-counts", userId],
    enabled: !!userId,
    queryFn: async () => {
      const [{ count: projects }, { count: scheduled }, { count: inProdProjects }] = await Promise.all([
        supabase.from("projects").select("*", { count: "exact", head: true }).eq("user_id", userId!),
        supabase
          .from("scheduled_posts")
          .select("*", { count: "exact", head: true })
          .eq("user_id", userId!)
          .in("status", ["scheduled", "publishing"]),
        supabase
          .from("projects")
          .select("*", { count: "exact", head: true })
          .eq("user_id", userId!)
          .in("status", ["generating", "rendering"]),
      ]);
      return {
        projects: projects ?? 0,
        scheduled: scheduled ?? 0,
        inProduction: inProdProjects ?? 0,
      };
    },
  });

  const jobsQ = useQuery({
    queryKey: ["dashboard-active-jobs", userId],
    enabled: !!userId,
    queryFn: async () => {
      const [serverRes, localJobs] = await Promise.all([
        supabase
          .from("generation_jobs")
          .select("id, project_id, module_type, job_type, status, progress, current_step, created_at, updated_at")
          .eq("user_id", userId!)
          .in("status", ["queued", "validating", "processing", "rendering", "uploading"])
          .order("created_at", { ascending: false })
          .limit(5),
        listJobs().catch(() => [] as JobRecord[]),
      ]);
      const activeLocal = localJobs.filter(isResumable).slice(0, 5);
      return {
        server: (serverRes.data ?? []) as ServerJobRow[],
        local: activeLocal,
      };
    },
  });

  const scheduledQ = useQuery({
    queryKey: ["dashboard-scheduled", userId],
    enabled: !!userId,
    queryFn: async () => {
      const { data, error } = await supabase
        .from("scheduled_posts")
        .select("id, platform, caption, scheduled_at, status")
        .eq("user_id", userId!)
        .in("status", ["scheduled", "publishing"])
        .order("scheduled_at", { ascending: true })
        .limit(4);
      if (error) throw error;
      return (data ?? []) as ScheduledItem[];
    },
  });

  const templatesQ = useQuery({
    queryKey: ["dashboard-templates"],
    queryFn: () => getTemplates(),
    staleTime: 5 * 60_000,
  });

  const { data: connections } = useQuery({
    queryKey: ["platform_connections"],
    enabled: showConnect,
    queryFn: () => myConns(),
  });

  const filteredProjects = useMemo(() => {
    const all = projectsQ.data ?? [];
    return all.filter((p) => matchesFilter(p.content_type, projectFilter)).slice(0, 4);
  }, [projectsQ.data, projectFilter]);

  const activitySeries = useMemo(() => {
    const rows = usageQ.data ?? [];
    const days = 14;
    const map = new Map<string, number>();
    const now = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const key = new Date(now.getTime() - i * 86400_000).toISOString().slice(0, 10);
      map.set(key, 0);
    }
    let total30d = 0;
    for (const r of rows) {
      total30d += r.credits_used ?? 0;
      const key = r.created_at.slice(0, 10);
      if (map.has(key)) map.set(key, (map.get(key) ?? 0) + (r.credits_used ?? 0));
    }
    const series = Array.from(map.entries()).map(([date, credits]) => ({ date, credits }));
    const maxVal = Math.max(1, ...series.map((s) => s.credits));
    return { series, maxVal, total30d, eventCount: rows.length };
  }, [usageQ.data]);

  if (accessError) {
    return (
      <ErrorRetryState
        title="Could not load workspace profile"
        message="Please retry to load your account, credits, and projects."
        onRetry={() => void refetchAccess()}
      />
    );
  }

  if (isLoading || !access) {
    return (
      <div className="space-y-6">
        <div className="glass rounded-2xl h-44 animate-pulse" />
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="glass rounded-2xl h-24 animate-pulse" />
          ))}
        </div>
        <div className="glass rounded-2xl h-64 animate-pulse" />
      </div>
    );
  }

  const firstName = (access.email ?? "").split("@")[0].split(/[._-]/)[0];
  const name = firstName ? firstName.charAt(0).toUpperCase() + firstName.slice(1) : "Creator";
  const allProjects = projectsQ.data ?? [];
  const latest = allProjects[0];
  const latestStatus = latest ? STATUS[latest.status ?? ""] : undefined;
  const totalCredits = getAvailableCredits(access);
  const activeJobsCount =
    (jobsQ.data?.server.length ?? 0) + (jobsQ.data?.local.length ?? 0) + (countsQ.data?.inProduction ?? 0);

  const steps = [
    { label: "Create your account", done: true, to: undefined },
    { label: "Make your first project", done: (countsQ.data?.projects ?? 0) > 0, to: "/videos" },
    { label: "Set up your Brand Kit", done: !!brandKit, to: "/brand-kit" },
    ...(showConnect ? [{ label: "Connect a channel", done: (connections?.length ?? 0) > 0, to: "/connections" }] : []),
    ...(!isHiddenPath("/calendar")
      ? [{ label: "Schedule your first post", done: (countsQ.data?.scheduled ?? 0) > 0, to: "/calendar" }]
      : []),
  ];
  const doneCount = steps.filter((s) => s.done).length;
  const allDone = doneCount === steps.length;

  const recommendedTemplates = (templatesQ.data ?? []).slice(0, 4);

  function handleAssistantSubmit(e: React.FormEvent) {
    e.preventDefault();
    const q = assistantQuery.trim();
    if (!q) {
      void navigate({ to: "/assistant" });
      return;
    }
    void navigate({ to: "/assistant", search: { prompt: q } });
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-[minmax(0,1fr)_340px] gap-6 items-start">
        {/* Primary Column */}
        <div className="min-w-0 space-y-6">
          {/* Welcome Hero Banner */}
          <section className="relative overflow-hidden rounded-2xl border border-border bg-card p-5 sm:p-6 shadow-[var(--shadow-card)]">
            <div
              className="pointer-events-none absolute inset-0 bg-[image:var(--gradient-hero)] opacity-90"
              aria-hidden
            />
            <div className="relative flex flex-col gap-5">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                <div className="min-w-0">
                  <div className="inline-flex items-center gap-1.5 rounded-full border border-primary/30 bg-primary/10 px-2.5 py-0.5 text-[11px] font-semibold text-primary mb-2">
                    <Sparkles className="w-3 h-3" /> CreatorFlowAI Studio
                  </div>
                  <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                    {timeGreeting()}, {name}! 👋
                  </h1>
                  <p className="text-sm text-muted-foreground mt-1">
                    {latest
                      ? "Your AI-powered content production studio is ready. Pick up where you left off or launch something new."
                      : "Transform an idea, topic, or script into ready-to-publish media in minutes."}
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={openCreateMenu}
                    className="inline-flex items-center gap-2 rounded-xl gradient-primary text-white px-4 py-2.5 text-sm font-semibold shadow-[var(--shadow-glow)] hover:brightness-110 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <Plus className="w-4 h-4" /> Create New Project
                  </button>
                  <Link
                    to="/create"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card/85 hover:bg-accent px-3.5 py-2.5 text-sm font-medium text-foreground transition"
                  >
                    <Bot className="w-4 h-4 text-primary" /> AI Studio
                  </Link>
                </div>
              </div>

              {/* Real Summary KPIs */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <StatCard
                  icon={FolderKanban}
                  label="Total Projects"
                  value={countsQ.data?.projects ?? allProjects.length}
                  tone="primary"
                  to="/projects"
                />
                <StatCard
                  icon={Activity}
                  label="In Production"
                  value={activeJobsCount}
                  tone="teal"
                  to="/videos"
                />
                <StatCard
                  icon={CalendarIcon}
                  label="Scheduled"
                  value={countsQ.data?.scheduled ?? 0}
                  tone="warning"
                  to="/calendar"
                />
                <StatCard
                  icon={Zap}
                  label="Available Credits"
                  value={access.unlimited ? "Unlimited" : totalCredits.toLocaleString()}
                  tone="success"
                  to="/billing"
                />
              </div>
            </div>
          </section>

          {/* Continue Editing Spotlight */}
          {latest && (
            <Link
              to="/projects/$id"
              params={{ id: latest.id }}
              className="glass rounded-2xl p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center gap-4 hover:border-primary/50 transition group"
            >
              <div className="w-28 sm:w-32 shrink-0 overflow-hidden rounded-xl">
                <ProjectThumbnail
                  title={latest.title}
                  contentType={latest.content_type}
                  style={latest.style}
                  platform={latest.platform}
                  thumbnailUrl={latest.thumbnail_url ?? latest.cover_image_url ?? latest.poster_url}
                  status={latest.status}
                  aspect={PORTRAIT.has(latest.content_type ?? "") ? "portrait" : "landscape"}
                />
              </div>
              <div className="min-w-0 flex-1 space-y-1.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-primary">
                    Continue Editing
                  </span>
                  {latestStatus && (
                    <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${latestStatus.cls}`}>
                      ● {latestStatus.label}
                    </span>
                  )}
                </div>
                <div className="text-base sm:text-lg font-semibold text-foreground line-clamp-2">
                  {latest.title}
                </div>
                <div className="text-xs text-muted-foreground">
                  {TYPE_LABEL[latest.content_type ?? ""] ?? "Project"}
                  {latest.updated_at ? ` · Updated ${new Date(latest.updated_at).toLocaleDateString()}` : ""}
                </div>
              </div>
              <span className="inline-flex items-center justify-center gap-1.5 rounded-xl gradient-primary text-white px-4 py-2.5 text-sm font-semibold shadow-[var(--shadow-glow)] group-hover:brightness-110 shrink-0">
                Open Project <ArrowRight className="w-4 h-4" />
              </span>
            </Link>
          )}

          {/* Quick Creation Strip */}
          <section className="space-y-3">
            <SectionHeader
              title="Quick Creation"
              subtitle="Start generating with AI. Choose a format to launch your brief."
              action={
                <button
                  type="button"
                  onClick={openCreateMenu}
                  className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1"
                >
                  View All Tools <ArrowRight className="w-3.5 h-3.5" />
                </button>
              }
            />
            <QuickActions />
          </section>

          {/* Recent Projects */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <h2 className="text-base sm:text-lg font-semibold tracking-tight text-foreground">
                  Recent Projects
                </h2>
                <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter recent projects">
                  {PROJECT_FILTERS.map((f) => {
                    const active = projectFilter === f.id;
                    return (
                      <button
                        key={f.id}
                        type="button"
                        role="tab"
                        aria-selected={active}
                        onClick={() => setProjectFilter(f.id)}
                        className={`rounded-full px-3 py-1 text-xs font-medium transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                          active
                            ? "gradient-primary text-white shadow-sm"
                            : "border border-border bg-card text-muted-foreground hover:text-foreground hover:bg-accent/70"
                        }`}
                      >
                        {f.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <Link to="/projects" className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1">
                View All Projects <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            {projectsQ.isLoading ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="glass rounded-2xl h-48 animate-pulse" />
                ))}
              </div>
            ) : projectsQ.isError ? (
              <ErrorRetryState
                title="Couldn't load projects"
                message="There was an error fetching your recent projects."
                onRetry={() => void projectsQ.refetch()}
              />
            ) : filteredProjects.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {filteredProjects.map((p) => (
                  <RecentProjectCard key={p.id} project={p} />
                ))}
              </div>
            ) : (
              <EmptyState
                icon={FolderKanban}
                title={allProjects.length ? `No ${projectFilter} projects yet` : "No projects yet"}
                description={
                  allProjects.length
                    ? "Try switching filters or create a new project in this format."
                    : "Paste a script or type an idea — your first video takes about 3 minutes."
                }
                action={
                  allProjects.length ? (
                    <button
                      type="button"
                      onClick={() => setProjectFilter("all")}
                      className="rounded-xl border border-border bg-card px-4 py-2 text-xs font-semibold hover:bg-accent transition"
                    >
                      Show all projects
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={openCreateMenu}
                      className="inline-flex items-center gap-2 rounded-xl gradient-primary px-4 py-2 text-xs font-semibold text-white shadow-[var(--shadow-glow)]"
                    >
                      <Plus className="w-3.5 h-3.5" /> Create first project
                    </button>
                  )
                }
              />
            )}
          </section>

          {/* 3-Card Operational Bento */}
          <section className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {/* 1. Active Generation Jobs */}
            <div className="glass rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Clapperboard className="w-4 h-4 text-primary" />
                  <h3 className="text-sm font-semibold text-foreground">
                    Active Generation Jobs ({(jobsQ.data?.server.length ?? 0) + (jobsQ.data?.local.length ?? 0)})
                  </h3>
                </div>
                <Link to="/videos" className="text-xs font-medium text-primary hover:underline">
                  Projects →
                </Link>
              </div>
              {jobsQ.isLoading ? (
                <div className="space-y-2">
                  <div className="h-12 rounded-xl bg-secondary animate-pulse" />
                  <div className="h-12 rounded-xl bg-secondary animate-pulse" />
                </div>
              ) : (jobsQ.data?.server.length ?? 0) + (jobsQ.data?.local.length ?? 0) === 0 ? (
                <EmptyState
                  compact
                  icon={Clock}
                  title="Queue is idle"
                  description="Active video, image, and render jobs appear here with live progress."
                />
              ) : (
                <div className="space-y-2.5">
                  {jobsQ.data?.local.slice(0, 3).map((job) => {
                    const pct =
                      job.shotsTotal > 0
                        ? Math.round((job.shotsDone / job.shotsTotal) * 100)
                        : Math.round((job.renderProgress ?? 0) * 100);
                    return (
                      <Link
                        key={job.id}
                        to="/videos"
                        className="block rounded-xl border border-border bg-secondary/50 p-2.5 hover:border-primary/40 transition"
                      >
                        <div className="flex items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-foreground truncate">{job.title}</span>
                          <span className="text-[11px] font-semibold text-primary shrink-0">
                            {pct > 0 ? `${pct}%` : job.phase.replace(/_/g, " ")}
                          </span>
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-0.5 truncate">
                          Local video · {job.shotsDone}/{job.shotsTotal || "?"} shots
                        </div>
                        {pct > 0 && <Progress value={pct} className="mt-2 h-1.5" />}
                      </Link>
                    );
                  })}
                  {jobsQ.data?.server.slice(0, 3).map((job) => (
                    <div key={job.id} className="rounded-xl border border-border bg-secondary/50 p-2.5">
                      <div className="flex items-center justify-between gap-2 text-xs">
                        <span className="font-medium text-foreground truncate">
                          {job.module_type} · {job.job_type}
                        </span>
                        <span className="text-[11px] font-semibold text-primary shrink-0">
                          {job.progress > 0 ? `${job.progress}%` : job.status}
                        </span>
                      </div>
                      {job.current_step && (
                        <div className="text-[11px] text-muted-foreground mt-0.5 truncate">{job.current_step}</div>
                      )}
                      {job.progress > 0 && <Progress value={job.progress} className="mt-2 h-1.5" />}
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* 2. Studio Activity Overview (Real 30d DB stats) */}
            <div className="glass rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <BarChart3 className="w-4 h-4 text-teal-500" />
                  <h3 className="text-sm font-semibold text-foreground">Studio Activity (30d)</h3>
                </div>
                <Link to="/analytics" className="text-xs font-medium text-primary hover:underline">
                  Analytics →
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-xl border border-border bg-secondary/50 px-3 py-2">
                  <div className="text-base font-bold text-foreground [font-family:'Space_Grotesk',Inter,sans-serif]">
                    {activitySeries.total30d.toLocaleString()}
                  </div>
                  <div className="text-[11px] text-muted-foreground">Credits used (30d)</div>
                </div>
                <div className="rounded-xl border border-border bg-secondary/50 px-3 py-2">
                  <div className="text-base font-bold text-foreground [font-family:'Space_Grotesk',Inter,sans-serif]">
                    {activitySeries.eventCount}
                  </div>
                  <div className="text-[11px] text-muted-foreground">Generations (30d)</div>
                </div>
              </div>
              <div className="mt-auto">
                <div className="flex items-end gap-1 h-20 pt-2" aria-label="14-day credit activity chart">
                  {activitySeries.series.map((pt) => (
                    <div
                      key={pt.date}
                      className="flex-1 flex flex-col justify-end h-full"
                      title={`${pt.date}: ${pt.credits} credits`}
                    >
                      <div
                        className="w-full rounded-t bg-gradient-to-t from-primary/40 to-primary transition-all"
                        style={{
                          height: `${Math.max(pt.credits > 0 ? 12 : 4, (pt.credits / activitySeries.maxVal) * 100)}%`,
                          opacity: pt.credits > 0 ? 1 : 0.25,
                        }}
                      />
                    </div>
                  ))}
                </div>
                <div className="mt-1.5 flex justify-between text-[10px] text-muted-foreground">
                  <span>{activitySeries.series[0]?.date.slice(5)}</span>
                  <span>14-day usage</span>
                  <span>{activitySeries.series[activitySeries.series.length - 1]?.date.slice(5)}</span>
                </div>
              </div>
            </div>

            {/* 3. Scheduled Content */}
            <div className="glass rounded-2xl p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CalendarIcon className="w-4 h-4 text-amber-500" />
                  <h3 className="text-sm font-semibold text-foreground">
                    Scheduled Content ({countsQ.data?.scheduled ?? scheduledQ.data?.length ?? 0})
                  </h3>
                </div>
                <Link to="/calendar" className="text-xs font-medium text-primary hover:underline">
                  Calendar →
                </Link>
              </div>
              {scheduledQ.isLoading ? (
                <div className="space-y-2">
                  <div className="h-11 rounded-xl bg-secondary animate-pulse" />
                  <div className="h-11 rounded-xl bg-secondary animate-pulse" />
                </div>
              ) : scheduledQ.isError ? (
                <ErrorRetryState
                  title="Schedule unavailable"
                  onRetry={() => void scheduledQ.refetch()}
                />
              ) : (scheduledQ.data?.length ?? 0) === 0 ? (
                <EmptyState
                  compact
                  icon={Send}
                  title="Nothing scheduled yet"
                  description="Plan upcoming posts across YouTube, Instagram, Facebook, and TikTok."
                  action={
                    <Link
                      to="/calendar"
                      className="text-xs font-semibold text-primary hover:underline"
                    >
                      Open Content Calendar →
                    </Link>
                  }
                />
              ) : (
                <ul className="space-y-2">
                  {scheduledQ.data!.map((item) => (
                    <li
                      key={item.id}
                      className="flex items-center gap-2.5 rounded-xl border border-border bg-secondary/50 px-3 py-2"
                    >
                      <PlatformIcon platform={item.platform} />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-medium text-foreground truncate">
                          {item.caption?.trim() || `${item.platform} post`}
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {item.scheduled_at
                            ? new Date(item.scheduled_at).toLocaleString([], {
                                month: "short",
                                day: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : "Queued"}
                        </div>
                      </div>
                      <span className="rounded-full bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border border-indigo-500/25 px-2 py-0.5 text-[10px] font-semibold capitalize">
                        {item.status}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </section>

          {/* Recommended Templates Strip */}
          <section className="space-y-3">
            <SectionHeader
              title="Recommended Templates"
              subtitle="Jumpstart your next production with reusable creator templates."
              action={
                <Link to="/templates" className="text-xs font-semibold text-primary hover:underline inline-flex items-center gap-1">
                  Browse All Templates <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              }
            />
            {templatesQ.isLoading ? (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
                {Array.from({ length: 4 }).map((_, i) => (
                  <div key={i} className="glass rounded-2xl h-36 animate-pulse" />
                ))}
              </div>
            ) : templatesQ.isError ? (
              <ErrorRetryState
                title="Couldn't load templates"
                onRetry={() => void templatesQ.refetch()}
              />
            ) : recommendedTemplates.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                {recommendedTemplates.map((t) => (
                  <TemplateTile key={t.id} template={t} />
                ))}
              </div>
            ) : (
              <EmptyState
                compact
                icon={Sparkles}
                title="No published templates yet"
                description="Explore AI Studio to generate custom scripts, videos, and carousels."
                action={
                  <Link
                    to="/templates"
                    className="rounded-xl border border-border bg-card px-3.5 py-1.5 text-xs font-semibold hover:bg-accent transition"
                  >
                    Open Templates
                  </Link>
                }
              />
            )}
          </section>
        </div>

        {/* Right Companion Rail */}
        <aside className="space-y-5">
          {/* AI Assistant Quick Launcher */}
          <section className="glass rounded-2xl p-4 sm:p-5 space-y-3.5 border-primary/25">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="grid h-8 w-8 place-items-center rounded-xl gradient-primary text-white shadow-[var(--shadow-glow)]">
                  <Sparkles className="w-4 h-4" />
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-foreground leading-tight">AI Assistant</h2>
                  <p className="text-[11px] text-muted-foreground">Creative workflow launcher</p>
                </div>
              </div>
              <span className="inline-flex items-center gap-1 rounded-full bg-teal-500/15 text-teal-600 dark:text-teal-300 border border-teal-500/25 px-2 py-0.5 text-[10px] font-semibold">
                <span className="h-1.5 w-1.5 rounded-full bg-teal-500" /> Ready
              </span>
            </div>

            <div className="rounded-xl border border-border bg-secondary/60 px-3 py-2.5 text-xs text-muted-foreground">
              What would you like to create today? Pick a shortcut or describe your goal to open the matching studio.
            </div>

            <div className="space-y-1.5">
              {ASSISTANT_PROMPTS.map((p) => (
                <Link
                  key={p.label}
                  to={p.to as never}
                  search={p.search as never}
                  className="flex items-center gap-2.5 rounded-xl border border-border bg-card/80 hover:border-primary/50 hover:bg-accent/60 px-3 py-2 text-xs font-medium text-foreground transition"
                >
                  <p.icon className="w-3.5 h-3.5 text-primary shrink-0" />
                  <span className="truncate flex-1">{p.label}</span>
                  <ArrowRight className="w-3 h-3 text-muted-foreground shrink-0" />
                </Link>
              ))}
            </div>

            <form onSubmit={handleAssistantSubmit} className="flex items-center gap-2 pt-1">
              <input
                value={assistantQuery}
                onChange={(e) => setAssistantQuery(e.target.value)}
                placeholder="Type your goal (e.g. script, video)…"
                aria-label="Describe what you want to create"
                className="input-base h-9 text-xs"
              />
              <button
                type="submit"
                aria-label="Launch workflow"
                className="grid h-9 w-9 shrink-0 place-items-center rounded-xl gradient-primary text-white shadow-[var(--shadow-glow)] hover:brightness-110 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
            <div className="flex items-center justify-between pt-0.5">
              <span className="text-[11px] text-muted-foreground">EN · TE · HI supported</span>
              <Link to="/assistant" className="text-xs font-semibold text-primary hover:underline">
                Open AI Assistant →
              </Link>
            </div>
          </section>

          {/* Getting Started Checklist (shown until completed) */}
          {!allDone && (
            <section className="glass rounded-2xl p-5 space-y-3">
              <div className="flex items-center justify-between">
                <div className="text-sm font-semibold text-foreground">Getting started</div>
                <div className="text-xs font-semibold text-primary">
                  {doneCount} / {steps.length}
                </div>
              </div>
              <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                <div
                  className="h-full gradient-primary rounded-full transition-all"
                  style={{ width: `${(doneCount / steps.length) * 100}%` }}
                />
              </div>
              <ul className="space-y-1">
                {steps.map((s) => {
                  const row = (
                    <>
                      <span
                        className={`grid h-5 w-5 shrink-0 place-items-center rounded-full ${
                          s.done ? "bg-emerald-500 text-white" : "border-2 border-border"
                        }`}
                      >
                        {s.done && <Check className="h-3 w-3" />}
                      </span>
                      <span
                        className={`flex-1 text-xs ${
                          s.done ? "text-muted-foreground line-through decoration-muted-foreground/40" : "text-foreground"
                        }`}
                      >
                        {s.label}
                      </span>
                      {!s.done && s.to && <ArrowRight className="h-3.5 w-3.5 text-primary" />}
                    </>
                  );
                  return (
                    <li key={s.label}>
                      {!s.done && s.to ? (
                        <Link
                          to={s.to as never}
                          className="flex items-center gap-2.5 rounded-lg px-1.5 py-1.5 hover:bg-accent/60 transition"
                        >
                          {row}
                        </Link>
                      ) : (
                        <div className="flex items-center gap-2.5 px-1.5 py-1.5">{row}</div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </section>
          )}

          <OfferCard />

          <CreditsCard />

          {/* Brand Kit Card */}
          <Link
            to="/brand-kit"
            className="glass rounded-2xl p-4 flex items-center gap-3 hover:border-primary/50 transition"
          >
            <div
              className="w-11 h-11 rounded-xl border border-border grid place-items-center overflow-hidden shrink-0"
              style={{ background: brandKit?.primary_color ?? "var(--primary)" }}
            >
              {brandKit?.logo_url ? (
                <img src={brandKit.logo_url} alt="" className="w-full h-full object-contain" />
              ) : (
                <PaletteIcon className="w-5 h-5 text-white" />
              )}
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-foreground truncate">
                {brandKit?.name ?? "Set up your Brand Kit"}
              </div>
              <div className="text-xs text-muted-foreground truncate">
                {brandKit ? "Applied automatically to new creations" : "Logo, colours and tone — used everywhere"}
              </div>
            </div>
            <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0" />
          </Link>

          {/* Recent Activity Feed */}
          <section className="glass rounded-2xl p-5">
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-semibold text-foreground">Recent Activity</h3>
              <Link to="/analytics" className="text-xs font-medium text-primary hover:underline">
                View All →
              </Link>
            </div>
            {usageQ.isLoading ? (
              <div className="space-y-2 py-2">
                <div className="h-10 rounded-lg bg-secondary animate-pulse" />
                <div className="h-10 rounded-lg bg-secondary animate-pulse" />
              </div>
            ) : usageQ.data?.length ? (
              <ul className="divide-y divide-border">
                {usageQ.data.slice(0, 5).map((u) => (
                  <li key={u.id} className="flex items-center justify-between gap-3 py-2.5 text-xs">
                    <div className="min-w-0">
                      <div className="font-medium text-foreground truncate">{u.description ?? "Generation"}</div>
                      <div className="text-[11px] text-muted-foreground">
                        {new Date(u.created_at).toLocaleDateString()}
                      </div>
                    </div>
                    <span className="shrink-0 inline-flex items-center gap-1 text-xs font-semibold text-rose-500 dark:text-rose-400">
                      <Zap className="w-3 h-3" />−{u.credits_used}
                    </span>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="py-5 text-center">
                <TrendingUp className="w-6 h-6 mx-auto text-muted-foreground/60" />
                <p className="text-xs text-muted-foreground mt-2">No credit activity in the last 30 days.</p>
              </div>
            )}
          </section>
        </aside>
      </div>
    </div>
  );
}

function QuickActions() {
  const { canPath } = usePlanAccess();
  const openUpgrade = useUpgradeDialog();
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
      {QUICK_ACTIONS.filter((q) => !isHiddenPath(q.gate)).map((q) => {
        const lock = canPath(q.gate);
        return (
          <Link
            key={q.label}
            to={q.to as never}
            search={q.search as never}
            onClick={(e) => {
              if (!lock.allowed) {
                e.preventDefault();
                openUpgrade({ label: q.label, required: lock.required });
              }
            }}
            className="glass relative rounded-2xl p-3.5 flex flex-col items-start gap-2 hover:border-primary/50 hover:-translate-y-0.5 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <span className={`grid h-9 w-9 place-items-center rounded-xl border ${q.tone}`}>
              <q.icon className="h-4 w-4" />
            </span>
            <div>
              <div className="text-sm font-semibold text-foreground leading-tight">{q.label}</div>
              <div className="text-[11px] text-muted-foreground mt-0.5 leading-snug">{q.sub}</div>
            </div>
            {!lock.allowed && (
              <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-muted border border-border/70 px-1.5 py-0.5 text-[10px] font-semibold text-muted-foreground">
                <Lock className="h-2.5 w-2.5" /> {TIER_LABEL[lock.required]}
              </span>
            )}
          </Link>
        );
      })}
    </div>
  );
}

function CreditsCard() {
  const { data: access } = useAccess();
  if (!access) return null;
  if (access.unlimited) {
    return (
      <div className="glass rounded-2xl p-4 flex items-center gap-3">
        <Crown className="w-5 h-5 text-amber-500 shrink-0" />
        <div className="text-sm">
          <span className="font-semibold text-foreground">Unlimited credits</span>{" "}
          <span className="text-muted-foreground">— create freely.</span>
        </div>
      </div>
    );
  }
  const total = getAvailableCredits(access);
  const limit = Math.max(access.monthlyLimit, 1);
  const pct = Math.max(2, Math.min(100, Math.round((access.monthlyRemaining / limit) * 100)));
  return (
    <div className="glass rounded-2xl p-5 space-y-3">
      <div className="flex items-center justify-between">
        <div className="text-sm font-semibold text-foreground">Credits</div>
        <Link to="/pricing" className="text-xs font-semibold text-primary hover:underline">
          Upgrade
        </Link>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-3xl font-bold text-foreground [font-family:'Space_Grotesk',Inter,sans-serif]">
          {total.toLocaleString()}
        </span>
        <span className="text-xs text-muted-foreground">credits available</span>
      </div>
      <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
        <div className="h-full gradient-primary rounded-full" style={{ width: `${pct}%` }} />
      </div>
      <div className="text-xs text-muted-foreground space-y-0.5">
        <div>
          {access.monthlyRemaining.toLocaleString()} of {access.monthlyLimit.toLocaleString()} monthly left
          {access.balance > 0 ? ` · + ${access.balance.toLocaleString()} top-up` : ""}
        </div>
        <div className="flex items-center gap-1.5">
          <CalendarIcon className="w-3 h-3" />
          {access.renewsAt ? `Renews ${new Date(access.renewsAt).toLocaleDateString()}` : "Auto-renew off"}
        </div>
      </div>
      <Link
        to="/billing"
        className="block text-center rounded-xl border border-border bg-secondary py-2 text-xs font-semibold text-foreground hover:bg-accent transition"
      >
        Top up credits
      </Link>
    </div>
  );
}

function RecentProjectCard({ project }: { project: RecentProject }) {
  const deleteProject = useProjectDelete();
  async function del(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    await deleteProject({ id: project.id, title: project.title });
  }
  const st = STATUS[project.status ?? ""];
  return (
    <div className="relative group">
      <button
        type="button"
        onClick={del}
        aria-label={`Delete ${project.title}`}
        className="absolute top-2 right-2 z-10 opacity-0 group-hover:opacity-100 focus:opacity-100 transition rounded-lg bg-black/75 hover:bg-rose-600 text-white p-1.5"
      >
        <Trash2 className="w-3.5 h-3.5" />
      </button>
      <Link
        to="/projects/$id"
        params={{ id: project.id }}
        className="glass rounded-2xl overflow-hidden block hover:border-primary/50 transition h-full"
      >
        <ProjectThumbnail
          title={project.title}
          contentType={project.content_type}
          style={project.style}
          platform={project.platform}
          thumbnailUrl={project.thumbnail_url ?? project.cover_image_url ?? project.poster_url}
          status={project.status}
          aspect="landscape"
        />
        <div className="p-3 space-y-1.5">
          <div className="text-sm font-semibold text-foreground line-clamp-1">{project.title}</div>
          <div className="flex items-center justify-between gap-2 text-[11px]">
            {st ? (
              <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${st.cls}`}>
                {st.short}
              </span>
            ) : (
              <span className="text-muted-foreground">
                {TYPE_LABEL[project.content_type ?? ""] ?? "Project"}
              </span>
            )}
            <span className="text-muted-foreground truncate">
              {project.updated_at ? new Date(project.updated_at).toLocaleDateString() : ""}
            </span>
          </div>
        </div>
      </Link>
    </div>
  );
}

function TemplateTile({ template }: { template: TemplateRecord }) {
  const thumb = template.preview_image_url || template.poster_url;
  return (
    <Link
      to="/create"
      search={{ template: template.slug }}
      className="glass rounded-2xl overflow-hidden group hover:border-primary/50 transition flex flex-col"
    >
      <div className="relative aspect-video w-full bg-secondary overflow-hidden">
        {thumb ? (
          <img
            src={thumb}
            alt={template.alt_text || template.name}
            loading="lazy"
            className="h-full w-full object-cover group-hover:scale-[1.03] transition duration-300"
          />
        ) : (
          <div className="h-full w-full gradient-primary opacity-80 grid place-items-center">
            <Play className="w-7 h-7 text-white" />
          </div>
        )}
        <div className="absolute inset-x-0 bottom-0 h-10 bg-gradient-to-t from-black/75 to-transparent" />
        <span className="absolute top-2 left-2 rounded-full bg-black/65 backdrop-blur px-2 py-0.5 text-[10px] font-semibold text-white">
          {template.category}
        </span>
      </div>
      <div className="p-3 flex items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-semibold text-foreground truncate">{template.name}</div>
          <div className="text-[11px] text-muted-foreground truncate">
            {template.platform || template.aspect_ratio || "Ready to customize"}
          </div>
        </div>
        <ArrowRight className="w-3.5 h-3.5 text-muted-foreground group-hover:text-primary shrink-0" />
      </div>
    </Link>
  );
}

function PlatformIcon({ platform }: { platform: string }) {
  const p = platform.toLowerCase();
  if (p.includes("youtube")) {
    return (
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-rose-500/15 text-rose-500">
        <Youtube className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (p.includes("instagram")) {
    return (
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-pink-500/15 text-pink-500">
        <Instagram className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (p.includes("facebook")) {
    return (
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-blue-500/15 text-blue-500">
        <Facebook className="w-3.5 h-3.5" />
      </span>
    );
  }
  if (p.includes("linkedin")) {
    return (
      <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-sky-500/15 text-sky-500">
        <Linkedin className="w-3.5 h-3.5" />
      </span>
    );
  }
  return (
    <span className="grid h-7 w-7 shrink-0 place-items-center rounded-lg bg-primary/15 text-primary">
      <Target className="w-3.5 h-3.5" />
    </span>
  );
}
