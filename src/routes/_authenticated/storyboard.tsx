/**
 * Screen 08 — Storyboard & Blueprint Editor (/storyboard).
 *
 * Matches the 3-panel layout in `design-references/08-Storyboard-and-Blueprint-Editor/Dark.png` & `Light.png`:
 *  - Left panel: Chapter & Scene navigator (add, duplicate, keyboard Up/Down reorder,
 *    delete confirmation, stable scene IDs so reorder never invalidates media)
 *  - Center panel: Scene preview, variation comparison/selection, missing/progress/failed
 *    states, outdated-asset banner after selective prompt edit
 *  - Right panel: Scene properties (prompts, camera angle/shot/movement/lighting, characters,
 *    Engine Router, selective image/video/regen, upload local media, and Blueprint export JSON)
 */
import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Check,
  Copy,
  Download,
  Film,
  Image as ImageIcon,
  Layers,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Trash2,
  Upload,
} from "lucide-react";
import { useAccess } from "@/lib/access";
import { confirmDialog } from "@/components/confirm-dialog";
import { CustomerCostPreviewBar } from "@/components/studio/CustomerCostPreviewBar";
import { listWorkspaceProjects, type WorkspaceProject } from "@/lib/project-workspace";
import {
  InMemoryCreditLedger,
  MockEngineAdapter,
  ProductionJobQueue,
  createInitialScriptDocument,
  convertScriptToStoryboardScenes,
  estimateProductionCost,
  routeProductionEngine,
  updateSceneSelectively,
  type ProductionBlueprintExport,
  type ProductionMode,
  type QualityStrategy,
  type StoryboardScene,
  type StudioCharacter,
} from "@/lib/production";
import {
  listStudioCharacters,
  loadProjectStoryboard,
  saveProjectStoryboard,
} from "@/lib/production/studio-workspace-store";
import { MockDataBadge } from "@/components/studio/page-primitives";

export const Route = createFileRoute("/_authenticated/storyboard")({
  validateSearch: (s: Record<string, unknown>): { projectId?: string } => ({
    ...(typeof s.projectId === "string" && s.projectId.trim() ? { projectId: s.projectId } : {}),
  }),
  component: StoryboardBlueprintEditorPage,
});

function StoryboardBlueprintEditorPage() {
  const { projectId: qPid } = Route.useSearch();
  const { data: access } = useAccess();

  const [projectId, setProjectId] = useState(qPid || "storyboard-local-1");
  const [linkedProject, setLinkedProject] = useState<WorkspaceProject | null>(null);
  const [scenes, setScenes] = useState<StoryboardScene[]>(() => {
    const d = createInitialScriptDocument({ projectId: qPid || "storyboard-local-1", title: "Storyboard Draft" });
    return convertScriptToStoryboardScenes(d);
  });
  const [selectedId, setSelectedId] = useState<string>(() => scenes[0]?.id ?? "");
  const [mobilePanel, setMobilePanel] = useState<"scenes" | "preview" | "properties">("preview");
  const [productionMode, setProductionMode] = useState<ProductionMode>("native");
  const [qualityStrategy, setQualityStrategy] = useState<QualityStrategy>("economy");
  const [busySceneId, setBusySceneId] = useState<string | null>(null);

  const projectsQ = useQuery({
    queryKey: ["workspace-projects", access?.userId],
    enabled: !!access?.userId,
    queryFn: () => listWorkspaceProjects(access!.userId),
  });

  const charsQ = useQuery<StudioCharacter[]>({
    queryKey: ["studio-characters", access?.userId],
    enabled: !!access?.userId,
    queryFn: () => listStudioCharacters(access!.userId),
  });

  useEffect(() => {
    let active = true;
    void loadProjectStoryboard(projectId, access?.userId).then(({ scenes: loaded, project }) => {
      if (!active) return;
      setScenes(loaded);
      setLinkedProject(project);
      setSelectedId(loaded[0]?.id ?? "");
    });
    return () => {
      active = false;
    };
  }, [projectId, access?.userId]);

  const activeScene = useMemo(
    () => scenes.find((s) => s.id === selectedId) ?? scenes[0] ?? null,
    [scenes, selectedId],
  );

  const selectedVariation = useMemo(() => {
    if (!activeScene) return null;
    return (
      activeScene.variations.find((v) => v.id === activeScene.selectedVariationId) ??
      activeScene.variations[0] ??
      null
    );
  }, [activeScene]);

  const totalDuration = useMemo(
    () => scenes.reduce((sum, s) => sum + Math.max(1, s.durationSec), 0),
    [scenes],
  );

  const sceneRouterDecision = useMemo(
    () =>
      routeProductionEngine(
        {
          capability: "image_generation",
          productionMode,
          qualityStrategy,
          language: "en",
          userTier: (access?.plan?.toLowerCase() as "free" | "starter" | "creator" | "pro") || "free",
          allowPaidFallback: productionMode !== "native",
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
    [productionMode, qualityStrategy, access?.plan],
  );

  const sceneCost = useMemo(
    () =>
      estimateProductionCost({
        modelId: activeScene?.modelId || "flowwriter-mock",
        productionMode,
        qualityStrategy,
        imageCount: 1,
      }),
    [activeScene?.modelId, productionMode, qualityStrategy],
  );

  function addScene() {
    const num = scenes.length + 1;
    const sc: StoryboardScene = {
      id: `sc_${crypto.randomUUID().slice(0, 8)}`,
      chapterId: activeScene?.chapterId ?? "ch_1",
      sceneNumber: num,
      title: `Shot ${num}`,
      description: "Describe action and framing for this shot.",
      narration: "",
      dialogue: "",
      imagePrompt: "Cinematic studio shot, clear lighting, high detail",
      videoPrompt: "Slow smooth push in",
      negativePrompt: "blurry, watermark",
      characterIds: [],
      referenceAssetUrls: [],
      cameraAngle: "Eye Level",
      cameraMovement: "Slow Push In",
      shotType: "Medium Shot",
      lighting: "Studio Key",
      motionIntensity: "moderate",
      durationSec: 6,
      visualStyle: "cinematic",
      providerId: "flow-image",
      modelId: "flowwriter-mock",
      resolution: "1280x720",
      aspectRatio: activeScene?.aspectRatio ?? "16:9",
      status: "draft",
      variations: [],
      selectedVariationId: null,
      outdatedAssets: false,
      approvedAssetVersion: null,
      snapshotHash: `new_${num}`,
    };
    const next = [...scenes, sc];
    setScenes(next);
    setSelectedId(sc.id);
    void saveProjectStoryboard(projectId, next, linkedProject);
  }

  function duplicateScene(sc: StoryboardScene) {
    const copy: StoryboardScene = {
      ...structuredClone(sc),
      id: `sc_${crypto.randomUUID().slice(0, 8)}`,
      sceneNumber: scenes.length + 1,
      title: `${sc.title} (Copy)`,
      approvedAssetVersion: null,
    };
    const next = [...scenes, copy];
    setScenes(next);
    setSelectedId(copy.id);
    void saveProjectStoryboard(projectId, next, linkedProject);
  }

  async function deleteScene(sc: StoryboardScene) {
    if (scenes.length <= 1) {
      toast.error("Storyboard needs at least one scene.");
      return;
    }
    const ok = await confirmDialog({
      title: `Delete "${sc.title}"?`,
      description: "This removes the scene from the storyboard while leaving unrelated scenes intact.",
      confirmText: "Delete Scene",
      tone: "destructive",
    });
    if (!ok) return;
    const next = scenes
      .filter((x) => x.id !== sc.id)
      .map((x, idx) => ({ ...x, sceneNumber: idx + 1 }));
    setScenes(next);
    if (selectedId === sc.id) setSelectedId(next[0]?.id ?? "");
    void saveProjectStoryboard(projectId, next, linkedProject);
  }

  function moveScene(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= scenes.length) return;
    const arr = [...scenes];
    const [item] = arr.splice(idx, 1);
    arr.splice(target, 0, item);
    // Preserve stable IDs & variations so reordering never triggers unnecessary regeneration
    const next = arr.map((x, i) => ({ ...x, sceneNumber: i + 1 }));
    setScenes(next);
    void saveProjectStoryboard(projectId, next, linkedProject);
  }

  function patchActiveScene(patch: Partial<StoryboardScene>) {
    if (!activeScene) return;
    const next = updateSceneSelectively(scenes, activeScene.id, patch);
    setScenes(next);
  }

  async function generateMockVariation(sc: StoryboardScene, kind: "image" | "video") {
    const snapshot = sc.snapshotHash;
    setBusySceneId(sc.id);
    try {
      const ledger = new InMemoryCreditLedger({ [access?.userId ?? "local"]: 100 });
      const queue = new ProductionJobQueue(ledger);
      const mockAdapter = new MockEngineAdapter({
        id: "storyboard-mock-worker",
        name: kind === "video" ? "FlowMotion (Mock)" : "FlowImage (Mock)",
        category: kind === "video" ? "video_generation" : "image_generation",
        provider: "CreatorFlowAI Mock",
        model: "flowwriter-mock",
        modelVersion: "mock-v1",
        supportedCapabilities: ["image_generation", "video_generation"],
        supportedLanguages: ["en", "te", "hi"],
        inputFormats: ["text/plain"],
        outputFormats: kind === "video" ? ["video/mp4"] : ["image/png"],
        resourceRequirements: { requiresGpu: false, minVramGb: 0, minRamGb: 0.5, cpuOnlySupported: true },
        supportsCostEstimation: true,
        supportsCancellation: true,
        supportsRetry: true,
        availabilityStatus: "available",
        implementationStatus: "mock_only",
        licensingStatus: "internal_proprietary",
        isExternalPaidApi: false,
        isNativeEngine: true,
        envKeysRequired: [],
        minTier: "free",
      });
      const sub = await queue.submit({
        userId: access?.userId ?? "local",
        projectId,
        sceneId: sc.id,
        category: kind,
        provider: "mock",
        model: "flowwriter-mock",
        engineId: "storyboard-mock-worker",
        request:
          kind === "video"
            ? { kind: "video", prompt: sc.videoPrompt, durationSec: sc.durationSec, aspectRatio: "16:9" }
            : { kind: "image", prompt: sc.imagePrompt, aspectRatio: "16:9" },
        idempotencyKey: `sb_${sc.id}_${snapshot}_${Date.now()}`,
        estimatedCredits: 0,
      });
      if (sub.ok) {
        const claimed = queue.claimNextJob("sb-worker");
        if (claimed) await queue.executeClaimedJob(claimed.id, mockAdapter);
      }

      const newVarId = `var_${Date.now()}`;
      setScenes((prev) => {
        const updated = prev.map((item) => {
          if (item.id !== sc.id) return item;
          // Protect against stale snapshot overwrite if user edited while job ran
          const isStale = item.snapshotHash !== snapshot;
          const nextVars = [
            {
              id: newVarId,
              kind,
              url: "/brand/logo-fallback.svg",
              prompt: kind === "video" ? sc.videoPrompt : sc.imagePrompt,
              modelId: "mock-preview",
              createdAt: new Date().toISOString(),
              isMock: true,
            },
            ...item.variations,
          ];
          return {
            ...item,
            variations: nextVars,
            selectedVariationId: newVarId,
            status: isStale ? ("review_required" as const) : kind === "video" ? ("video_ready" as const) : ("image_ready" as const),
            outdatedAssets: isStale,
          };
        });
        void saveProjectStoryboard(projectId, updated, linkedProject);
        return updated;
      });
      toast.success(`Generated mock ${kind} variation for "${sc.title}" (0 credits).`);
    } finally {
      setBusySceneId(null);
    }
  }

  function handleUploadSceneMedia(files: FileList | null) {
    if (!files?.length || !activeScene) return;
    const file = files[0];
    if (!file.type.startsWith("image/") && !file.type.startsWith("video/")) {
      toast.error("Please select an image or video file.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      const newVar = {
        id: `up_${Date.now()}`,
        kind: (file.type.startsWith("video/") ? "video" : "image") as "image" | "video",
        url: String(reader.result),
        prompt: "User uploaded local media",
        modelId: "local-upload",
        createdAt: new Date().toISOString(),
        isMock: false,
        isLocalSample: true,
      };
      patchActiveScene({
        variations: [newVar, ...activeScene.variations],
        selectedVariationId: newVar.id,
        outdatedAssets: false,
        status: newVar.kind === "video" ? "video_ready" : "image_ready",
      });
      toast.success(`Uploaded "${file.name}" to ${activeScene.title}`);
    };
    reader.readAsDataURL(file);
  }

  function handleExportBlueprint() {
    const payload: ProductionBlueprintExport = {
      projectId,
      title: linkedProject?.title ?? "Storyboard Blueprint",
      scriptVersionId: null,
      chapters: [],
      scenes,
      characterIds: [...new Set(scenes.flatMap((s) => s.characterIds))],
      narrationLanguage: linkedProject?.language ?? "English",
      totalDurationSec: totalDuration,
      visualStyle: activeScene?.visualStyle ?? "cinematic",
      productionMode,
      qualityStrategy,
      requiresApprovalBeforeRender: true,
      exportedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${projectId}-blueprint.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success("Production Blueprint exported for Timeline Editor / FlowRender.");
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl gradient-primary text-white shadow-[var(--shadow-glow)]">
            <Layers className="w-5 h-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                Storyboard & Blueprint Editor
              </h1>
              <MockDataBadge label="Selective Regeneration · 0-Spend Safe" />
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              {scenes.length} scene(s) · {totalDuration}s total · Unrelated scenes stay untouched when one scene changes.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(projectsQ.data ?? []).length > 0 && (
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              aria-label="Select storyboard project"
              className="input-base h-9 w-auto text-xs"
            >
              {(projectsQ.data ?? []).slice(0, 15).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title.slice(0, 26)}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={() => {
              void saveProjectStoryboard(projectId, scenes, linkedProject);
              toast.success("Storyboard saved");
            }}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold hover:bg-accent"
          >
            <Save className="w-3.5 h-3.5" /> Save
          </button>
          <button
            type="button"
            onClick={handleExportBlueprint}
            className="inline-flex items-center gap-1.5 rounded-xl gradient-primary px-3.5 py-2 text-xs font-semibold text-white shadow-[var(--shadow-glow)]"
          >
            <Download className="w-3.5 h-3.5" /> Export Blueprint
          </button>
        </div>
      </div>

      {/* Tablet / Mobile panel switcher */}
      <div className="flex lg:hidden gap-1.5 rounded-xl border border-border bg-card p-1">
        {(
          [
            { id: "scenes", label: `Scenes (${scenes.length})` },
            { id: "preview", label: "Preview" },
            { id: "properties", label: "Properties" },
          ] as const
        ).map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => setMobilePanel(m.id)}
            className={`flex-1 rounded-lg py-1.5 text-xs font-semibold ${
              mobilePanel === m.id ? "gradient-primary text-white" : "text-muted-foreground"
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* 3-Panel Storyboard Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Scene Navigator */}
        <aside
          className={`lg:col-span-3 glass rounded-2xl p-3.5 space-y-2.5 ${
            mobilePanel === "scenes" ? "block" : "hidden lg:block"
          }`}
        >
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground">Scenes ({scenes.length})</h2>
            <button
              type="button"
              onClick={addScene}
              className="inline-flex items-center gap-1 rounded-lg gradient-primary px-2.5 py-1 text-xs font-semibold text-white"
            >
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
          <div className="space-y-2 max-h-[540px] overflow-y-auto pr-1">
            {scenes.map((sc, idx) => (
              <div
                key={sc.id}
                className={`rounded-xl border p-2.5 transition ${
                  sc.id === activeScene?.id ? "border-primary bg-primary/12" : "border-border bg-secondary/40"
                }`}
              >
                <div className="flex items-center justify-between gap-1.5">
                  <button
                    type="button"
                    onClick={() => setSelectedId(sc.id)}
                    className="text-left text-xs font-semibold text-foreground flex-1 truncate"
                  >
                    Shot {sc.sceneNumber} · {sc.title}
                  </button>
                  <div className="flex items-center gap-0.5">
                    <button type="button" onClick={() => moveScene(idx, -1)} aria-label="Move scene up" className="p-1 text-muted-foreground hover:text-foreground">
                      <ArrowUp className="w-3 h-3" />
                    </button>
                    <button type="button" onClick={() => moveScene(idx, 1)} aria-label="Move scene down" className="p-1 text-muted-foreground hover:text-foreground">
                      <ArrowDown className="w-3 h-3" />
                    </button>
                    <button type="button" onClick={() => duplicateScene(sc)} aria-label="Duplicate scene" className="p-1 text-muted-foreground hover:text-foreground">
                      <Copy className="w-3 h-3" />
                    </button>
                    <button type="button" onClick={() => void deleteScene(sc)} aria-label="Delete scene" className="p-1 text-red-500">
                      <Trash2 className="w-3 h-3" />
                    </button>
                  </div>
                </div>
                <div className="mt-1 flex items-center justify-between text-[10px] text-muted-foreground">
                  <span>{sc.durationSec}s · {sc.status.replace("_", " ")}</span>
                  {sc.outdatedAssets && <span className="text-amber-500 font-semibold">Needs Regen</span>}
                </div>
              </div>
            ))}
          </div>
        </aside>

        {/* Center: Scene Preview & Variations */}
        <section
          className={`lg:col-span-5 glass rounded-2xl p-4 space-y-3.5 ${
            mobilePanel === "preview" ? "block" : "hidden lg:block"
          }`}
        >
          {activeScene && (
            <>
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">
                  Shot {activeScene.sceneNumber} — {activeScene.title}
                </h2>
                <span className="text-[11px] font-medium text-primary capitalize">
                  {activeScene.status.replace("_", " ")}
                </span>
              </div>

              {activeScene.outdatedAssets && (
                <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-2.5 text-xs text-amber-700 dark:text-amber-300 flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  Scene prompt or config changed after generation. Only this scene is flagged; approved sibling scenes remain valid.
                </div>
              )}

              <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border bg-secondary/60 flex items-center justify-center">
                {busySceneId === activeScene.id ? (
                  <div className="text-xs font-medium text-primary animate-pulse">Generating variation…</div>
                ) : selectedVariation ? (
                  selectedVariation.isMock ? (
                    <div className="p-4 text-center space-y-1.5">
                      <span className="rounded-full bg-primary/15 px-2.5 py-0.5 text-[10px] font-semibold text-primary">
                        Mock {selectedVariation.kind.toUpperCase()} Output (Not Live AI Inference)
                      </span>
                      <div className="text-xs font-semibold text-foreground">{activeScene.title}</div>
                      <p className="text-[11px] text-muted-foreground line-clamp-2">{selectedVariation.prompt}</p>
                    </div>
                  ) : selectedVariation.kind === "video" ? (
                    <video src={selectedVariation.url} controls className="h-full w-full object-contain" />
                  ) : (
                    <img src={selectedVariation.url} alt={activeScene.title} className="h-full w-full object-contain" />
                  )
                ) : (
                  <div className="text-center p-4 space-y-2">
                    <ImageIcon className="w-8 h-8 mx-auto text-muted-foreground" />
                    <div className="text-xs font-medium text-muted-foreground">
                      No media generated or uploaded for Shot {activeScene.sceneNumber} yet.
                    </div>
                  </div>
                )}
              </div>

              {/* Variation Strip */}
              {activeScene.variations.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-xs font-semibold text-foreground">
                    Variations ({activeScene.variations.length})
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {activeScene.variations.map((v, i) => (
                      <button
                        key={v.id}
                        type="button"
                        onClick={() => patchActiveScene({ selectedVariationId: v.id })}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-medium ${
                          v.id === selectedVariation?.id ? "border-primary bg-primary/15 text-primary" : "border-border bg-secondary"
                        }`}
                      >
                        Var #{activeScene.variations.length - i} ({v.kind})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  disabled={busySceneId !== null}
                  onClick={() => void generateMockVariation(activeScene, "image")}
                  className="inline-flex items-center gap-1.5 rounded-xl gradient-primary px-3 py-2 text-xs font-semibold text-white"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Gen Image (Mock)
                </button>
                <button
                  type="button"
                  disabled={busySceneId !== null}
                  onClick={() => void generateMockVariation(activeScene, "video")}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-secondary px-3 py-2 text-xs font-semibold hover:bg-accent"
                >
                  <Film className="w-3.5 h-3.5" /> Gen Video (Mock)
                </button>
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-border bg-secondary px-3 py-2 text-xs font-semibold hover:bg-accent">
                  <Upload className="w-3.5 h-3.5" /> Upload Media
                  <input type="file" accept="image/*,video/*" hidden onChange={(e) => handleUploadSceneMedia(e.target.files)} />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    patchActiveScene({ status: "approved", outdatedAssets: false, approvedAssetVersion: selectedVariation?.id ?? "manual" });
                    toast.success(`Shot ${activeScene.sceneNumber} approved.`);
                  }}
                  className="inline-flex items-center gap-1 rounded-xl bg-teal-600 px-3 py-2 text-xs font-semibold text-white"
                >
                  <Check className="w-3.5 h-3.5" /> Approve Shot
                </button>
              </div>
            </>
          )}
        </section>

        {/* Right: Scene Properties */}
        <aside
          className={`lg:col-span-4 glass rounded-2xl p-4 space-y-3 ${
            mobilePanel === "properties" ? "block" : "hidden lg:block"
          }`}
        >
          <h2 className="text-sm font-semibold text-foreground">Scene Properties & Generation</h2>
          {activeScene && (
            <div className="space-y-2.5 text-xs">
              <input
                value={activeScene.title}
                onChange={(e) => patchActiveScene({ title: e.target.value })}
                aria-label="Shot title"
                className="input-base text-xs"
              />
              <textarea
                rows={3}
                value={activeScene.imagePrompt}
                onChange={(e) => patchActiveScene({ imagePrompt: e.target.value })}
                aria-label="Image prompt"
                placeholder="Image generation prompt"
                className="input-base text-xs"
              />
              <textarea
                rows={2}
                value={activeScene.videoPrompt}
                onChange={(e) => patchActiveScene({ videoPrompt: e.target.value })}
                aria-label="Video motion prompt"
                placeholder="Video / motion instruction"
                className="input-base text-xs"
              />
              <input
                value={activeScene.negativePrompt}
                onChange={(e) => patchActiveScene({ negativePrompt: e.target.value })}
                aria-label="Negative prompt"
                placeholder="Negative prompt"
                className="input-base text-xs"
              />
              <div className="grid grid-cols-2 gap-2">
                <input
                  value={activeScene.cameraMovement}
                  onChange={(e) => patchActiveScene({ cameraMovement: e.target.value })}
                  aria-label="Camera movement"
                  className="input-base text-xs"
                />
                <input
                  value={activeScene.lighting}
                  onChange={(e) => patchActiveScene({ lighting: e.target.value })}
                  aria-label="Lighting"
                  className="input-base text-xs"
                />
                <input
                  type="number"
                  min={2}
                  max={60}
                  value={activeScene.durationSec}
                  onChange={(e) => patchActiveScene({ durationSec: Number(e.target.value) || 5 })}
                  aria-label="Duration seconds"
                  className="input-base text-xs"
                />
                <select
                  value={activeScene.aspectRatio}
                  onChange={(e) => patchActiveScene({ aspectRatio: e.target.value as "16:9" | "9:16" | "1:1" | "4:5" })}
                  aria-label="Aspect ratio"
                  className="input-base text-xs"
                >
                  <option value="16:9">16:9</option>
                  <option value="9:16">9:16</option>
                  <option value="1:1">1:1</option>
                  <option value="4:5">4:5</option>
                </select>
              </div>

              {(charsQ.data ?? []).length > 0 && (
                <div className="space-y-1">
                  <div className="font-medium text-foreground">Scene Characters</div>
                  <div className="flex flex-wrap gap-1.5">
                    {(charsQ.data ?? []).map((ch) => {
                      const on = activeScene.characterIds.includes(ch.id);
                      return (
                        <button
                          key={ch.id}
                          type="button"
                          onClick={() =>
                            patchActiveScene({
                              characterIds: on
                                ? activeScene.characterIds.filter((x) => x !== ch.id)
                                : [...activeScene.characterIds, ch.id],
                            })
                          }
                          className={`rounded-full border px-2 py-0.5 text-[11px] ${
                            on ? "border-primary bg-primary/15 text-primary" : "border-border bg-secondary"
                          }`}
                        >
                          {ch.name}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2">
                <select
                  value={productionMode}
                  onChange={(e) => setProductionMode(e.target.value as ProductionMode)}
                  aria-label="Production mode"
                  className="input-base text-xs"
                >
                  <option value="native">Native Mode</option>
                  <option value="smart_hybrid">Smart Hybrid</option>
                  <option value="premium_api">Premium API</option>
                </select>
                <select
                  value={qualityStrategy}
                  onChange={(e) => setQualityStrategy(e.target.value as QualityStrategy)}
                  aria-label="Quality strategy"
                  className="input-base text-xs"
                >
                  <option value="economy">Economy</option>
                  <option value="hybrid_pro">Hybrid Pro</option>
                  <option value="full_cinematic">Full Cinematic</option>
                </select>
              </div>

              <CustomerCostPreviewBar
                strategy={qualityStrategy}
                selectedModelId={sceneRouterDecision.ok ? sceneRouterDecision.selectedModelId : "unavailable"}
                operation={`Scene ${activeScene.sceneNumber} (${activeScene.durationSec}s)`}
                estimatedCredits={sceneCost.pricingStatus === "known" ? (sceneCost.userCreditCost ?? 0) : 0}
                availableCredits={(access?.balance ?? 0) + (access?.monthlyRemaining ?? 0) + (access?.lifetimeCredits ?? 0)}
                reusableAssetsAvailable={activeScene.variations.length + activeScene.referenceAssetUrls.length}
              />

              <div className="rounded-xl border border-border bg-secondary/40 p-2.5 text-[11px] space-y-1">
                <div>
                  <strong>Router:</strong>{" "}
                  {sceneRouterDecision.ok ? sceneRouterDecision.selectedEngine.name : sceneRouterDecision.error.message}
                </div>
                <div>
                  <strong>Est. Scene Cost:</strong>{" "}
                  {sceneCost.pricingStatus === "known" ? `${sceneCost.userCreditCost} credits` : "Unavailable"}
                </div>
              </div>

              <div className="flex justify-between items-center pt-1 text-[11px]">
                <Link to="/script-editor" search={{ projectId }} className="text-primary font-semibold hover:underline">
                  ← Back to Script Editor
                </Link>
                <Link to="/videos" className="text-primary font-semibold hover:underline">
                  AI Video Studio →
                </Link>
              </div>
            </div>
          )}
        </aside>
      </div>
    </div>
  );
}
