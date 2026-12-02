/**
 * Screen 11 — Character Studio (/characters).
 *
 * Matches `design-references/11-Character-Studio/Dark.png` + token-derived Light/Mobile:
 *  - Left panel: Searchable/filterable Character Library (All / Favorites / Category / Tag / Grid-List)
 *  - Right panel: 6-tab Character Inspector (Overview, Appearance, Expressions, Poses, Clothing, 9-View Reference Sheet)
 *  - Real-person likeness consent & provenance tracking
 *  - Character versioning, cross-project usage tracking, and safe deletion blocking when referenced
 *  - Truthfulness: never fabricates live biometric similarity %; displays targets/measurement limits honestly
 */
import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertTriangle,
  Check,
  Copy,
  Edit3,
  Heart,
  History,
  LayoutGrid,
  List,
  Lock,
  Plus,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserCheck,
  Users,
} from "lucide-react";
import { useAccess } from "@/lib/access";
import { STYLES } from "@/lib/constants";
import { confirmDialog } from "@/components/confirm-dialog";
import { listWorkspaceProjects } from "@/lib/project-workspace";
import {
  canDeleteStudioCharacter,
  createNewStudioCharacter,
  routeProductionEngine,
  type CharacterCategory,
  type CharacterReferenceViewKey,
  type StudioCharacter,
} from "@/lib/production";
import {
  deleteStudioCharacterLocal,
  listStudioCharacters,
  saveStudioCharacter,
} from "@/lib/production/studio-workspace-store";
import { MockDataBadge } from "@/components/studio/page-primitives";

export const Route = createFileRoute("/_authenticated/characters")({
  component: CharacterStudioPage,
});

const CATEGORY_OPTIONS: Array<{ id: CharacterCategory; label: string }> = [
  { id: "animated", label: "Animated Character" },
  { id: "mascot", label: "Brand Mascot" },
  { id: "human", label: "Fictional Human" },
  { id: "animal", label: "Animal" },
  { id: "talking_object", label: "Talking Object" },
];

const REFERENCE_VIEWS: Array<{ key: CharacterReferenceViewKey; label: string }> = [
  { key: "front", label: "Front View" },
  { key: "side", label: "Side Profile" },
  { key: "three_quarter", label: "3/4 View" },
  { key: "full_body", label: "Full Body" },
  { key: "closeup", label: "Close-Up" },
  { key: "neutral", label: "Neutral Expression" },
  { key: "expression_happy", label: "Expression Sheet" },
  { key: "pose_action", label: "Pose Variation" },
  { key: "clothing_alt", label: "Clothing Variation" },
];

type InspectorTab = "overview" | "appearance" | "expressions" | "poses" | "clothing" | "references";

function CharacterStudioPage() {
  const qc = useQueryClient();
  const { data: access } = useAccess();
  const userId = access?.userId ?? "local";

  const [characters, setCharacters] = useState<StudioCharacter[]>([]);
  const [selectedId, setSelectedId] = useState<string>("");
  const [tab, setTab] = useState<InspectorTab>("overview");
  const [search, setSearch] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<"all" | CharacterCategory>("all");
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [newName, setNewName] = useState("");

  const charsQ = useQuery({
    queryKey: ["studio-characters", userId],
    queryFn: () => listStudioCharacters(userId),
  });

  const projectsQ = useQuery({
    queryKey: ["workspace-projects", userId],
    enabled: !!access?.userId,
    queryFn: () => listWorkspaceProjects(access!.userId),
  });

  useEffect(() => {
    if (!charsQ.data) return;
    if (charsQ.data.length === 0) {
      const seed = createNewStudioCharacter({
        ownerId: userId,
        name: "Kiran · AI Educator Mascot",
        category: "mascot",
        artStyle: "pixar",
      });
      setCharacters([seed]);
      setSelectedId(seed.id);
      void saveStudioCharacter(userId, seed);
    } else {
      setCharacters(charsQ.data);
      setSelectedId((prev) => (charsQ.data.some((c) => c.id === prev) ? prev : charsQ.data[0].id));
    }
  }, [charsQ.data, userId]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return characters.filter((c) => {
      if (onlyFavorites && !c.favorite) return false;
      if (categoryFilter !== "all" && c.category !== categoryFilter) return false;
      if (!q) return true;
      return c.name.toLowerCase().includes(q) || c.role.toLowerCase().includes(q) || c.appearance.toLowerCase().includes(q);
    });
  }, [characters, onlyFavorites, categoryFilter, search]);

  const active = useMemo(
    () => characters.find((c) => c.id === selectedId) ?? characters[0] ?? null,
    [characters, selectedId],
  );

  const flowCharDecision = useMemo(
    () =>
      routeProductionEngine(
        {
          capability: "character_consistency",
          productionMode: "native",
          qualityStrategy: "economy",
          language: "en",
          userTier: (access?.plan?.toLowerCase() as "free" | "starter" | "creator" | "pro") || "free",
        },
        {
          envPresent: {},
          hasNvidiaGpu: false,
          availableVramGb: 0,
          hasFfmpeg: true,
          allowLiveExternalApis: false,
          allowMockEngines: true,
        },
      ),
    [access?.plan],
  );

  async function persistCharacter(updated: StudioCharacter) {
    const next = await saveStudioCharacter(userId, { ...updated, updatedAt: new Date().toISOString() });
    setCharacters(next);
    await qc.invalidateQueries({ queryKey: ["studio-characters", userId] });
  }

  async function handleCreate() {
    const name = newName.trim() || `Character ${characters.length + 1}`;
    const created = createNewStudioCharacter({ ownerId: userId, name });
    setNewName("");
    await persistCharacter(created);
    setSelectedId(created.id);
    toast.success(`Created "${created.name}"`);
  }

  async function handleDuplicate(c: StudioCharacter) {
    const copy: StudioCharacter = {
      ...structuredClone(c),
      id: `chr_${crypto.randomUUID().slice(0, 8)}`,
      name: `${c.name} (Copy)`,
      usedInProjectIds: [],
      status: "draft",
      updatedAt: new Date().toISOString(),
    };
    await persistCharacter(copy);
    setSelectedId(copy.id);
    toast.success(`Duplicated "${c.name}"`);
  }

  async function handleDelete(c: StudioCharacter) {
    const check = canDeleteStudioCharacter(c, userId);
    if (!check.allowed) {
      toast.error(check.reason ?? "Cannot delete referenced character.");
      return;
    }
    const ok = await confirmDialog({
      title: `Delete "${c.name}"?`,
      description: "Archived characters remain safe for existing projects; deletion removes unreferenced characters.",
      confirmText: "Delete Character",
      tone: "destructive",
    });
    if (!ok) return;
    const next = deleteStudioCharacterLocal(userId, c.id);
    setCharacters(next);
    setSelectedId(next[0]?.id ?? "");
    toast.success(`Deleted "${c.name}"`);
  }

  function saveNewVersion() {
    if (!active) return;
    const num = (active.versions[0]?.versionNumber ?? active.versions.length) + 1;
    const updated: StudioCharacter = {
      ...active,
      versions: [
        {
          versionId: `cv_${crypto.randomUUID().slice(0, 6)}`,
          versionNumber: num,
          savedAt: new Date().toISOString(),
          appearanceSummary: active.appearance,
          clothing: active.clothing,
        },
        ...active.versions,
      ].slice(0, 15),
    };
    void persistCharacter(updated);
    toast.success(`Saved character version v${num}`);
  }

  function handleUploadReference(viewKey: CharacterReferenceViewKey, files: FileList | null) {
    if (!files?.length || !active) return;
    const file = files[0];
    if (!file.type.startsWith("image/") || file.size > 4 * 1024 * 1024) {
      toast.error("Please upload PNG/JPG/WebP under 4 MB.");
      return;
    }
    if (active.isRealPersonLikeness && !active.consentAttested) {
      toast.error("Please attest rights/consent for real-person reference images before uploading.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const assetId = `ast_${viewKey}_${Date.now()}`;
      const updated: StudioCharacter = {
        ...active,
        referencedAssetIds: [...new Set([...active.referencedAssetIds, assetId])],
        referenceSheet: {
          ...active.referenceSheet,
          [viewKey]: { assetId, url: String(reader.result), approved: true },
        },
      };
      void persistCharacter(updated);
      toast.success(`Saved ${viewKey.replace("_", " ")} reference asset`);
    };
    reader.readAsDataURL(file);
  }

  function toggleProjectUsage(pid: string) {
    if (!active) return;
    const exists = active.usedInProjectIds.includes(pid);
    const updated: StudioCharacter = {
      ...active,
      usedInProjectIds: exists
        ? active.usedInProjectIds.filter((x) => x !== pid)
        : [...active.usedInProjectIds, pid],
    };
    void persistCharacter(updated);
  }

  const refCount = active ? Object.keys(active.referenceSheet).length : 0;

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl gradient-primary text-white shadow-[var(--shadow-glow)]">
            <Users className="w-5 h-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                Character Studio
              </h1>
              <MockDataBadge label="Reusable Bible & Consent Guarded" />
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Build reusable characters, 9-view reference sheets, and scene-level consistency specs shared across studios.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            placeholder="New character name…"
            aria-label="New character name"
            className="input-base h-9 w-48 text-xs"
          />
          <button
            type="button"
            onClick={() => void handleCreate()}
            className="inline-flex items-center gap-1.5 rounded-xl gradient-primary px-3.5 py-2 text-xs font-semibold text-white shadow-[var(--shadow-glow)]"
          >
            <Plus className="w-3.5 h-3.5" /> Create Character
          </button>
        </div>
      </div>

      {/* Main Split Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Character Library */}
        <aside className="lg:col-span-4 glass rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <div className="relative flex-1">
              <Search className="w-3.5 h-3.5 text-muted-foreground absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search characters…"
                aria-label="Search characters"
                className="input-base h-8 pl-8 text-xs"
              />
            </div>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => setOnlyFavorites((v) => !v)}
                aria-label="Filter favorites"
                className={`rounded-lg border p-1.5 text-xs ${
                  onlyFavorites ? "border-primary bg-primary/15 text-primary" : "border-border text-muted-foreground"
                }`}
              >
                <Heart className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => setViewMode((v) => (v === "grid" ? "list" : "grid"))}
                aria-label="Toggle library view"
                className="rounded-lg border border-border p-1.5 text-muted-foreground hover:text-foreground"
              >
                {viewMode === "grid" ? <List className="w-3.5 h-3.5" /> : <LayoutGrid className="w-3.5 h-3.5" />}
              </button>
            </div>
          </div>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value as "all" | CharacterCategory)}
            aria-label="Category filter"
            className="input-base h-8 text-xs"
          >
            <option value="all">All Categories ({characters.length})</option>
            {CATEGORY_OPTIONS.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.label}
              </option>
            ))}
          </select>

          <div className={viewMode === "grid" ? "grid grid-cols-2 gap-2.5" : "space-y-2"}>
            {filtered.map((ch) => {
              const thumb = ch.referenceSheet.front?.url ?? Object.values(ch.referenceSheet)[0]?.url;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setSelectedId(ch.id)}
                  className={`rounded-xl border p-2.5 text-left transition ${
                    ch.id === active?.id ? "border-primary bg-primary/15" : "border-border bg-secondary/40 hover:border-primary/40"
                  }`}
                >
                  <div className="aspect-square rounded-lg bg-secondary overflow-hidden mb-2 flex items-center justify-center">
                    {thumb ? (
                      <img src={thumb} alt={ch.name} className="h-full w-full object-cover" />
                    ) : (
                      <Users className="w-6 h-6 text-muted-foreground" />
                    )}
                  </div>
                  <div className="text-xs font-semibold text-foreground truncate">{ch.name}</div>
                  <div className="text-[10px] text-muted-foreground">
                    {ch.category} · {ch.usedInProjectIds.length} proj · {ch.status}
                  </div>
                </button>
              );
            })}
          </div>
        </aside>

        {/* Right: Character Inspector */}
        {active && (
          <section className="lg:col-span-8 glass rounded-2xl p-4 sm:p-5 space-y-4">
            {/* Character Top Bar */}
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
              <div>
                <div className="flex items-center gap-2">
                  <h2 className="text-xl font-bold text-foreground">{active.name}</h2>
                  <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary capitalize">
                    {active.status}
                  </span>
                </div>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {active.role} · {refCount}/9 Reference Views · Used in {active.usedInProjectIds.length} project(s) · v{active.versions[0]?.versionNumber ?? 1}
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => void persistCharacter({ ...active, favorite: !active.favorite })}
                  aria-label="Favorite character"
                  className={`rounded-lg border p-1.5 ${active.favorite ? "border-primary text-primary bg-primary/10" : "border-border text-muted-foreground"}`}
                >
                  <Heart className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => void handleDuplicate(active)}
                  aria-label="Duplicate character"
                  className="rounded-lg border border-border p-1.5 text-muted-foreground hover:text-foreground"
                >
                  <Copy className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={saveNewVersion}
                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-secondary px-2.5 py-1.5 text-xs font-semibold hover:bg-accent"
                >
                  <History className="w-3.5 h-3.5" /> Save Version
                </button>
                <button
                  type="button"
                  onClick={() => void handleDelete(active)}
                  aria-label="Delete character"
                  className="rounded-lg border border-red-500/30 p-1.5 text-red-500 hover:bg-red-500/10"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* 6 Inspector Tabs */}
            <div className="flex flex-wrap gap-1.5 border-b border-border pb-2 text-xs">
              {(
                [
                  { id: "overview", label: "Overview & Consent" },
                  { id: "appearance", label: "Appearance & Style" },
                  { id: "expressions", label: "Expressions" },
                  { id: "poses", label: "Poses" },
                  { id: "clothing", label: "Clothing & Looks" },
                  { id: "references", label: `Reference Sheet (${refCount}/9)` },
                ] as const
              ).map((t) => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setTab(t.id)}
                  className={`rounded-lg px-3 py-1.5 font-semibold transition ${
                    tab === t.id ? "gradient-primary text-white" : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {tab === "overview" && (
              <div className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  <div className="space-y-1">
                    <label className="font-medium text-foreground">Name</label>
                    <input
                      value={active.name}
                      onChange={(e) => setCharacters((prev) => prev.map((c) => (c.id === active.id ? { ...c, name: e.target.value } : c)))}
                      onBlur={() => void persistCharacter(active)}
                      className="input-base text-xs"
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-medium text-foreground">Category</label>
                    <select
                      value={active.category}
                      onChange={(e) => void persistCharacter({ ...active, category: e.target.value as CharacterCategory })}
                      className="input-base text-xs"
                    >
                      {CATEGORY_OPTIONS.map((o) => (
                        <option key={o.id} value={o.id}>{o.label}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <textarea
                  rows={2}
                  value={active.backstory}
                  onChange={(e) => setCharacters((prev) => prev.map((c) => (c.id === active.id ? { ...c, backstory: e.target.value } : c)))}
                  onBlur={() => void persistCharacter(active)}
                  placeholder="Role and character backstory..."
                  aria-label="Character backstory"
                  className="input-base text-xs"
                />

                {/* Consent & Consistency Honesty Notice */}
                <div className="rounded-xl border border-border bg-secondary/40 p-3 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-foreground inline-flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-teal-500" /> Likeness Consent & Measurement Notice
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      Similarity Score: Not Measured Locally
                    </span>
                  </div>
                  <p className="text-[11px] text-muted-foreground">
                    CreatorFlowAI stores structured identity prompts & reference sheets (`FlowCharacter`). It does not claim guaranteed biometric identity lock or compute fake similarity percentages without a trained GPU model.
                  </p>
                  <div className="flex flex-wrap gap-4 pt-1">
                    <label className="flex items-center gap-1.5">
                      <input
                        type="checkbox"
                        checked={active.isRealPersonLikeness}
                        onChange={(e) => void persistCharacter({ ...active, isRealPersonLikeness: e.target.checked })}
                      />
                      Includes real-person likeness
                    </label>
                    {active.isRealPersonLikeness && (
                      <label className="flex items-center gap-1.5 text-teal-600 dark:text-teal-300 font-semibold">
                        <input
                          type="checkbox"
                          checked={active.consentAttested}
                          onChange={(e) => void persistCharacter({ ...active, consentAttested: e.target.checked })}
                        />
                        I confirm legal rights & explicit consent
                      </label>
                    )}
                  </div>
                </div>

                {/* FlowCharacter Engine Router Notice */}
                <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-700 dark:text-amber-300">
                  <AlertTriangle className="w-3.5 h-3.5 inline mr-1" />
                  Native FlowCharacter inference status:{" "}
                  {flowCharDecision.ok ? flowCharDecision.selectedEngine.name : flowCharDecision.error.message}
                </div>

                {/* Cross-Project Association */}
                <div className="space-y-1.5">
                  <div className="font-semibold text-foreground">Use Character Across Authorized Projects</div>
                  {(projectsQ.data ?? []).length === 0 ? (
                    <p className="text-[11px] text-muted-foreground">Create projects first to link character usage.</p>
                  ) : (
                    <div className="flex flex-wrap gap-1.5">
                      {(projectsQ.data ?? []).slice(0, 8).map((p) => {
                        const used = active.usedInProjectIds.includes(p.id);
                        return (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => toggleProjectUsage(p.id)}
                            className={`rounded-full border px-2.5 py-0.5 text-[11px] ${
                              used ? "border-primary bg-primary/15 text-primary font-semibold" : "border-border bg-secondary"
                            }`}
                          >
                            {used ? "✓ " : ""}{p.title.slice(0, 24)}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === "appearance" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <input
                  value={active.appearance}
                  onChange={(e) => setCharacters((prev) => prev.map((c) => (c.id === active.id ? { ...c, appearance: e.target.value } : c)))}
                  onBlur={() => void persistCharacter(active)}
                  placeholder="Appearance description"
                  className="input-base text-xs"
                />
                <input
                  value={active.faceTraits}
                  onChange={(e) => setCharacters((prev) => prev.map((c) => (c.id === active.id ? { ...c, faceTraits: e.target.value } : c)))}
                  onBlur={() => void persistCharacter(active)}
                  placeholder="Face characteristics"
                  className="input-base text-xs"
                />
                <input
                  value={active.hairstyle}
                  onChange={(e) => setCharacters((prev) => prev.map((c) => (c.id === active.id ? { ...c, hairstyle: e.target.value } : c)))}
                  onBlur={() => void persistCharacter(active)}
                  placeholder="Hairstyle"
                  className="input-base text-xs"
                />
                <input
                  value={active.bodyProportions}
                  onChange={(e) => setCharacters((prev) => prev.map((c) => (c.id === active.id ? { ...c, bodyProportions: e.target.value } : c)))}
                  onBlur={() => void persistCharacter(active)}
                  placeholder="Body proportions"
                  className="input-base text-xs"
                />
                <select
                  value={active.artStyle}
                  onChange={(e) => void persistCharacter({ ...active, artStyle: e.target.value })}
                  aria-label="Art style"
                  className="input-base text-xs"
                >
                  {STYLES.map((s) => (
                    <option key={s.id} value={s.id}>{s.label}</option>
                  ))}
                </select>
                <input
                  value={active.voicePreference}
                  onChange={(e) => setCharacters((prev) => prev.map((c) => (c.id === active.id ? { ...c, voicePreference: e.target.value } : c)))}
                  onBlur={() => void persistCharacter(active)}
                  placeholder="Preferred voice tone"
                  className="input-base text-xs"
                />
              </div>
            )}

            {tab === "expressions" && (
              <div className="space-y-2 text-xs">
                <div className="font-semibold text-foreground">Default Expressions</div>
                <textarea
                  rows={3}
                  value={active.defaultExpressions.join(", ")}
                  onChange={(e) =>
                    setCharacters((prev) =>
                      prev.map((c) =>
                        c.id === active.id
                          ? { ...c, defaultExpressions: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) }
                          : c,
                      ),
                    )
                  }
                  onBlur={() => void persistCharacter(active)}
                  className="input-base text-xs"
                />
              </div>
            )}

            {tab === "poses" && (
              <div className="space-y-2 text-xs">
                <div className="font-semibold text-foreground">Default Poses</div>
                <textarea
                  rows={3}
                  value={active.defaultPoses.join(", ")}
                  onChange={(e) =>
                    setCharacters((prev) =>
                      prev.map((c) =>
                        c.id === active.id
                          ? { ...c, defaultPoses: e.target.value.split(",").map((s) => s.trim()).filter(Boolean) }
                          : c,
                      ),
                    )
                  }
                  onBlur={() => void persistCharacter(active)}
                  className="input-base text-xs"
                />
              </div>
            )}

            {tab === "clothing" && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                <input
                  value={active.clothing}
                  onChange={(e) => setCharacters((prev) => prev.map((c) => (c.id === active.id ? { ...c, clothing: e.target.value } : c)))}
                  onBlur={() => void persistCharacter(active)}
                  placeholder="Primary outfit / clothing"
                  className="input-base text-xs"
                />
                <input
                  value={active.accessories}
                  onChange={(e) => setCharacters((prev) => prev.map((c) => (c.id === active.id ? { ...c, accessories: e.target.value } : c)))}
                  onBlur={() => void persistCharacter(active)}
                  placeholder="Accessories"
                  className="input-base text-xs"
                />
              </div>
            )}

            {tab === "references" && (
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                {REFERENCE_VIEWS.map((rv) => {
                  const ref = active.referenceSheet[rv.key];
                  return (
                    <div key={rv.key} className="rounded-xl border border-border bg-secondary/40 p-2.5 space-y-2">
                      <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                        <span>{rv.label}</span>
                        {ref && <Check className="w-3.5 h-3.5 text-teal-500" />}
                      </div>
                      <div className="aspect-square rounded-lg bg-secondary overflow-hidden flex items-center justify-center">
                        {ref ? (
                          <img src={ref.url} alt={rv.label} className="h-full w-full object-cover" />
                        ) : (
                          <span className="text-[11px] text-muted-foreground">No upload</span>
                        )}
                      </div>
                      <label className="w-full inline-flex cursor-pointer items-center justify-center gap-1 rounded-lg border border-border bg-card py-1.5 text-[11px] font-semibold hover:bg-accent">
                        <Upload className="w-3 h-3" /> {ref ? "Replace" : "Upload Ref"}
                        <input type="file" accept="image/*" hidden onChange={(e) => handleUploadReference(rv.key, e.target.files)} />
                      </label>
                    </div>
                  );
                })}
              </div>
            )}

            <div className="flex items-center justify-between border-t border-border pt-3 text-xs">
              <Link to="/images" className="text-primary font-semibold hover:underline">
                Open in Image Studio →
              </Link>
              <Link to="/storyboard" className="text-primary font-semibold hover:underline">
                Assign in Storyboard Editor →
              </Link>
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
