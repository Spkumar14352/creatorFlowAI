/**
 * Screen 05 — AI Video Studio V2 Workspace Component.
 *
 * Matches `design-references/05-AI-Video-Studio/Dark.png` & `Light.png` while
 * connecting directly to:
 *  - `project-workspace.ts` (shared `public.projects` + offline drafts)
 *  - `studio-workspace-store.ts` (shared ScriptDocument, StoryboardScenes, Characters)
 *  - `src/lib/production/` (Engine Router, Model Catalog, Cost Estimator, Job Queue, Mock Adapter)
 *  - Preserved live pipeline runner (`onOpenClassicLive`) when authorized.
 */
import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  AlertTriangle,
  Bot,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  FileText,
  Film,
  Image as ImageIcon,
  Layers,
  Loader2,
  Play,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Upload,
  Users,
  Video,
  X,
} from "lucide-react";
import { useAccess } from "@/lib/access";
import { STYLES, PLATFORMS } from "@/lib/constants";
import { listBrandKitsFn } from "@/lib/brand-kit.functions";
import { generateMockScriptDraft } from "@/lib/engines/flow-writer";
import {
  createProjectDraft,
  listWorkspaceProjects,
} from "@/lib/project-workspace";
import {
  UNIFIED_MODEL_CATALOG,
  MockEngineAdapter,
  InMemoryCreditLedger,
  ProductionJobQueue,
  createInitialScriptDocument,
  convertScriptToStoryboardScenes,
  estimateProductionCost,
  getEngineById,
  routeProductionEngine,
  type ProductionMode,
  type QualityStrategy,
  type StoryboardScene,
  type StudioCharacter,
} from "@/lib/production";
import {
  listStudioCharacters,
  saveProjectScriptDocument,
  saveProjectStoryboard,
} from "@/lib/production/studio-workspace-store";
import { MockDataBadge } from "@/components/studio/page-primitives";

const VIDEO_FORMAT_PRESETS: Array<{
  id: string;
  label: string;
  contentType: "long_video" | "short_reel" | "documentary" | "talking_object" | "product_promo";
  supported: boolean;
  plannedNote?: string;
}> = [
  { id: "yt_long", label: "YouTube Long-form", contentType: "long_video", supported: true },
  { id: "yt_shorts", label: "YouTube Shorts", contentType: "short_reel", supported: true },
  { id: "ig_reels", label: "Instagram Reels", contentType: "short_reel", supported: true },
  { id: "fb_reels", label: "Facebook Reels", contentType: "short_reel", supported: true },
  { id: "tiktok", label: "TikTok Video", contentType: "short_reel", supported: true },
  { id: "cinematic", label: "Cinematic Film", contentType: "long_video", supported: true },
  { id: "educational", label: "Educational Content", contentType: "long_video", supported: true },
  { id: "tech_explainer", label: "Technology Explainer", contentType: "long_video", supported: true },
  { id: "ai_tutorial", label: "AI Tool Tutorial", contentType: "long_video", supported: true },
  { id: "mythology", label: "Mythology Story", contentType: "long_video", supported: true },
  { id: "animated_story", label: "Animated Story", contentType: "long_video", supported: true },
  { id: "talking_object", label: "Talking-Object Video", contentType: "talking_object", supported: true },
  { id: "product_ad", label: "Product Advertisement", contentType: "product_promo", supported: true },
  { id: "ecommerce", label: "E-Commerce Promotion", contentType: "product_promo", supported: true },
  { id: "faceless", label: "Faceless Video", contentType: "long_video", supported: true },
  {
    id: "ai_avatar",
    label: "AI Avatar Video",
    contentType: "talking_object",
    supported: false,
    plannedNote: "Planned — lip-sync avatar synthesis awaits FlowVoice + live avatar worker.",
  },
];

const PRODUCTION_METHODS = [
  { id: "text_to_video", label: "Text-to-Video", requiresVideoCap: true },
  { id: "image_to_video", label: "Image-to-Video", requiresVideoCap: true },
  { id: "script_to_video", label: "Script-to-Video", requiresVideoCap: false },
  { id: "storyboard_to_video", label: "Storyboard-to-Video", requiresVideoCap: false },
  { id: "reference_based", label: "Reference-Based", requiresVideoCap: false },
  { id: "image_motion", label: "Image Motion Composition (FFmpeg)", requiresVideoCap: false },
  { id: "existing_footage", label: "Existing Footage Production", requiresVideoCap: false },
] as const;

const PIPELINE_STAGES = [
  "Idea",
  "Script",
  "Storyboard",
  "Visuals",
  "Motion",
  "Voice",
  "Audio",
  "Subtitles",
  "Editing",
  "Rendering",
  "Review",
  "Export",
];

const CINEMATIC_PRESETS = [
  { id: "cinematic", label: "Cinematic · Dramatic · Historical", angle: "Low Angle", shot: "Wide Establishing", move: "Slow Push In", lighting: "Golden Dramatic Rim Light", atmosphere: "Epic Atmospheric Haze" },
  { id: "documentary", label: "Documentary · Field Realism", angle: "Eye Level", shot: "Medium Documentary", move: "Handheld Subtle", lighting: "Natural Overcast", atmosphere: "Authentic Documentary" },
  { id: "realistic", label: "Realistic · Clean Broadcast", angle: "Eye Level", shot: "Medium Close-Up", move: "Static Locked", lighting: "Soft Three-Point Key", atmosphere: "Crisp Editorial" },
  { id: "animation", label: "Animation · Colorful 3D", angle: "Dynamic 3/4", shot: "Medium Wide", move: "Gentle Orbit", lighting: "Bright Volumetric", atmosphere: "Playful Stylized" },
  { id: "educational", label: "Educational · Clear Explainer", angle: "Straight-On", shot: "Clean Medium", move: "Pan Smooth", lighting: "Even Studio Key", atmosphere: "High-Clarity Focus" },
  { id: "mythology", label: "Mythology · Epic Sacred", angle: "Heroic Low", shot: "Wide Vista", move: "Slow Crane Rise", lighting: "Temple Torch & Dawn", atmosphere: "Mythic Volumetric Mist" },
  { id: "product_showcase", label: "Product Showcase · Commercial", angle: "Macro 45°", shot: "Hero Product Close-Up", move: "Slider Reveal", lighting: "Studio Specular Edge", atmosphere: "Luxury Studio Contrast" },
] as const;

export type AiVideoStudioV2Props = {
  initialMode?: "idea" | "script";
  initialTopic?: string;
  onLaunchClassicLive: () => void;
  onShowSavedLibrary: () => void;
};

export function AiVideoStudioV2({
  initialMode,
  initialTopic,
  onLaunchClassicLive,
  onShowSavedLibrary,
}: AiVideoStudioV2Props) {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const { data: access } = useAccess();
  const listBrandKits = useServerFn(listBrandKitsFn);

  const [formFactor, setFormFactor] = useState<"short" | "long">("long");
  const [workflowAuto, setWorkflowAuto] = useState<"auto" | "manual">("auto");
  const [title, setTitle] = useState("");
  const [topic, setTopic] = useState(initialTopic ?? "");
  const [scriptText, setScriptText] = useState("");
  const [formatId, setFormatId] = useState("ai_tutorial");
  const [methodId, setMethodId] = useState<(typeof PRODUCTION_METHODS)[number]["id"]>(
    initialMode === "script" ? "script_to_video" : "storyboard_to_video",
  );
  const [audience, setAudience] = useState("Students & Creators");
  const [platform, setPlatform] = useState("youtube");
  const [language, setLanguage] = useState<"Telugu" | "Hindi" | "English">("Telugu");
  const [durationSec, setDurationSec] = useState(60);
  const [aspectRatio, setAspectRatio] = useState<"16:9" | "9:16" | "1:1" | "4:5">("9:16");
  const [visualStyle, setVisualStyle] = useState("cinematic");
  const [narrationStyle, setNarrationStyle] = useState("Warm Storytelling Host");
  const [cinematicPresetId, setCinematicPresetId] = useState<string>("cinematic");
  const [cameraAngle, setCameraAngle] = useState("Low Angle");
  const [shotType, setShotType] = useState("Wide Establishing");
  const [cameraMovement, setCameraMovement] = useState("Slow Push In");
  const [lighting, setLighting] = useState("Golden Dramatic Rim Light");
  const [atmosphere, setAtmosphere] = useState("Epic Atmospheric Haze");
  const [motionIntensity, setMotionIntensity] = useState<"subtle" | "moderate" | "dynamic">("moderate");
  const [colorTreatment, setColorTreatment] = useState("Warm Contrast Teal-Violet");
  const [negativePrompt, setNegativePrompt] = useState("blurry, watermark, distorted hands, extra fingers");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [selectedCharacterIds, setSelectedCharacterIds] = useState<string[]>([]);
  const [refImages, setRefImages] = useState<Array<{ name: string; dataUrl: string }>>([]);
  const [refVideoName, setRefVideoName] = useState<string | null>(null);

  const [productionMode, setProductionMode] = useState<ProductionMode>("native");
  const [qualityStrategy, setQualityStrategy] = useState<QualityStrategy>("economy");
  const [selectedModelId, setSelectedModelId] = useState<string>("flowwriter-mock");
  const [resolution, setResolution] = useState<"720p" | "1080p">("1080p");
  const [fps, setFps] = useState<24 | 30>(24);

  const [savedProjectId, setSavedProjectId] = useState<string | null>(null);
  const [scenes, setScenes] = useState<StoryboardScene[]>([]);
  const [selectedSceneId, setSelectedSceneId] = useState<string | null>(null);
  const [activePipelineIndex, setActivePipelineIndex] = useState(0);
  const [mockJobStatus, setMockJobStatus] = useState<"idle" | "queued" | "running" | "completed" | "failed">("idle");
  const [mockJobError, setMockJobError] = useState<string | null>(null);
  const [detailTab, setDetailTab] = useState<"details" | "regenerate" | "jobs">("details");
  const [busy, setBusy] = useState(false);

  const { data: characters = [] } = useQuery<StudioCharacter[]>({
    queryKey: ["studio-characters", access?.userId],
    enabled: !!access?.userId,
    queryFn: () => listStudioCharacters(access!.userId),
  });

  const { data: brandKits = [] } = useQuery({
    queryKey: ["brand-kits"],
    queryFn: () => listBrandKits(),
  });

  const { data: existingProjects = [] } = useQuery({
    queryKey: ["workspace-projects", access?.userId],
    enabled: !!access?.userId,
    queryFn: () => listWorkspaceProjects(access!.userId),
  });

  useEffect(() => {
    if (formFactor === "short") {
      setDurationSec(60);
      setAspectRatio("9:16");
    } else {
      setDurationSec(480);
      setAspectRatio("16:9");
    }
  }, [formFactor]);

  const langCode = language === "Telugu" ? "te" : language === "Hindi" ? "hi" : "en";
  const selectedFormat = VIDEO_FORMAT_PRESETS.find((f) => f.id === formatId) ?? VIDEO_FORMAT_PRESETS[0];

  const capabilityNeeded = useMemo(
    () =>
      methodId === "text_to_video" || methodId === "image_to_video" || qualityStrategy === "full_cinematic"
        ? ("video_generation" as const)
        : ("scriptwriting" as const),
    [methodId, qualityStrategy],
  );

  const routerDecision = useMemo(
    () =>
      routeProductionEngine(
        {
          capability: capabilityNeeded,
          productionMode,
          qualityStrategy,
          language: langCode,
          preferredModelId: selectedModelId,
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
    [capabilityNeeded, productionMode, qualityStrategy, langCode, selectedModelId, access?.plan],
  );

  const costEstimate = useMemo(
    () =>
      estimateProductionCost({
        modelId: selectedModelId,
        productionMode,
        qualityStrategy,
        contentType: selectedFormat.contentType,
        durationSec,
        language: langCode,
      }),
    [selectedModelId, productionMode, qualityStrategy, selectedFormat.contentType, durationSec, langCode],
  );

  const activeScene = useMemo(
    () => scenes.find((s) => s.id === selectedSceneId) ?? scenes[0] ?? null,
    [scenes, selectedSceneId],
  );

  const catalogVideoAndTextModels = useMemo(
    () =>
      UNIFIED_MODEL_CATALOG.filter(
        (m) =>
          m.category === "text_generation" ||
          m.category === "scriptwriting" ||
          m.category === "video_generation" ||
          m.category === "video_rendering",
      ),
    [],
  );

  // Selected engine supports exact camera motion controls only when video_generation model supports it
  const supportsNegativePrompt = selectedModelId !== "flowrender-ffmpeg-cpu";
  const cameraControlHonestNote =
    routerDecision.ok && !routerDecision.isMock && routerDecision.selectedEngine.isNativeEngine
      ? "Camera direction & lighting saved cleanly to scene blueprint & FFmpeg pan/zoom config."
      : "Camera prompts & continuity tags are stored per scene; mock generation previews plan structure only without claiming live AI video rendering.";

  function applyPreset(id: string) {
    setCinematicPresetId(id);
    const p = CINEMATIC_PRESETS.find((x) => x.id === id);
    if (!p) return;
    setCameraAngle(p.angle);
    setShotType(p.shot);
    setCameraMovement(p.move);
    setLighting(p.lighting);
    setAtmosphere(p.atmosphere);
    if (STYLES.some((s) => s.id === id)) setVisualStyle(id);
  }

  function handleUploadRefImages(files: FileList | null) {
    if (!files?.length) return;
    for (const file of Array.from(files).slice(0, 4)) {
      if (!file.type.startsWith("image/") || file.size > 4 * 1024 * 1024) {
        toast.error(`${file.name}: PNG/JPG/WebP under 4 MB only.`);
        continue;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setRefImages((prev) => [...prev, { name: file.name, dataUrl: String(reader.result) }].slice(0, 4));
        }
      };
      reader.readAsDataURL(file);
    }
  }

  function handleGenerateMockScript() {
    const cleanTopic = topic.trim() || title.trim() || "AI Tools for Students";
    const generated = generateMockScriptDraft({
      topic: cleanTopic,
      language,
      contentType: selectedFormat.contentType,
      durationSec,
    });
    setScriptText(generated);
    setActivePipelineIndex(1);
    toast.success(`Mock ${language} script ready (0 credits used).`);
  }

  async function ensureSavedProject(): Promise<string | null> {
    if (savedProjectId) return savedProjectId;
    if (!access?.userId) {
      toast.error("Please sign in to save your video project.");
      return null;
    }
    const cleanTitle = title.trim() || topic.trim().slice(0, 64) || "Untitled AI Video";
    const cleanTopic = topic.trim() || title.trim() || cleanTitle;
    const created = await createProjectDraft({
      userId: access.userId,
      title: cleanTitle,
      topic: cleanTopic,
      contentType: selectedFormat.contentType,
      audience,
      platform,
      language,
      durationSec,
      aspectRatio,
      style: visualStyle,
      brand: selectedBrand || null,
      script: scriptText,
      status: "draft",
      metadata: {
        folder: formFactor === "short" ? "Short Reels & Shorts" : "YouTube Videos",
        production_mode: workflowAuto === "auto" ? "automatic" : "manual",
        provider_mode: productionMode === "native" ? "native" : productionMode === "premium_api" ? "premium" : "hybrid",
        quality_strategy: qualityStrategy,
        ai_model: selectedModelId,
        narration_style: narrationStyle,
        reference_images: refImages,
        created_via: "screen02",
      },
    });
    setSavedProjectId(created.id);
    await Promise.all([
      qc.invalidateQueries({ queryKey: ["workspace-projects"] }),
      qc.invalidateQueries({ queryKey: ["dashboard-recent-projects"] }),
    ]);
    return created.id;
  }

  async function handleSaveDraftAndStoryboard() {
    setBusy(true);
    try {
      const pid = await ensureSavedProject();
      if (!pid || !access?.userId) return;
      const doc = createInitialScriptDocument({
        projectId: pid,
        title: title.trim() || "Untitled AI Video",
        topic: topic.trim() || title.trim(),
        language: langCode,
        userId: access.userId,
      });
      await saveProjectScriptDocument(doc);
      const nextScenes = convertScriptToStoryboardScenes(doc, {
        visualStyle,
        aspectRatio,
        modelId: selectedModelId,
      }).map((sc) => ({
        ...sc,
        cameraAngle,
        cameraMovement,
        shotType,
        lighting,
        motionIntensity,
        negativePrompt: supportsNegativePrompt ? negativePrompt : "",
        characterIds: [...selectedCharacterIds],
        resolution,
      }));
      setScenes(nextScenes);
      setSelectedSceneId(nextScenes[0]?.id ?? null);
      await saveProjectStoryboard(pid, nextScenes);
      setActivePipelineIndex(2);
      toast.success("Video config, script & storyboard saved as Draft (0 credits used).");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save draft");
    } finally {
      setBusy(false);
    }
  }

  async function runMockQueueJob(simulateFailure = false, targetSceneOnly?: string) {
    if (!routerDecision.ok) {
      toast.error(routerDecision.error.message);
      return;
    }
    setBusy(true);
    setMockJobError(null);
    setMockJobStatus("queued");
    try {
      const pid = await ensureSavedProject();
      if (!pid) {
        setMockJobStatus("idle");
        return;
      }
      let currentScenes = scenes;
      if (currentScenes.length === 0) {
        const doc = createInitialScriptDocument({
          projectId: pid,
          title: title.trim() || "Untitled AI Video",
          topic: topic.trim() || title.trim(),
          language: langCode,
          userId: access?.userId,
        });
        currentScenes = convertScriptToStoryboardScenes(doc, {
          visualStyle,
          aspectRatio,
          modelId: selectedModelId,
        });
      }

      const ledger = new InMemoryCreditLedger({ [access?.userId ?? "local"]: 500 });
      const queue = new ProductionJobQueue(ledger);
      const adapter = new MockEngineAdapter(routerDecision.selectedEngine);
      const submit = await queue.submit({
        userId: access?.userId ?? "local",
        projectId: pid,
        sceneId: targetSceneOnly ?? null,
        category: capabilityNeeded,
        provider: routerDecision.selectedEngine.provider,
        model: routerDecision.selectedModelId,
        engineId: routerDecision.selectedEngine.id,
        request: {
          kind: "text",
          prompt: topic.trim() || title.trim() || "CreatorFlowAI Video Plan",
          language: langCode,
        },
        idempotencyKey: `screen05_${pid}_${targetSceneOnly ?? "all"}_${Date.now()}`,
        estimatedCredits: 0,
      });
      if (!submit.ok) throw new Error(submit.message);

      const claimed = queue.claimNextJob("screen05-local-worker");
      if (!claimed) throw new Error("Queue busy");
      setMockJobStatus("running");

      const done = await queue.executeClaimedJob(claimed.id, adapter, {
        simulation: simulateFailure ? "fail" : undefined,
      });

      if (done.state === "failed" || done.state === "retrying") {
        setMockJobStatus("failed");
        setMockJobError(done.errorMessage ?? "Mock job failed");
        toast.error(done.errorMessage ?? "Mock job failed — use Retry Job to recover.");
        return;
      }

      const updatedScenes: StoryboardScene[] = currentScenes.map((sc) => {
        if (targetSceneOnly && sc.id !== targetSceneOnly) return sc;
        const mockThumb = `/brand/logo-fallback.svg`;
        return {
          ...sc,
          status: "image_ready" as const,
          outdatedAssets: false,
          variations: [
            {
              id: `var_${Date.now()}_${sc.sceneNumber}`,
              kind: "image" as const,
              url: mockThumb,
              prompt: sc.imagePrompt,
              modelId: routerDecision.selectedModelId,
              createdAt: new Date().toISOString(),
              isMock: true,
            },
            ...sc.variations,
          ],
        };
      });
      setScenes(updatedScenes);
      setSelectedSceneId(targetSceneOnly ?? updatedScenes[0]?.id ?? null);
      await saveProjectStoryboard(pid, updatedScenes);
      setMockJobStatus("completed");
      setActivePipelineIndex(3);
      toast.success(
        targetSceneOnly
          ? "Selected scene regenerated via Mock Engine Router (0 credits)."
          : "Mock production job completed & storyboard scenes updated (0 credits).",
      );
    } catch (err) {
      setMockJobStatus("failed");
      setMockJobError(err instanceof Error ? err.message : "Job failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl gradient-primary text-white shadow-[var(--shadow-glow)]">
            <Video className="w-5 h-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                AI Video Studio
              </h1>
              <MockDataBadge label="Phase 04 V2 · Engine Router Connected" />
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Produce short-form or long-form Telugu, Hindi & English videos with controlled budgets and asset reuse.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-border bg-card p-1">
            <button
              type="button"
              onClick={() => setFormFactor("short")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                formFactor === "short" ? "gradient-primary text-white" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Short-form (≤ 60s)
            </button>
            <button
              type="button"
              onClick={() => setFormFactor("long")}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                formFactor === "long" ? "gradient-primary text-white" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Long-form (YouTube)
            </button>
          </div>

          <button
            type="button"
            onClick={onShowSavedLibrary}
            className="rounded-xl border border-border bg-card hover:bg-accent px-3 py-2 text-xs font-semibold text-foreground transition"
          >
            Saved Videos & Jobs
          </button>
          <button
            type="button"
            onClick={onLaunchClassicLive}
            className="rounded-xl border border-primary/40 bg-primary/10 hover:bg-primary/20 px-3 py-2 text-xs font-semibold text-primary transition"
          >
            Classic Guided Pipeline →
          </button>
        </div>
      </div>

      {/* 12-Stage Production Pipeline */}
      <section className="glass rounded-2xl p-3.5 overflow-x-auto">
        <div className="flex items-center justify-between gap-2 min-w-[780px]">
          {PIPELINE_STAGES.map((stage, idx) => {
            const done = idx < activePipelineIndex;
            const current = idx === activePipelineIndex;
            return (
              <div key={stage} className="flex items-center gap-1.5 flex-1">
                <button
                  type="button"
                  onClick={() => setActivePipelineIndex(idx)}
                  className="flex flex-col items-center gap-1 group"
                >
                  <span
                    className={`grid h-6 w-6 place-items-center rounded-full text-[11px] font-bold transition ${
                      done
                        ? "bg-teal-500 text-white"
                        : current
                          ? "gradient-primary text-white shadow-[var(--shadow-glow)]"
                          : "border border-border bg-secondary text-muted-foreground"
                    }`}
                  >
                    {done ? <Check className="w-3.5 h-3.5" /> : idx + 1}
                  </span>
                  <span className={`text-[10px] font-medium ${current ? "text-foreground" : "text-muted-foreground"}`}>
                    {stage}
                  </span>
                </button>
                {idx < PIPELINE_STAGES.length - 1 && (
                  <div className={`h-0.5 flex-1 rounded ${done ? "bg-teal-500/70" : "bg-border"}`} />
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Main 3-Column Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Column 1: Project Setup (4 cols) */}
        <section className="lg:col-span-4 glass rounded-2xl p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-foreground">Project Setup</h2>
            {existingProjects.length > 0 && (
              <select
                value={savedProjectId ?? ""}
                onChange={(e) => {
                  const p = existingProjects.find((x) => x.id === e.target.value);
                  if (p) {
                    setSavedProjectId(p.id);
                    setTitle(p.title);
                    setTopic(p.topic ?? "");
                    if (p.language === "Hindi" || p.language === "Telugu" || p.language === "English") {
                      setLanguage(p.language);
                    }
                  }
                }}
                aria-label="Load existing project"
                className="input-base h-7 w-auto text-[11px]"
              >
                <option value="">New Draft Project</option>
                {existingProjects.slice(0, 12).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.title.slice(0, 26)}
                  </option>
                ))}
              </select>
            )}
          </div>

          <div className="grid grid-cols-2 gap-1.5 rounded-xl border border-border bg-secondary/50 p-1">
            <button
              type="button"
              onClick={() => setWorkflowAuto("auto")}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                workflowAuto === "auto" ? "gradient-primary text-white" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Auto (AI End-to-End)
            </button>
            <button
              type="button"
              onClick={() => setWorkflowAuto("manual")}
              className={`rounded-lg py-1.5 text-xs font-semibold transition ${
                workflowAuto === "manual" ? "gradient-primary text-white" : "text-muted-foreground hover:text-foreground"
              }`}
            >
              Manual (Step by Step)
            </button>
          </div>

          <div className="space-y-1">
            <label htmlFor="vs-title" className="text-xs font-medium text-foreground">
              Video Title *
            </label>
            <input
              id="vs-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Top 5 AI Shortcuts for Creators in Telugu"
              className="input-base"
            />
          </div>

          <div className="space-y-1">
            <label htmlFor="vs-topic" className="text-xs font-medium text-foreground">
              Topic or Idea *
            </label>
            <textarea
              id="vs-topic"
              rows={2}
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              placeholder="Describe the core angle, audience payoff, and visual tone…"
              className="input-base min-h-[68px]"
            />
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between">
              <label htmlFor="vs-script" className="text-xs font-medium text-foreground">
                Script
              </label>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleGenerateMockScript}
                  className="inline-flex items-center gap-1 rounded-lg bg-primary/15 px-2 py-0.5 text-[11px] font-semibold text-primary hover:bg-primary/25 transition"
                >
                  <Sparkles className="w-3 h-3" /> Mock Generate
                </button>
                <Link
                  to="/script-editor"
                  search={savedProjectId ? { projectId: savedProjectId } : {}}
                  className="inline-flex items-center gap-1 rounded-lg border border-border px-2 py-0.5 text-[11px] font-medium text-foreground hover:bg-accent"
                >
                  <FileText className="w-3 h-3" /> Script Editor →
                </Link>
              </div>
            </div>
            <textarea
              id="vs-script"
              rows={3}
              value={scriptText}
              onChange={(e) => setScriptText(e.target.value)}
              placeholder="Paste existing script or generate a Telugu/Hindi/English draft…"
              className="input-base text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label htmlFor="vs-format" className="text-xs font-medium text-foreground">
                Video Format
              </label>
              <select
                id="vs-format"
                value={formatId}
                onChange={(e) => setFormatId(e.target.value)}
                className="input-base text-xs"
              >
                {VIDEO_FORMAT_PRESETS.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label} {!f.supported ? "(Planned)" : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="vs-method" className="text-xs font-medium text-foreground">
                Production Method
              </label>
              <select
                id="vs-method"
                value={methodId}
                onChange={(e) => setMethodId(e.target.value as (typeof PRODUCTION_METHODS)[number]["id"])}
                className="input-base text-xs"
              >
                {PRODUCTION_METHODS.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {!selectedFormat.supported && (
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-2.5 text-[11px] text-amber-700 dark:text-amber-300">
              {selectedFormat.plannedNote}
            </div>
          )}

          <div className="grid grid-cols-3 gap-2">
            <div className="space-y-1">
              <label htmlFor="vs-lang" className="text-xs font-medium text-foreground">
                Language
              </label>
              <select
                id="vs-lang"
                value={language}
                onChange={(e) => setLanguage(e.target.value as "Telugu" | "Hindi" | "English")}
                className="input-base text-xs"
              >
                <option value="Telugu">Telugu (తెలుగు)</option>
                <option value="Hindi">Hindi (हिन्दी)</option>
                <option value="English">English</option>
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="vs-dur" className="text-xs font-medium text-foreground">
                Duration
              </label>
              <select
                id="vs-dur"
                value={durationSec}
                onChange={(e) => setDurationSec(Number(e.target.value))}
                className="input-base text-xs"
              >
                <option value={30}>30s Short</option>
                <option value={60}>60s Reel</option>
                <option value={240}>4 min</option>
                <option value={480}>8 min</option>
                <option value={900}>15 min</option>
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="vs-ratio" className="text-xs font-medium text-foreground">
                Aspect Ratio
              </label>
              <select
                id="vs-ratio"
                value={aspectRatio}
                onChange={(e) => setAspectRatio(e.target.value as "16:9" | "9:16" | "1:1" | "4:5")}
                className="input-base text-xs"
              >
                <option value="16:9">16:9 YouTube</option>
                <option value="9:16">9:16 Shorts</option>
                <option value="1:1">1:1 Square</option>
                <option value="4:5">4:5 Feed</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label htmlFor="vs-audience" className="text-xs font-medium text-foreground">
                Target Audience
              </label>
              <input
                id="vs-audience"
                value={audience}
                onChange={(e) => setAudience(e.target.value)}
                className="input-base text-xs"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="vs-brand" className="text-xs font-medium text-foreground">
                Brand & Platform
              </label>
              <div className="grid grid-cols-2 gap-1">
                <select
                  id="vs-brand"
                  value={selectedBrand}
                  onChange={(e) => setSelectedBrand(e.target.value)}
                  aria-label="Brand kit"
                  className="input-base text-[11px]"
                >
                  <option value="">No Brand</option>
                  {brandKits.map((b) => (
                    <option key={b.id} value={b.name}>
                      {b.name}
                    </option>
                  ))}
                </select>
                <select
                  value={platform}
                  onChange={(e) => setPlatform(e.target.value)}
                  aria-label="Platform"
                  className="input-base text-[11px]"
                >
                  {PLATFORMS.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap gap-2 pt-1">
            <button
              type="button"
              disabled={busy}
              onClick={handleSaveDraftAndStoryboard}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-secondary hover:bg-accent text-foreground py-2 text-xs font-semibold transition"
            >
              <Save className="w-3.5 h-3.5" /> Save Config (0 Credits)
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void runMockQueueJob(false)}
              className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl gradient-primary text-white py-2 text-xs font-semibold shadow-[var(--shadow-glow)] hover:brightness-110 transition"
            >
              {busy ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              Generate Video Plan
            </button>
          </div>
        </section>

        {/* Column 2: Cinematic Controls, Strategy, Router & Scenes (4 cols) */}
        <section className="lg:col-span-4 glass rounded-2xl p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-foreground">Generation Settings & Direction</h2>
            <span className="text-[11px] font-medium text-primary capitalize">{qualityStrategy.replace("_", " ")}</span>
          </div>

          {/* Quality Strategy vs Engine Routing Mode */}
          <div className="space-y-1.5">
            <span className="text-xs font-medium text-foreground">Production Quality Strategy</span>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "economy", label: "Economy", sub: "Images + FFmpeg" },
                  { id: "hybrid_pro", label: "Hybrid Pro", sub: "Key Motion Clips" },
                  { id: "full_cinematic", label: "Cinematic", sub: "AI Video Scenes" },
                ] as const
              ).map((qs) => (
                <button
                  key={qs.id}
                  type="button"
                  onClick={() => setQualityStrategy(qs.id)}
                  className={`rounded-xl border p-2 text-left transition ${
                    qualityStrategy === qs.id ? "border-primary bg-primary/15" : "border-border bg-secondary/40 hover:border-primary/40"
                  }`}
                >
                  <div className="text-[11px] font-semibold text-foreground">{qs.label}</div>
                  <div className="text-[10px] text-muted-foreground">{qs.sub}</div>
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <span className="text-xs font-medium text-foreground">Engine Routing Mode (No Silent Paid Fallback)</span>
            <div className="grid grid-cols-3 gap-1.5">
              {(
                [
                  { id: "native", label: "Native" },
                  { id: "smart_hybrid", label: "Smart Hybrid" },
                  { id: "premium_api", label: "Premium API" },
                ] as const
              ).map((pm) => (
                <button
                  key={pm.id}
                  type="button"
                  onClick={() => setProductionMode(pm.id)}
                  className={`rounded-lg border py-1.5 text-[11px] font-semibold transition ${
                    productionMode === pm.id
                      ? "border-primary bg-primary/15 text-foreground"
                      : "border-border bg-secondary/50 text-muted-foreground"
                  }`}
                >
                  {pm.label}
                </button>
              ))}
            </div>

            <div
              className={`rounded-xl border p-2.5 text-[11px] ${
                routerDecision.ok
                  ? "border-teal-500/30 bg-teal-500/10 text-teal-700 dark:text-teal-300"
                  : "border-amber-500/35 bg-amber-500/10 text-amber-700 dark:text-amber-300"
              }`}
            >
              {routerDecision.ok ? (
                <>
                  <span className="font-semibold">Router Selected:</span> {routerDecision.selectedEngine.name} ·{" "}
                  {routerDecision.isMock ? "Mock Adapter (₹0)" : routerDecision.modeUsed}
                </>
              ) : (
                <>
                  <AlertTriangle className="w-3.5 h-3.5 inline mr-1" />
                  {routerDecision.error.message}
                </>
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label htmlFor="vs-model" className="text-xs font-medium text-foreground">
                AI Model (Catalog)
              </label>
              <select
                id="vs-model"
                value={selectedModelId}
                onChange={(e) => setSelectedModelId(e.target.value)}
                className="input-base text-xs"
              >
                {catalogVideoAndTextModels.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.displayName} {m.badge ? `[${m.badge}]` : ""}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="vs-preset" className="text-xs font-medium text-foreground">
                Cinematic Preset
              </label>
              <select
                id="vs-preset"
                value={cinematicPresetId}
                onChange={(e) => applyPreset(e.target.value)}
                className="input-base text-xs"
              >
                {CINEMATIC_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label htmlFor="vs-style" className="text-xs font-medium text-foreground">
                Visual Style
              </label>
              <select
                id="vs-style"
                value={visualStyle}
                onChange={(e) => setVisualStyle(e.target.value)}
                className="input-base text-xs"
              >
                {STYLES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="vs-res-fps" className="text-xs font-medium text-foreground">
                Resolution & Frame Rate
              </label>
              <div className="grid grid-cols-2 gap-1">
                <select
                  id="vs-res-fps"
                  value={resolution}
                  onChange={(e) => setResolution(e.target.value as "720p" | "1080p")}
                  className="input-base text-xs"
                >
                  <option value="720p">720p HD</option>
                  <option value="1080p">1080p FHD</option>
                </select>
                <select
                  aria-label="Frame rate"
                  value={fps}
                  onChange={(e) => setFps(Number(e.target.value) as 24 | 30)}
                  className="input-base text-xs"
                >
                  <option value={24}>24 fps</option>
                  <option value={30}>30 fps</option>
                </select>
              </div>
            </div>
          </div>

          {/* Cinematic Direction */}
          <div className="grid grid-cols-2 gap-2">
            <input
              value={cameraAngle}
              onChange={(e) => setCameraAngle(e.target.value)}
              placeholder="Camera angle"
              aria-label="Camera angle"
              className="input-base text-xs"
            />
            <input
              value={shotType}
              onChange={(e) => setShotType(e.target.value)}
              placeholder="Shot type"
              aria-label="Shot type"
              className="input-base text-xs"
            />
            <input
              value={cameraMovement}
              onChange={(e) => setCameraMovement(e.target.value)}
              placeholder="Camera movement"
              aria-label="Camera movement"
              className="input-base text-xs"
            />
            <input
              value={lighting}
              onChange={(e) => setLighting(e.target.value)}
              placeholder="Lighting"
              aria-label="Lighting"
              className="input-base text-xs"
            />
          </div>

          <div className="grid grid-cols-3 gap-2 items-center">
            <select
              value={motionIntensity}
              onChange={(e) => setMotionIntensity(e.target.value as "subtle" | "moderate" | "dynamic")}
              aria-label="Motion intensity"
              className="input-base text-xs"
            >
              <option value="subtle">Motion: Subtle</option>
              <option value="moderate">Motion: Moderate</option>
              <option value="dynamic">Motion: Dynamic</option>
            </select>
            <input
              value={colorTreatment}
              onChange={(e) => setColorTreatment(e.target.value)}
              aria-label="Color treatment"
              placeholder="Color treatment"
              className="input-base text-xs col-span-2"
            />
          </div>

          {supportsNegativePrompt && (
            <input
              value={negativePrompt}
              onChange={(e) => setNegativePrompt(e.target.value)}
              aria-label="Negative prompt"
              placeholder="Negative prompt (excluded artifacts)"
              className="input-base text-xs"
            />
          )}

          {/* Characters + Reference Media */}
          <div className="space-y-1.5 border-t border-border/70 pt-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-medium text-foreground inline-flex items-center gap-1">
                <Users className="w-3.5 h-3.5 text-primary" /> Character Selection ({selectedCharacterIds.length})
              </span>
              <Link to="/characters" className="text-[11px] font-semibold text-primary hover:underline">
                Character Studio →
              </Link>
            </div>
            {characters.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {characters.map((ch) => {
                  const active = selectedCharacterIds.includes(ch.id);
                  return (
                    <button
                      key={ch.id}
                      type="button"
                      onClick={() =>
                        setSelectedCharacterIds((prev) =>
                          active ? prev.filter((id) => id !== ch.id) : [...prev, ch.id],
                        )
                      }
                      className={`rounded-full border px-2.5 py-0.5 text-[11px] font-medium transition ${
                        active ? "border-primary bg-primary/15 text-primary" : "border-border bg-secondary text-muted-foreground"
                      }`}
                    >
                      {ch.name}
                    </button>
                  );
                })}
              </div>
            ) : (
              <p className="text-[11px] text-muted-foreground">
                No saved characters yet. Create reusable hosts in Character Studio.
              </p>
            )}

            <div className="flex flex-wrap items-center gap-2 pt-1">
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-border bg-secondary px-2.5 py-1 text-[11px] font-medium hover:bg-accent">
                <Upload className="w-3 h-3" /> Ref Images ({refImages.length})
                <input type="file" accept="image/*" multiple hidden onChange={(e) => handleUploadRefImages(e.target.files)} />
              </label>
              <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-border bg-secondary px-2.5 py-1 text-[11px] font-medium hover:bg-accent">
                <Film className="w-3 h-3" /> {refVideoName ? refVideoName.slice(0, 14) : "Ref Video"}
                <input
                  type="file"
                  accept="video/*"
                  hidden
                  onChange={(e) => setRefVideoName(e.target.files?.[0]?.name ?? null)}
                />
              </label>
            </div>
            <p className="text-[10px] text-muted-foreground">{cameraControlHonestNote}</p>
          </div>
        </section>

        {/* Column 3: Scene List, Preview & Job Queue (4 cols) */}
        <section className="lg:col-span-4 glass rounded-2xl p-4 space-y-3.5">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-foreground">Scene Generation ({scenes.length} Scenes)</h2>
            <Link
              to="/storyboard"
              search={savedProjectId ? { projectId: savedProjectId } : {}}
              className="text-xs font-semibold text-primary hover:underline"
            >
              Storyboard Editor →
            </Link>
          </div>

          {scenes.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border bg-secondary/40 p-5 text-center space-y-2">
              <Layers className="w-7 h-7 mx-auto text-muted-foreground" />
              <div className="text-xs font-semibold text-foreground">No scenes generated yet</div>
              <p className="text-[11px] text-muted-foreground">
                Click Save Config or Generate Video Plan to turn your setup into an editable storyboard.
              </p>
            </div>
          ) : (
            <>
              <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                {scenes.map((sc) => {
                  const selected = activeScene?.id === sc.id;
                  return (
                    <button
                      key={sc.id}
                      type="button"
                      onClick={() => setSelectedSceneId(sc.id)}
                      className={`w-full rounded-xl border p-2 text-left flex items-center justify-between gap-2 transition ${
                        selected ? "border-primary bg-primary/15" : "border-border bg-secondary/40 hover:border-primary/40"
                      }`}
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-foreground truncate">
                          {String(sc.sceneNumber).padStart(2, "0")} {sc.title}
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          {sc.durationSec}s · {sc.status.replace("_", " ")}
                        </div>
                      </div>
                      <span className="text-[10px] rounded-full bg-secondary px-2 py-0.5 text-muted-foreground">
                        {sc.variations.length} var
                      </span>
                    </button>
                  );
                })}
              </div>

              {activeScene && (
                <div className="space-y-2.5 border-t border-border/80 pt-3">
                  <div className="relative aspect-video rounded-xl border border-border bg-secondary/70 overflow-hidden flex items-center justify-center">
                    {activeScene.variations[0]?.url ? (
                      <div className="text-center p-3 space-y-1">
                        <span className="inline-flex rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">
                          Mock Preview Asset (0 AI Spend)
                        </span>
                        <div className="text-xs font-medium text-foreground line-clamp-2">{activeScene.title}</div>
                      </div>
                    ) : (
                      <div className="text-center p-3 text-xs text-muted-foreground">
                        No visual generated yet for Scene {activeScene.sceneNumber}.
                      </div>
                    )}
                  </div>

                  <div className="flex gap-1.5 border-b border-border pb-1.5 text-xs">
                    {(["details", "regenerate", "jobs"] as const).map((t) => (
                      <button
                        key={t}
                        type="button"
                        onClick={() => setDetailTab(t)}
                        className={`rounded-lg px-2.5 py-1 font-medium capitalize ${
                          detailTab === t ? "gradient-primary text-white" : "text-muted-foreground hover:text-foreground"
                        }`}
                      >
                        {t}
                      </button>
                    ))}
                  </div>

                  {detailTab === "details" && (
                    <div className="space-y-1.5 text-xs">
                      <div className="font-semibold text-foreground">
                        Scene {activeScene.sceneNumber}: {activeScene.title}
                      </div>
                      <p className="text-[11px] text-muted-foreground">{activeScene.imagePrompt}</p>
                    </div>
                  )}

                  {detailTab === "regenerate" && (
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void runMockQueueJob(false, activeScene.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-border bg-secondary px-2.5 py-1.5 text-xs font-semibold hover:bg-accent"
                      >
                        <RefreshCw className="w-3 h-3" /> Regenerate This Scene
                      </button>
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void runMockQueueJob(true, activeScene.id)}
                        className="inline-flex items-center gap-1 rounded-lg border border-amber-500/40 bg-amber-500/10 px-2.5 py-1.5 text-xs font-semibold text-amber-600 dark:text-amber-300"
                      >
                        Test Failure Recovery
                      </button>
                    </div>
                  )}

                  {detailTab === "jobs" && (
                    <div className="rounded-xl border border-border bg-secondary/50 p-2.5 text-xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-medium">Queue State</span>
                        <span className="font-semibold capitalize text-primary">{mockJobStatus}</span>
                      </div>
                      {mockJobError && (
                        <div className="text-[11px] text-red-500">{mockJobError}</div>
                      )}
                      {mockJobStatus === "failed" && (
                        <button
                          type="button"
                          onClick={() => void runMockQueueJob(false)}
                          className="rounded-lg gradient-primary px-2.5 py-1 text-[11px] font-semibold text-white"
                        >
                          Retry Failed Job
                        </button>
                      )}
                    </div>
                  )}
                </div>
              )}
            </>
          )}
        </section>
      </div>

      {/* Bottom Sticky Cost & Action Footer */}
      <footer className="glass rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div className="flex flex-wrap items-center gap-5 text-xs">
          <div>
            <div className="text-muted-foreground">Estimated Credits</div>
            <div className="text-base font-bold text-foreground">
              {costEstimate.pricingStatus === "unavailable"
                ? "Pricing Unavailable"
                : `≈ ${costEstimate.userCreditCost} Credits`}
            </div>
          </div>
          <div>
            <div className="text-muted-foreground">Strategy & Routing</div>
            <div className="font-semibold text-foreground capitalize">
              {qualityStrategy.replace("_", " ")} · {productionMode.replace("_", " ")}
            </div>
          </div>
          <div>
            <div className="text-muted-foreground">Editing Handoff</div>
            <div className="flex items-center gap-2">
              <Link
                to="/script-editor"
                search={savedProjectId ? { projectId: savedProjectId } : {}}
                className="font-semibold text-primary hover:underline"
              >
                Script
              </Link>
              <Link
                to="/storyboard"
                search={savedProjectId ? { projectId: savedProjectId } : {}}
                className="font-semibold text-primary hover:underline"
              >
                Storyboard
              </Link>
              <Link to="/projects" className="font-semibold text-primary hover:underline">
                Workspace
              </Link>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {mockJobStatus === "running" && (
            <button
              type="button"
              onClick={() => setMockJobStatus("idle")}
              className="rounded-xl border border-border px-3 py-2 text-xs font-semibold text-muted-foreground hover:text-foreground"
            >
              <X className="w-3.5 h-3.5 inline mr-1" /> Cancel
            </button>
          )}
          <button
            type="button"
            disabled={busy}
            onClick={() => void runMockQueueJob(false)}
            className="inline-flex items-center gap-2 rounded-xl gradient-primary px-5 py-2.5 text-sm font-semibold text-white shadow-[var(--shadow-glow)] hover:brightness-110 transition"
          >
            <Sparkles className="w-4 h-4" /> Submit Mock Production Job
          </button>
        </div>
      </footer>
    </div>
  );
}
