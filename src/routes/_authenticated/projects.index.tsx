import { useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  Archive,
  ArchiveRestore,
  Copy,
  Edit3,
  Folder,
  FolderKanban,
  FolderPlus,
  LayoutGrid,
  List,
  MoreVertical,
  Palette,
  Plus,
  Search,
  Sparkles,
  Star,
  Trash2,
  User,
} from "lucide-react";
import { useAccess } from "@/lib/access";
import { listBrandKitsFn } from "@/lib/brand-kit.functions";
import { useProjectDelete } from "@/hooks/use-project-delete";
import { ProjectThumbnail } from "@/components/project-thumbnail";
import { PROJECT_STATUS_BADGE, PROJECT_TYPE_LABEL } from "@/lib/project-status";
import { promptDialog } from "@/components/prompt-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  DEFAULT_FOLDERS,
  deleteLocalWorkspaceProject,
  duplicateWorkspaceProject,
  listWorkspaceProjects,
  suggestFolderForType,
  updateProjectMetaAndFields,
  type WorkspaceProject,
} from "@/lib/project-workspace";
import {
  EmptyState,
  ErrorRetryState,
  MockDataBadge,
} from "@/components/studio/page-primitives";
import { TeamProjectCollabPanel } from "@/components/enterprise/TeamProjectCollabPanel";

export const Route = createFileRoute("/_authenticated/projects/")({
  component: ProjectsWorkspacePage,
});

type ViewTab = "all" | "favorites" | "mine" | "archived";
type SortBy = "updated" | "created" | "title" | "status";

const LIFECYCLE_PILLS: Array<{ id: string; label: string; match: (s: string) => boolean }> = [
  { id: "all", label: "All", match: () => true },
  { id: "draft", label: "Draft", match: (s) => s === "draft" },
  { id: "generating", label: "Generating", match: (s) => s === "generating" },
  { id: "editing", label: "Editing", match: (s) => s === "editing" },
  { id: "rendering", label: "Rendering", match: (s) => s === "rendering" },
  { id: "review_required", label: "Review Required", match: (s) => s === "review_required" },
  {
    id: "approved",
    label: "Approved / Ready",
    match: (s) => ["approved", "generated", "completed", "fallback_ready"].includes(s),
  },
  { id: "scheduled", label: "Scheduled", match: (s) => s === "scheduled" },
  { id: "published", label: "Published", match: (s) => s === "published" },
  { id: "failed", label: "Failed", match: (s) => s === "failed" },
];

const CUSTOM_FOLDERS_KEY = "cf:workspace:folders";

function readCustomFolders(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(CUSTOM_FOLDERS_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

function writeCustomFolders(folders: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(CUSTOM_FOLDERS_KEY, JSON.stringify(folders));
  } catch {
    /* ignore */
  }
}

function normalizedStatus(raw: string | null | undefined): string {
  return (raw ?? "draft").toLowerCase();
}

function ProjectsWorkspacePage() {
  const { data: access } = useAccess();
  const userId = access?.userId;
  const qc = useQueryClient();
  const deleteProject = useProjectDelete();
  const listBrandKits = useServerFn(listBrandKitsFn);

  const [viewTab, setViewTab] = useState<ViewTab>("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [folderFilter, setFolderFilter] = useState("all");
  const [brandFilter, setBrandFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [sortBy, setSortBy] = useState<SortBy>("updated");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [customFolders, setCustomFolders] = useState<string[]>(() => readCustomFolders());
  const [busyId, setBusyId] = useState<string | null>(null);

  const projectsQ = useQuery({
    queryKey: ["workspace-projects", userId],
    enabled: !!userId,
    queryFn: () => listWorkspaceProjects(userId!),
  });

  const brandKitsQ = useQuery({
    queryKey: ["brand-kits"],
    queryFn: () => listBrandKits(),
  });

  const allProjects = useMemo(() => projectsQ.data ?? [], [projectsQ.data]);

  const foldersList = useMemo(() => {
    const set = new Set<string>([...DEFAULT_FOLDERS, ...customFolders]);
    for (const p of allProjects) {
      if (p.metadata.folder) set.add(p.metadata.folder);
    }
    return Array.from(set);
  }, [customFolders, allProjects]);

  const brandsList = useMemo(() => {
    const set = new Set<string>();
    for (const b of brandKitsQ.data ?? []) {
      if (b.name) set.add(b.name);
    }
    for (const p of allProjects) {
      if (p.brand) set.add(p.brand);
    }
    return Array.from(set);
  }, [brandKitsQ.data, allProjects]);

  const tabCounts = useMemo(() => {
    const active = allProjects.filter((p) => !p.metadata.archived);
    const archived = allProjects.filter((p) => !!p.metadata.archived);
    const favorites = active.filter((p) => !!p.metadata.favorite);
    return {
      all: active.length,
      favorites: favorites.length,
      mine: active.length,
      archived: archived.length,
    };
  }, [allProjects]);

  const baseForStatus = useMemo(() => {
    return allProjects.filter((p) => {
      const archived = !!p.metadata.archived;
      if (viewTab === "archived") return archived;
      if (archived) return false;
      if (viewTab === "favorites") return !!p.metadata.favorite;
      return true;
    });
  }, [allProjects, viewTab]);

  const filteredProjects = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const statusMatcher = LIFECYCLE_PILLS.find((s) => s.id === statusFilter)?.match ?? (() => true);

    const list = baseForStatus.filter((p) => {
      if (!statusMatcher(normalizedStatus(p.status))) return false;
      const pFolder = p.metadata.folder || suggestFolderForType(p.content_type, p.platform);
      if (folderFilter !== "all" && folderFilter !== "archive" && pFolder !== folderFilter) return false;
      if (brandFilter !== "all" && (p.brand ?? "") !== brandFilter) return false;
      if (q) {
        const hay = `${p.title} ${p.topic ?? ""} ${p.language ?? ""} ${p.platform ?? ""} ${p.content_type ?? ""}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    const sorted = [...list];
    sorted.sort((a, b) => {
      if (sortBy === "title") return a.title.localeCompare(b.title);
      if (sortBy === "status") return normalizedStatus(a.status).localeCompare(normalizedStatus(b.status));
      if (sortBy === "created") return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
      return new Date(b.updated_at).getTime() - new Date(a.updated_at).getTime();
    });
    return sorted;
  }, [baseForStatus, statusFilter, folderFilter, brandFilter, searchQuery, sortBy]);

  async function refreshAll() {
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["workspace-projects"] }),
      qc.invalidateQueries({ queryKey: ["dashboard-recent-projects"] }),
      qc.invalidateQueries({ queryKey: ["dashboard-counts"] }),
      qc.invalidateQueries({ queryKey: ["projects-section"] }),
      qc.invalidateQueries({ queryKey: ["module-counts"] }),
    ]);
  }

  async function handleToggleFavorite(project: WorkspaceProject) {
    setBusyId(project.id);
    try {
      await updateProjectMetaAndFields(project, {
        metadataPatch: { favorite: !project.metadata.favorite },
      });
      await refreshAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update favorite");
    } finally {
      setBusyId(null);
    }
  }

  async function handleRename(project: WorkspaceProject) {
    const next = await promptDialog({
      title: "Rename project",
      description: "Enter a new name for this project.",
      defaultValue: project.title,
      confirmText: "Rename",
    });
    if (!next || !next.trim() || next.trim() === project.title) return;
    setBusyId(project.id);
    try {
      await updateProjectMetaAndFields(project, { title: next.trim().slice(0, 100) });
      toast.success("Project renamed");
      await refreshAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not rename project");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDuplicate(project: WorkspaceProject) {
    setBusyId(project.id);
    try {
      const copy = await duplicateWorkspaceProject(project);
      toast.success(`Duplicated as "${copy.title}"`);
      await refreshAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not duplicate project");
    } finally {
      setBusyId(null);
    }
  }

  async function handleArchiveToggle(project: WorkspaceProject) {
    const nextArchived = !project.metadata.archived;
    setBusyId(project.id);
    try {
      await updateProjectMetaAndFields(project, {
        metadataPatch: { archived: nextArchived },
      });
      toast.success(nextArchived ? "Project archived" : "Project restored from archive");
      await refreshAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not update archive status");
    } finally {
      setBusyId(null);
    }
  }

  async function handleMoveFolder(project: WorkspaceProject, targetFolder: string) {
    setBusyId(project.id);
    try {
      await updateProjectMetaAndFields(project, {
        metadataPatch: { folder: targetFolder },
      });
      toast.success(`Moved to ${targetFolder}`);
      await refreshAll();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not move project");
    } finally {
      setBusyId(null);
    }
  }

  async function handleDelete(project: WorkspaceProject) {
    if (project._localOnly && userId) {
      deleteLocalWorkspaceProject(userId, project.id);
      toast.success(`Deleted local draft "${project.title}"`);
      await refreshAll();
      return;
    }
    await deleteProject({ id: project.id, title: project.title });
  }

  async function handleAddFolder() {
    const name = await promptDialog({
      title: "New folder",
      description: "Organize projects into a workspace folder.",
      defaultValue: "",
      confirmText: "Create folder",
    });
    const clean = name?.trim();
    if (!clean) return;
    if (!foldersList.includes(clean)) {
      const next = [...customFolders, clean];
      setCustomFolders(next);
      writeCustomFolders(next);
    }
    setFolderFilter(clean);
    toast.success(`Folder "${clean}" ready`);
  }

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-primary/15 text-primary border border-primary/25">
            <FolderKanban className="w-5 h-5" />
          </span>
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">Projects</h1>
            <p className="text-sm text-muted-foreground mt-0.5">
              Manage, edit, duplicate, archive, and track all your content production projects.
            </p>
          </div>
        </div>
        <Link
          to="/create"
          className="inline-flex items-center gap-2 self-start sm:self-auto rounded-xl gradient-primary text-white px-4 py-2.5 text-sm font-semibold shadow-[var(--shadow-glow)] hover:brightness-110 transition"
        >
          <Plus className="w-4 h-4" /> Create Project
        </Link>
      </div>

      {/* Top View Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {(
          [
            { id: "all", label: "All Projects", count: tabCounts.all, icon: FolderKanban },
            { id: "favorites", label: "Favorites", count: tabCounts.favorites, icon: Star },
            { id: "mine", label: "My Projects", count: tabCounts.mine, icon: User },
            { id: "archived", label: "Archived", count: tabCounts.archived, icon: Archive },
          ] as const
        ).map((tab) => {
          const active = viewTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setViewTab(tab.id);
                if (tab.id === "archived") setFolderFilter("all");
              }}
              className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition border ${
                active
                  ? "gradient-primary text-white border-transparent shadow-[var(--shadow-glow)]"
                  : "border-border bg-card text-muted-foreground hover:text-foreground hover:bg-accent/60"
              }`}
            >
              <tab.icon className="w-3.5 h-3.5" />
              <span>{tab.label}</span>
              <span
                className={`rounded-full px-1.5 py-0.5 text-[10px] ${
                  active ? "bg-white/25 text-white" : "bg-secondary text-muted-foreground"
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Lifecycle Status Pills */}
      <div className="flex flex-wrap items-center gap-1.5">
        {LIFECYCLE_PILLS.map((pill) => {
          const count = baseForStatus.filter((p) => pill.match(normalizedStatus(p.status))).length;
          const active = statusFilter === pill.id;
          return (
            <button
              key={pill.id}
              type="button"
              onClick={() => setStatusFilter(pill.id)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-medium border transition ${
                active
                  ? "border-primary bg-primary/15 text-primary font-semibold"
                  : "border-border bg-card text-muted-foreground hover:text-foreground hover:bg-accent/60"
              }`}
            >
              <span>{pill.label}</span>
              <span className="text-[10px] opacity-80">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Main 2-column Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-[240px_minmax(0,1fr)] gap-5 items-start">
        {/* Left Sidebar: Folders, Brands, Summary */}
        <aside className="space-y-4">
          {/* Folders */}
          <section className="glass rounded-2xl p-3.5 space-y-2">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Folders
              </h2>
              <button
                type="button"
                onClick={handleAddFolder}
                aria-label="Create folder"
                title="Create folder"
                className="rounded-lg p-1 text-muted-foreground hover:text-foreground hover:bg-accent transition"
              >
                <FolderPlus className="w-3.5 h-3.5" />
              </button>
            </div>
            <ul className="space-y-0.5 text-xs">
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setFolderFilter("all");
                    if (viewTab === "archived") setViewTab("all");
                  }}
                  className={`w-full flex items-center justify-between rounded-lg px-2.5 py-2 font-medium transition ${
                    folderFilter === "all" && viewTab !== "archived"
                      ? "gradient-primary text-white"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent/60"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Folder className="w-3.5 h-3.5 shrink-0" /> All Projects
                  </span>
                  <span className="text-[10px] opacity-80">{tabCounts.all}</span>
                </button>
              </li>
              {foldersList.map((f) => {
                const count = allProjects.filter(
                  (p) =>
                    !p.metadata.archived &&
                    (p.metadata.folder || suggestFolderForType(p.content_type, p.platform)) === f,
                ).length;
                const active = folderFilter === f && viewTab !== "archived";
                return (
                  <li key={f}>
                    <button
                      type="button"
                      onClick={() => {
                        setFolderFilter(f);
                        if (viewTab === "archived") setViewTab("all");
                      }}
                      className={`w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 font-medium transition ${
                        active
                          ? "bg-primary/15 text-primary"
                          : "text-muted-foreground hover:text-foreground hover:bg-accent/60"
                      }`}
                    >
                      <span className="flex items-center gap-2 truncate">
                        <Folder className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate">{f}</span>
                      </span>
                      <span className="text-[10px] opacity-80">{count}</span>
                    </button>
                  </li>
                );
              })}
              <li>
                <button
                  type="button"
                  onClick={() => {
                    setViewTab("archived");
                    setFolderFilter("all");
                  }}
                  className={`w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 font-medium transition ${
                    viewTab === "archived"
                      ? "bg-primary/15 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent/60"
                  }`}
                >
                  <span className="flex items-center gap-2 truncate">
                    <Archive className="w-3.5 h-3.5 shrink-0" /> Archive
                  </span>
                  <span className="text-[10px] opacity-80">{tabCounts.archived}</span>
                </button>
              </li>
            </ul>
          </section>

          {/* Brands / Channels */}
          <section className="glass rounded-2xl p-3.5 space-y-2">
            <div className="flex items-center justify-between px-1">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                Brands
              </h2>
              <Link
                to="/brand-kit"
                aria-label="Manage Brand Kits"
                title="Manage Brand Kits"
                className="rounded-lg p-1 text-muted-foreground hover:text-foreground hover:bg-accent transition"
              >
                <Plus className="w-3.5 h-3.5" />
              </Link>
            </div>
            <div className="space-y-1 text-xs">
              <button
                type="button"
                onClick={() => setBrandFilter("all")}
                className={`w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 font-medium transition ${
                  brandFilter === "all"
                    ? "bg-primary/15 text-primary"
                    : "text-muted-foreground hover:text-foreground hover:bg-accent/60"
                }`}
              >
                <span className="flex items-center gap-2">
                  <Palette className="w-3.5 h-3.5" /> All Brands
                </span>
              </button>
              {brandsList.map((b) => (
                <button
                  key={b}
                  type="button"
                  onClick={() => setBrandFilter(b)}
                  className={`w-full flex items-center justify-between rounded-lg px-2.5 py-1.5 font-medium transition ${
                    brandFilter === b
                      ? "bg-primary/15 text-primary"
                      : "text-muted-foreground hover:text-foreground hover:bg-accent/60"
                  }`}
                >
                  <span className="truncate">{b}</span>
                </button>
              ))}
              {brandsList.length === 0 && (
                <Link
                  to="/brand-kit"
                  className="block rounded-lg border border-dashed border-border px-2.5 py-2 text-[11px] text-muted-foreground hover:text-foreground transition"
                >
                  + Set up Brand Kit
                </Link>
              )}
            </div>
          </section>

          {/* Workspace Summary */}
          <section className="glass rounded-2xl p-3.5 space-y-1.5 text-xs">
            <div className="font-semibold text-foreground">Workspace Summary</div>
            <div className="flex justify-between text-muted-foreground">
              <span>Active projects</span>
              <span className="font-semibold text-foreground">{tabCounts.all}</span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Drafts</span>
              <span className="font-semibold text-foreground">
                {allProjects.filter((p) => normalizedStatus(p.status) === "draft" && !p.metadata.archived).length}
              </span>
            </div>
            <div className="flex justify-between text-muted-foreground">
              <span>Archived</span>
              <span className="font-semibold text-foreground">{tabCounts.archived}</span>
            </div>
          </section>
        </aside>

        {/* Right Main Projects Area */}
        <div className="min-w-0 space-y-4">
          {/* Search + Brand + Sort + Grid/List toolbar */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search projects by name, topic, or language…"
                aria-label="Search projects"
                className="input-base pl-9 h-9"
              />
            </div>

            {brandsList.length > 0 && (
              <select
                value={brandFilter}
                onChange={(e) => setBrandFilter(e.target.value)}
                aria-label="Filter by brand"
                className="input-base w-auto h-9 text-xs"
              >
                <option value="all">Brand: All</option>
                {brandsList.map((b) => (
                  <option key={b} value={b}>
                    {b}
                  </option>
                ))}
              </select>
            )}

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as SortBy)}
              aria-label="Sort projects"
              className="input-base w-auto h-9 text-xs"
            >
              <option value="updated">Sort: Last Modified</option>
              <option value="created">Sort: Newest Created</option>
              <option value="title">Sort: Name (A–Z)</option>
              <option value="status">Sort: Status</option>
            </select>

            <div className="inline-flex rounded-xl border border-border bg-card p-0.5">
              <button
                type="button"
                aria-label="Grid view"
                aria-pressed={viewMode === "grid"}
                onClick={() => setViewMode("grid")}
                className={`rounded-lg p-1.5 transition ${
                  viewMode === "grid"
                    ? "gradient-primary text-white"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <LayoutGrid className="w-4 h-4" />
              </button>
              <button
                type="button"
                aria-label="List view"
                aria-pressed={viewMode === "list"}
                onClick={() => setViewMode("list")}
                className={`rounded-lg p-1.5 transition ${
                  viewMode === "list"
                    ? "gradient-primary text-white"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <List className="w-4 h-4" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>
              Showing <strong className="text-foreground">{filteredProjects.length}</strong> of{" "}
              {baseForStatus.length} projects
            </span>
            {(folderFilter !== "all" || statusFilter !== "all" || brandFilter !== "all" || searchQuery) && (
              <button
                type="button"
                onClick={() => {
                  setFolderFilter("all");
                  setStatusFilter("all");
                  setBrandFilter("all");
                  setSearchQuery("");
                }}
                className="text-primary hover:underline font-medium"
              >
                Clear filters
              </button>
            )}
          </div>

          {projectsQ.isLoading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="glass rounded-2xl h-64 animate-pulse" />
              ))}
            </div>
          ) : projectsQ.isError ? (
            <ErrorRetryState
              title="Could not load projects"
              message={projectsQ.error instanceof Error ? projectsQ.error.message : "Unknown error"}
              onRetry={() => void projectsQ.refetch()}
            />
          ) : filteredProjects.length === 0 ? (
            <EmptyState
              icon={Sparkles}
              title={allProjects.length ? "No matching projects" : "No projects yet"}
              description={
                allProjects.length
                  ? "Adjust your filters or search query, or create a new project."
                  : "Create your first draft or video project to organize and edit it here."
              }
              action={
                <Link
                  to="/create"
                  className="inline-flex items-center gap-2 rounded-xl gradient-primary px-4 py-2 text-xs font-semibold text-white shadow-[var(--shadow-glow)]"
                >
                  <Plus className="w-3.5 h-3.5" /> Create New Project
                </Link>
              }
            />
          ) : viewMode === "grid" ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
              {filteredProjects.map((project) => {
                const st = PROJECT_STATUS_BADGE[normalizedStatus(project.status)] ?? PROJECT_STATUS_BADGE.draft;
                const folderName =
                  project.metadata.folder || suggestFolderForType(project.content_type, project.platform);
                return (
                  <article
                    key={project.id}
                    className="glass rounded-2xl overflow-hidden flex flex-col hover:border-primary/50 transition group"
                  >
                    <div className="relative">
                      <Link to="/projects/$id" params={{ id: project.id }} className="block">
                        <ProjectThumbnail
                          title={project.title}
                          contentType={project.content_type}
                          style={project.style}
                          platform={project.platform}
                          thumbnailUrl={project.thumbnail_url ?? project.cover_image_url ?? project.poster_url}
                          status={project.status}
                          aspect="landscape"
                        />
                      </Link>
                      <button
                        type="button"
                        disabled={busyId === project.id}
                        onClick={() => void handleToggleFavorite(project)}
                        aria-label={project.metadata.favorite ? "Remove from favorites" : "Add to favorites"}
                        className={`absolute top-2 right-2 z-10 grid h-7 w-7 place-items-center rounded-full backdrop-blur transition ${
                          project.metadata.favorite
                            ? "bg-amber-400 text-slate-950 shadow"
                            : "bg-black/55 text-white/80 hover:bg-black/80 hover:text-amber-300"
                        }`}
                      >
                        <Star
                          className="w-3.5 h-3.5"
                          fill={project.metadata.favorite ? "currentColor" : "none"}
                        />
                      </button>
                    </div>

                    <div className="p-3.5 flex-1 flex flex-col gap-2.5">
                      <div className="space-y-1">
                        <div className="flex items-start justify-between gap-2">
                          <Link
                            to="/projects/$id"
                            params={{ id: project.id }}
                            className="text-sm font-semibold text-foreground hover:text-primary line-clamp-1 transition"
                          >
                            {project.title}
                          </Link>
                          {project._localOnly && <MockDataBadge label="Local Draft" />}
                        </div>
                        <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                          <span className="capitalize">
                            {project.platform || "multi"} ·{" "}
                            {PROJECT_TYPE_LABEL[project.content_type ?? ""] ?? "Project"}
                          </span>
                          <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${st.cls}`}>
                            {st.short}
                          </span>
                        </div>
                        <div className="text-[11px] text-muted-foreground">
                          {folderName} · Updated {new Date(project.updated_at).toLocaleDateString()}
                        </div>
                      </div>

                      <div className="mt-auto pt-1 flex items-center gap-2">
                        <Link
                          to="/projects/$id"
                          params={{ id: project.id }}
                          className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-secondary/75 hover:bg-accent hover:border-primary/40 py-2 text-xs font-semibold text-foreground transition"
                        >
                          <Edit3 className="w-3.5 h-3.5" /> Continue Editing
                        </Link>
                        <ProjectActionsMenu
                          project={project}
                          folders={foldersList}
                          onRename={() => void handleRename(project)}
                          onDuplicate={() => void handleDuplicate(project)}
                          onArchive={() => void handleArchiveToggle(project)}
                          onMoveFolder={(f) => void handleMoveFolder(project, f)}
                          onDelete={() => void handleDelete(project)}
                        />
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="glass rounded-2xl overflow-hidden divide-y divide-border">
              {filteredProjects.map((project) => {
                const st = PROJECT_STATUS_BADGE[normalizedStatus(project.status)] ?? PROJECT_STATUS_BADGE.draft;
                return (
                  <div
                    key={project.id}
                    className="p-3.5 flex flex-wrap sm:flex-nowrap items-center gap-3.5 hover:bg-accent/40 transition"
                  >
                    <Link
                      to="/projects/$id"
                      params={{ id: project.id }}
                      className="w-24 shrink-0 overflow-hidden rounded-lg"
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
                    </Link>

                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex items-center gap-2">
                        <Link
                          to="/projects/$id"
                          params={{ id: project.id }}
                          className="text-sm font-semibold text-foreground hover:text-primary truncate"
                        >
                          {project.title}
                        </Link>
                        {project._localOnly && <MockDataBadge label="Local Draft" />}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                        <span>{PROJECT_TYPE_LABEL[project.content_type ?? ""] ?? "Project"}</span>
                        <span>·</span>
                        <span className="capitalize">{project.platform || "multi"}</span>
                        {project.language && (
                          <>
                            <span>·</span>
                            <span>{project.language}</span>
                          </>
                        )}
                        <span>·</span>
                        <span>Updated {new Date(project.updated_at).toLocaleDateString()}</span>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      <span className={`inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${st.cls}`}>
                        {st.short}
                      </span>
                      <button
                        type="button"
                        onClick={() => void handleToggleFavorite(project)}
                        aria-label={project.metadata.favorite ? "Unfavorite" : "Favorite"}
                        className={`p-1.5 rounded-lg transition ${
                          project.metadata.favorite
                            ? "text-amber-400"
                            : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        <Star
                          className="w-4 h-4"
                          fill={project.metadata.favorite ? "currentColor" : "none"}
                        />
                      </button>
                      <Link
                        to="/projects/$id"
                        params={{ id: project.id }}
                        className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-secondary px-3 py-1.5 text-xs font-semibold hover:bg-accent transition"
                      >
                        Continue Editing
                      </Link>
                      <ProjectActionsMenu
                        project={project}
                        folders={foldersList}
                        onRename={() => void handleRename(project)}
                        onDuplicate={() => void handleDuplicate(project)}
                        onArchive={() => void handleArchiveToggle(project)}
                        onMoveFolder={(f) => void handleMoveFolder(project, f)}
                        onDelete={() => void handleDelete(project)}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
      <TeamProjectCollabPanel />
    </div>
  );
}

function ProjectActionsMenu({
  project,
  folders,
  onRename,
  onDuplicate,
  onArchive,
  onMoveFolder,
  onDelete,
}: {
  project: WorkspaceProject;
  folders: string[];
  onRename: () => void;
  onDuplicate: () => void;
  onArchive: () => void;
  onMoveFolder: (folder: string) => void;
  onDelete: () => void;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <button
          type="button"
          aria-label={`Actions for ${project.title}`}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-xl border border-border bg-secondary/75 hover:bg-accent text-muted-foreground hover:text-foreground transition"
        >
          <MoreVertical className="w-4 h-4" />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">
        <DropdownMenuItem asChild>
          <Link to="/projects/$id" params={{ id: project.id }}>
            <Edit3 className="mr-2 h-4 w-4" /> Continue Editing
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onDuplicate}>
          <Copy className="mr-2 h-4 w-4" /> Duplicate
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onRename}>
          <Edit3 className="mr-2 h-4 w-4" /> Rename
        </DropdownMenuItem>
        <DropdownMenuItem onSelect={onArchive}>
          {project.metadata.archived ? (
            <>
              <ArchiveRestore className="mr-2 h-4 w-4" /> Restore from Archive
            </>
          ) : (
            <>
              <Archive className="mr-2 h-4 w-4" /> Archive
            </>
          )}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <div className="px-2 py-1 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Move to Folder
        </div>
        {folders.slice(0, 5).map((f) => (
          <DropdownMenuItem key={f} onSelect={() => onMoveFolder(f)}>
            <Folder className="mr-2 h-3.5 w-3.5" /> {f}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={onDelete} className="text-destructive focus:text-destructive">
          <Trash2 className="mr-2 h-4 w-4" /> Delete
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
