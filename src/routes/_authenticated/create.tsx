import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import {
  ArrowLeft,
  ArrowRight,
  Bot,
  Camera,
  Check,
  Clock,
  Film,
  Image as ImageIcon,
  Layers,
  Loader2,
  Mic,
  Save,
  Sparkles,
  Type,
  Upload,
  Video,
  Wand2,
  X,
} from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { getAccessInfo, canGenerate, useAccess } from "@/lib/access";
import { generateAiCarousel } from "@/lib/carousel-ai.functions";
import { generateAiVideoScript } from "@/lib/video-ai.functions";
import {
  CONTENT_TYPES_BY_ID,
  type ContentTypeId,
} from "@/lib/content-types";
import {
  GENERATION_COST,
  PLATFORMS,
  STYLES,
  TONES,
  VOICES,
  getStyle,
} from "@/lib/constants";
import { estimateProjectCredits } from "@/lib/credit-costs";
import { ALL_LANGUAGES } from "@/lib/languages";
import { resolveContentLanguage } from "@/lib/content-language";
import { saveOutput } from "@/lib/local-store";
import { getTemplateBySlugFn } from "@/lib/templates.functions";
import { listBrandKitsFn } from "@/lib/brand-kit.functions";
import { usePlanAccess } from "@/lib/use-plan-access";
import {
  FLOW_WRITER_MODELS,
  generateMockScriptDraft,
  type FlowWriterProviderId,
} from "@/lib/engines/flow-writer";
import {
  estimateProductionCost,
  routeProductionEngine,
  type ProductionMode as RouterProductionMode,
  type QualityStrategy,
} from "@/lib/production";
import {
  DEFAULT_FOLDERS,
  createProjectDraft,
  suggestFolderForType,
} from "@/lib/project-workspace";
import { MockDataBadge } from "@/components/studio/page-primitives";

const VALID_TYPES = new Set<ContentTypeId>([
  "long_video",
  "short_reel",
  "talking_object",
  "documentary",
  "product_promo",
  "carousel",
  "ai_image",
  "thumbnail",
  "caption_only",
  "seo_pack",
  "linkedin_post",
]);

export const Route = createFileRoute("/_authenticated/create")({
  validateSearch: (
    s: Record<string, unknown>,
  ): {
    type?: ContentTypeId;
    template?: string;
    prompt?: string;
    mode?: "beginner" | "advanced";
  } => {
    const t =
      typeof s.type === "string" && VALID_TYPES.has(s.type as ContentTypeId)
        ? (s.type as ContentTypeId)
        : undefined;
    const template = typeof s.template === "string" ? s.template : undefined;
    const prompt = typeof s.prompt === "string" ? s.prompt : undefined;
    const mode = s.mode === "advanced" || s.mode === "beginner" ? s.mode : undefined;
    return {
      ...(t ? { type: t } : {}),
      ...(template ? { template } : {}),
      ...(prompt ? { prompt } : {}),
      ...(mode ? { mode } : {}),
    };
  },
  component: CreateNewProjectPage,
});

type QuickTypeTile = {
  id: ContentTypeId;
  label: string;
  icon: typeof Video;
  tone: string;
  defaultAspect: "16:9" | "9:16" | "1:1" | "4:5";
  defaultPlatform: string;
  defaultDurationSec: number;
};

const CORE_TYPES: QuickTypeTile[] = [
  {
    id: "long_video",
    label: "Video",
    icon: Video,
    tone: "text-violet-600 dark:text-violet-300 bg-violet-500/15",
    defaultAspect: "16:9",
    defaultPlatform: "youtube",
    defaultDurationSec: 480,
  },
  {
    id: "short_reel",
    label: "Short Video",
    icon: Film,
    tone: "text-pink-600 dark:text-pink-300 bg-pink-500/15",
    defaultAspect: "9:16",
    defaultPlatform: "instagram",
    defaultDurationSec: 30,
  },
  {
    id: "documentary",
    label: "Documentary",
    icon: Camera,
    tone: "text-amber-600 dark:text-amber-300 bg-amber-500/15",
    defaultAspect: "16:9",
    defaultPlatform: "youtube",
    defaultDurationSec: 600,
  },
  {
    id: "ai_image",
    label: "Image",
    icon: ImageIcon,
    tone: "text-teal-600 dark:text-teal-300 bg-teal-500/15",
    defaultAspect: "1:1",
    defaultPlatform: "instagram",
    defaultDurationSec: 0,
  },
  {
    id: "thumbnail",
    label: "Thumbnail",
    icon: Sparkles,
    tone: "text-orange-600 dark:text-orange-300 bg-orange-500/15",
    defaultAspect: "16:9",
    defaultPlatform: "youtube",
    defaultDurationSec: 0,
  },
  {
    id: "carousel",
    label: "Carousel",
    icon: Layers,
    tone: "text-sky-600 dark:text-sky-300 bg-sky-500/15",
    defaultAspect: "4:5",
    defaultPlatform: "instagram",
    defaultDurationSec: 0,
  },
  {
    id: "caption_only",
    label: "Social Post",
    icon: Type,
    tone: "text-emerald-600 dark:text-emerald-300 bg-emerald-500/15",
    defaultAspect: "1:1",
    defaultPlatform: "linkedin",
    defaultDurationSec: 0,
  },
];

const EXTRA_TYPES: QuickTypeTile[] = [
  {
    id: "talking_object",
    label: "Talking Object",
    icon: Mic,
    tone: "text-fuchsia-600 dark:text-fuchsia-300 bg-fuchsia-500/15",
    defaultAspect: "9:16",
    defaultPlatform: "instagram",
    defaultDurationSec: 30,
  },
  {
    id: "product_promo",
    label: "Product Promo",
    icon: Wand2,
    tone: "text-indigo-600 dark:text-indigo-300 bg-indigo-500/15",
    defaultAspect: "9:16",
    defaultPlatform: "instagram",
    defaultDurationSec: 30,
  },
  {
    id: "seo_pack",
    label: "SEO Pack",
    icon: Bot,
    tone: "text-cyan-600 dark:text-cyan-300 bg-cyan-500/15",
    defaultAspect: "16:9",
    defaultPlatform: "youtube",
    defaultDurationSec: 0,
  },
  {
    id: "linkedin_post",
    label: "LinkedIn Post",
    icon: Type,
    tone: "text-blue-600 dark:text-blue-300 bg-blue-500/15",
    defaultAspect: "1:1",
    defaultPlatform: "linkedin",
    defaultDurationSec: 0,
  },
];

const AUDIENCE_PRESETS = [
  "Content Creators",
  "Tech Enthusiasts & Developers",
  "Students & Beginners",
  "Small Businesses & Founders",
  "Regional Audience (Telugu / Hindi)",
  "Educators & Coaches",
];

const NARRATION_STYLES = [
  "Informative & Engaging",
  "Cinematic Storytelling",
  "High-Energy Creator",
  "Calm Documentary",
  "Conversational & Friendly",
];

const DURATION_OPTIONS: Array<{ label: string; sec: number }> = [
  { label: "15 seconds (Short)", sec: 15 },
  { label: "30 seconds (Reel / Short)", sec: 30 },
  { label: "60 seconds (Short)", sec: 60 },
  { label: "3 – 5 minutes", sec: 240 },
  { label: "8 – 12 minutes", sec: 600 },
  { label: "15 – 20 minutes", sec: 1080 },
];

const ASPECT_OPTIONS: Array<{ id: "16:9" | "9:16" | "1:1" | "4:5"; label: string }> = [
  { id: "16:9", label: "16:9 (YouTube / Widescreen)" },
  { id: "9:16", label: "9:16 (Shorts / Reels / TikTok)" },
  { id: "1:1", label: "1:1 (Square Post)" },
  { id: "4:5", label: "4:5 (Instagram / LinkedIn Carousel)" },
];

const LANGUAGE_CHOICES = [
  "English",
  "Telugu",
  "Hindi",
  "Auto",
  ...ALL_LANGUAGES.map((l) => l.id).filter((id) => !["English", "Telugu", "Hindi"].includes(id)),
];

function CreateNewProjectPage() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const search = Route.useSearch();
  const { data: access } = useAccess();
  const { canPath } = usePlanAccess();
  const listBrandKits = useServerFn(listBrandKitsFn);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const initialType: ContentTypeId = search.type ?? "long_video";
  const initialTile = [...CORE_TYPES, ...EXTRA_TYPES].find((t) => t.id === initialType) ?? CORE_TYPES[0];

  const [mode, setMode] = useState<"beginner" | "advanced">(search.mode ?? "beginner");
  const [contentType, setContentType] = useState<ContentTypeId>(initialType);
  const [projectName, setProjectName] = useState("");
  const [topic, setTopic] = useState(search.prompt ?? "");
  const [script, setScript] = useState("");
  const [refImages, setRefImages] = useState<Array<{ name: string; dataUrl: string }>>([]);

  const [audience, setAudience] = useState("Content Creators");
  const [platform, setPlatform] = useState(initialTile.defaultPlatform);
  const [language, setLanguage] = useState("English");
  const [durationSec, setDurationSec] = useState(initialTile.defaultDurationSec || 480);
  const [aspectRatio, setAspectRatio] = useState<"16:9" | "9:16" | "1:1" | "4:5">(initialTile.defaultAspect);
  const [styleId, setStyleId] = useState("cinematic");
  const [narrationStyle, setNarrationStyle] = useState(NARRATION_STYLES[0]);
  const [voiceId, setVoiceId] = useState(VOICES[0].id);
  const [tone, setTone] = useState("Educational");
  const [aiModel, setAiModel] = useState<FlowWriterProviderId>("flowwriter-mock");
  const [providerMode, setProviderMode] = useState<"native" | "hybrid" | "premium">("hybrid");
  const [qualityStrategy, setQualityStrategy] = useState<QualityStrategy>("economy");
  const [productionMode, setProductionMode] = useState<"automatic" | "manual">("automatic");
  const [selectedBrand, setSelectedBrand] = useState("");
  const [folder, setFolder] = useState(() => suggestFolderForType(initialType, initialTile.defaultPlatform));
  const [slideCount, setSlideCount] = useState(7);

  const [savingDraft, setSavingDraft] = useState(false);
  const [creating, setCreating] = useState(false);

  const { data: template } = useQuery({
    queryKey: ["template", search.template],
    enabled: !!search.template,
    queryFn: () => getTemplateBySlugFn({ data: { slug: search.template! } }),
  });

  const { data: brandKits } = useQuery({
    queryKey: ["brand-kits"],
    queryFn: () => listBrandKits(),
  });

  useEffect(() => {
    if (!template) return;
    if (template.name && !projectName) setProjectName(template.name);
    if (template.default_prompt && !topic) setTopic(template.default_prompt);
    if (template.style) setStyleId(template.style);
    if (template.platform) setPlatform(template.platform);
    if (
      template.aspect_ratio === "16:9" ||
      template.aspect_ratio === "9:16" ||
      template.aspect_ratio === "1:1" ||
      template.aspect_ratio === "4:5"
    ) {
      setAspectRatio(template.aspect_ratio);
    }
    toast.success(`Template loaded: ${template.name}`, { duration: 2500 });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [template?.slug]);

  function handleSelectType(tile: QuickTypeTile) {
    setContentType(tile.id);
    setAspectRatio(tile.defaultAspect);
    setPlatform(tile.defaultPlatform);
    if (tile.defaultDurationSec > 0) setDurationSec(tile.defaultDurationSec);
    setFolder(suggestFolderForType(tile.id, tile.defaultPlatform));
  }

  function handleUploadRefs(files: FileList | null) {
    if (!files?.length) return;
    const allowed = Array.from(files).slice(0, Math.max(0, 4 - refImages.length));
    for (const file of allowed) {
      if (!file.type.startsWith("image/")) {
        toast.error(`${file.name}: please upload PNG, JPG, or WebP images only.`);
        continue;
      }
      if (file.size > 4 * 1024 * 1024) {
        toast.error(`${file.name}: image must be under 4 MB.`);
        continue;
      }
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === "string") {
          setRefImages((prev) =>
            prev.length >= 4 ? prev : [...prev, { name: file.name, dataUrl: reader.result as string }],
          );
        }
      };
      reader.readAsDataURL(file);
    }
  }

  function handleMockScriptFill() {
    const draft = generateMockScriptDraft({
      topic: topic.trim() || projectName.trim() || "CreatorFlowAI Content Guide",
      language,
      contentType,
      durationSec,
    });
    setScript(draft);
    toast.success("Draft script generated with Mock FlowWriter (0 credits used).");
  }

  const estimate = useMemo(
    () =>
      estimateProjectCredits({
        contentType,
        lengthSec: durationSec,
        slideCount,
        language: language === "Auto" ? "English" : language,
      }),
    [contentType, durationSec, slideCount, language],
  );

  const routerMode: RouterProductionMode =
    providerMode === "native" ? "native" : providerMode === "premium" ? "premium_api" : "smart_hybrid";

  const engineDecision = useMemo(
    () =>
      routeProductionEngine(
        {
          capability:
            contentType === "ai_image" || contentType === "thumbnail"
              ? "image_generation"
              : "scriptwriting",
          productionMode: routerMode,
          qualityStrategy,
          language: language === "Telugu" ? "te" : language === "Hindi" ? "hi" : "en",
          preferredModelId: aiModel,
          userTier: (access?.plan?.toLowerCase() as "free" | "starter" | "creator" | "pro") || "free",
          allowPaidFallback: providerMode !== "native",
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
    [contentType, routerMode, qualityStrategy, language, aiModel, access?.plan, providerMode],
  );

  const unifiedEstimate = useMemo(
    () =>
      estimateProductionCost({
        modelId: aiModel === "flowwriter-native-local" ? "flowwriter-qwen-native" : aiModel === "openrouter-live" ? "google/gemini-2.5-flash" : "flowwriter-mock",
        productionMode: routerMode,
        qualityStrategy,
        contentType,
        durationSec,
        language: language === "Telugu" ? "te" : language === "Hindi" ? "hi" : "en",
      }),
    [aiModel, routerMode, qualityStrategy, contentType, durationSec, language],
  );

  const selectedStyleDef = getStyle(styleId);
  const selectedTypeMeta = CONTENT_TYPES_BY_ID[contentType];
  const visibleTypeTiles = mode === "advanced" ? [...CORE_TYPES, ...EXTRA_TYPES] : CORE_TYPES;
  const isVideoType = ["long_video", "short_reel", "documentary", "talking_object", "product_promo"].includes(
    contentType,
  );

  const durationDisplay =
    contentType === "carousel"
      ? `${slideCount} slides`
      : isVideoType
        ? durationSec >= 60
          ? `${Math.round(durationSec / 60)} min`
          : `${durationSec}s`
        : "Single asset";

  async function handleSaveDraft() {
    const cleanTitle = projectName.trim() || topic.trim().slice(0, 64);
    const cleanTopic = topic.trim() || projectName.trim();
    if (!cleanTitle || !cleanTopic) {
      toast.error("Please enter a project name or topic before saving a draft.");
      return;
    }
    if (!access?.userId) {
      toast.error("Please sign in to save your project draft.");
      return;
    }
    setSavingDraft(true);
    try {
      const created = await createProjectDraft({
        userId: access.userId,
        title: cleanTitle.slice(0, 100),
        topic: cleanTopic.slice(0, 500),
        contentType,
        audience,
        platform,
        language: resolveContentLanguage(language, cleanTopic),
        durationSec: isVideoType ? durationSec : undefined,
        aspectRatio,
        style: styleId,
        tone,
        voice: voiceId,
        brand: selectedBrand || null,
        script,
        folder,
        status: "draft",
        metadata: {
          folder,
          production_mode: productionMode,
          provider_mode: providerMode,
          quality_strategy: qualityStrategy,
          ai_model: aiModel,
          narration_style: narrationStyle,
          reference_images: refImages,
          created_via: "screen02",
        },
      });

      await Promise.all([
        qc.invalidateQueries({ queryKey: ["dashboard-recent-projects"] }),
        qc.invalidateQueries({ queryKey: ["dashboard-counts"] }),
        qc.invalidateQueries({ queryKey: ["workspace-projects"] }),
        qc.invalidateQueries({ queryKey: ["projects-section"] }),
        qc.invalidateQueries({ queryKey: ["module-counts"] }),
      ]);

      toast.success(`Draft "${created.title}" saved (0 credits used).`, {
        description: created._localOnly ? "Saved to local browser drafts." : "Saved to your workspace.",
      });

      if (canPath("/projects").allowed) {
        void navigate({ to: "/projects" });
      } else {
        void navigate({ to: "/projects/$id", params: { id: created.id } });
      }
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save draft");
    } finally {
      setSavingDraft(false);
    }
  }

  async function handleCreateProject() {
    const cleanTitle = projectName.trim() || topic.trim().slice(0, 64);
    const cleanTopic = topic.trim() || projectName.trim();
    if (!cleanTitle || !cleanTopic) {
      toast.error("Please enter a Project Name and Topic / Idea.");
      return;
    }

    // In Phase 02 mock/manual mode, create a safe project without initiating paid AI requests.
    if (aiModel !== "openrouter-live" || productionMode === "manual") {
      if (!access?.userId) {
        toast.error("Please sign in first.");
        return;
      }
      setCreating(true);
      try {
        const mockScript =
          script.trim() ||
          generateMockScriptDraft({
            topic: cleanTopic,
            language,
            contentType,
            durationSec,
          });
        const created = await createProjectDraft({
          userId: access.userId,
          title: cleanTitle.slice(0, 100),
          topic: cleanTopic.slice(0, 500),
          contentType,
          audience,
          platform,
          language: resolveContentLanguage(language, cleanTopic),
          durationSec: isVideoType ? durationSec : undefined,
          aspectRatio,
          style: styleId,
          tone,
          voice: voiceId,
          brand: selectedBrand || null,
          script: mockScript,
          folder,
          status: "draft",
          metadata: {
            folder,
            production_mode: productionMode,
            provider_mode: providerMode,
            ai_model: aiModel,
            narration_style: narrationStyle,
            reference_images: refImages,
            created_via: "screen02",
            is_mock_draft: aiModel === "flowwriter-mock",
          },
        });
        await Promise.all([
          qc.invalidateQueries({ queryKey: ["dashboard-recent-projects"] }),
          qc.invalidateQueries({ queryKey: ["dashboard-counts"] }),
          qc.invalidateQueries({ queryKey: ["workspace-projects"] }),
          qc.invalidateQueries({ queryKey: ["module-counts"] }),
        ]);
        toast.success("Project created in safe Mock / Draft mode (0 credits charged).");
        void navigate({ to: "/projects/$id", params: { id: created.id } });
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Could not create project");
      } finally {
        setCreating(false);
      }
      return;
    }

    // Live provider path (preserved from original /create logic)
    setCreating(true);
    try {
      const acc = await getAccessInfo();
      if (!acc) throw new Error("Not signed in");
      if (!canGenerate(acc, GENERATION_COST)) {
        toast.error("Not enough credits. Save as a draft or top up credits.", {
          action: { label: "See plans", onClick: () => void navigate({ to: "/pricing" }) },
        });
        return;
      }
      const isCarousel = contentType === "carousel";
      const styleLabel = selectedStyleDef.label;

      let aiCarousel: Awaited<ReturnType<typeof generateAiCarousel>> | null = null;
      let aiVideo: Awaited<ReturnType<typeof generateAiVideoScript>> | null = null;

      if (isCarousel) {
        aiCarousel = await generateAiCarousel({
          data: {
            topic: cleanTopic,
            tone,
            platform,
            styleLabel,
            slideCount,
            aspectRatio,
            language,
          },
        });
      } else {
        aiVideo = await generateAiVideoScript({
          data: {
            topic: cleanTopic,
            tone,
            platform,
            styleLabel,
            contentType,
            audience,
            language,
            ...(isVideoType ? { targetLengthSec: durationSec } : {}),
          },
        });
      }

      const finalTitle = cleanTitle || (aiCarousel ? aiCarousel.title : aiVideo!.reel_title || aiVideo!.title);
      const { data: project, error: pErr } = await supabase
        .from("projects")
        .insert({
          user_id: acc.userId,
          title: finalTitle,
          project_name: finalTitle,
          content_type: contentType,
          topic: cleanTopic,
          audience,
          platform,
          tone,
          style: styleId,
          voice: voiceId,
          aspect_ratio: aspectRatio,
          duration_sec: isVideoType ? durationSec : null,
          brand: selectedBrand || null,
          status: "generated",
          language: resolveContentLanguage(language, cleanTopic),
          metadata: {
            folder,
            production_mode: productionMode,
            provider_mode: providerMode,
            ai_model: aiModel,
            narration_style: narrationStyle,
            created_via: "screen02",
          },
        })
        .select()
        .single();
      if (pErr) throw pErr;

      if (aiCarousel) {
        const slides = aiCarousel.slides;
        await saveOutput(project.id, {
          title: aiCarousel.title,
          hook: slides[0]?.headline ?? "",
          script: slides.map((s) => `Slide ${s.n}: ${s.headline}\n${s.body}`).join("\n\n"),
          captions: aiCarousel.caption || "",
          hashtags: aiCarousel.hashtags ?? [],
          scenes: [],
          image_prompts: slides.map((s) => ({ n: s.n, prompt: s.image_prompt, style: styleLabel })),
          thumbnail_ideas: [],
          carousel_slides: slides,
          aspect_ratio: aspectRatio,
          slide_count: slideCount,
        });
      } else if (aiVideo) {
        await saveOutput(project.id, {
          title: finalTitle,
          hook: aiVideo.scenes[0]?.voiceover ?? "",
          script: aiVideo.scenes.map((s) => `Scene ${s.n}: ${s.voiceover}`).join("\n\n"),
          captions: aiVideo.caption || "",
          hashtags: aiVideo.hashtags ?? [],
          scenes: aiVideo.scenes.map((s) => ({
            n: s.n,
            visual: s.visual,
            voiceover: s.voiceover,
            duration: s.duration || "3s",
            on_screen_text: s.on_screen_text || "",
          })),
          image_prompts: aiVideo.scenes.map((s) => ({ n: s.n, prompt: s.image_prompt, style: styleLabel })),
          thumbnail_ideas: [],
        });
      }

      await qc.invalidateQueries({ queryKey: ["access"] });
      await qc.invalidateQueries({ queryKey: ["dashboard-recent-projects"] });
      await qc.invalidateQueries({ queryKey: ["workspace-projects"] });
      toast.success("Project generated!");
      void navigate({ to: "/projects/$id", params: { id: project.id } });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not create project");
    } finally {
      setCreating(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Top breadcrumb + Header + Mode toggle */}
      <div className="space-y-3">
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-muted-foreground hover:text-foreground transition"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Dashboard
        </Link>

        <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                Create New Project
              </h1>
              <MockDataBadge label="Mock FlowWriter Ready · ₹0 Spend" />
            </div>
            <p className="text-sm text-muted-foreground mt-1">
              Set up your content project, save a zero-cost draft, or prepare production settings.
            </p>
          </div>

          <div
            role="tablist"
            aria-label="Creation mode"
            className="inline-flex self-start rounded-xl border border-border bg-card p-1"
          >
            <button
              type="button"
              role="tab"
              aria-selected={mode === "beginner"}
              onClick={() => setMode("beginner")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                mode === "beginner"
                  ? "gradient-primary text-white shadow-[var(--shadow-glow)]"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Sparkles className="w-3.5 h-3.5" /> Beginner (Guided)
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={mode === "advanced"}
              onClick={() => setMode("advanced")}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3.5 py-2 text-xs font-semibold transition ${
                mode === "advanced"
                  ? "gradient-primary text-white shadow-[var(--shadow-glow)]"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              <Bot className="w-3.5 h-3.5" /> Advanced (Full Control)
            </button>
          </div>
        </div>
      </div>

      {/* Main 3-Column Studio Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Column 1: Content Type + Project Details */}
        <div className="lg:col-span-5 space-y-5">
          {/* Step 1: Content Type */}
          <section className="glass rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2.5">
                <span className="grid h-6 w-6 place-items-center rounded-full gradient-primary text-xs font-bold text-white">
                  1
                </span>
                <div>
                  <h2 className="text-sm font-semibold text-foreground">Content Type</h2>
                  <p className="text-xs text-muted-foreground">Choose what you want to create.</p>
                </div>
              </div>
              {contentType === "carousel" && (
                <Link to="/create/carousel" className="text-xs font-semibold text-primary hover:underline">
                  Carousel Wizard →
                </Link>
              )}
            </div>

            <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
              {visibleTypeTiles.map((tile) => {
                const active = contentType === tile.id;
                return (
                  <button
                    key={tile.id}
                    type="button"
                    onClick={() => handleSelectType(tile)}
                    className={`rounded-xl border p-2.5 flex flex-col items-center justify-center gap-1.5 text-center transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${
                      active
                        ? "border-primary bg-primary/12 shadow-sm"
                        : "border-border bg-secondary/40 hover:border-primary/40 hover:bg-secondary/70"
                    }`}
                  >
                    <span className={`grid h-8 w-8 place-items-center rounded-lg ${tile.tone}`}>
                      <tile.icon className="w-4 h-4" />
                    </span>
                    <span className="text-[11px] font-semibold text-foreground leading-tight">{tile.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Step 2: Project Details */}
          <section className="glass rounded-2xl p-4 sm:p-5 space-y-4">
            <div className="flex items-center gap-2.5">
              <span className="grid h-6 w-6 place-items-center rounded-full gradient-primary text-xs font-bold text-white">
                2
              </span>
              <h2 className="text-sm font-semibold text-foreground">Project Details</h2>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="cf-project-name" className="font-medium text-foreground">
                  Project Name <span className="text-rose-500">*</span>
                </label>
                <span className="text-muted-foreground">{projectName.length} / 100</span>
              </div>
              <input
                id="cf-project-name"
                maxLength={100}
                value={projectName}
                onChange={(e) => setProjectName(e.target.value)}
                placeholder="e.g. AI Tools in Telugu — Top 5"
                className="input-base"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs">
                <label htmlFor="cf-project-topic" className="font-medium text-foreground">
                  Topic / Idea <span className="text-rose-500">*</span>
                </label>
                <span className="text-muted-foreground">{topic.length} / 500</span>
              </div>
              <textarea
                id="cf-project-topic"
                rows={3}
                maxLength={500}
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                placeholder="Describe your idea in English, Telugu (తెలుగు), or Hindi (हिन्दी)…"
                className="input-base resize-y min-h-[82px]"
              />
            </div>

            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                <label htmlFor="cf-project-script" className="font-medium text-foreground">
                  Script <span className="text-muted-foreground font-normal">(Optional)</span>
                </label>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={handleMockScriptFill}
                    className="inline-flex items-center gap-1 rounded-lg border border-primary/40 bg-primary/10 px-2.5 py-1 text-[11px] font-semibold text-primary hover:bg-primary/20 transition"
                  >
                    <Sparkles className="w-3 h-3" /> Draft with Mock AI
                  </button>
                  <span className="text-muted-foreground">{script.length} / 5,000</span>
                </div>
              </div>
              <textarea
                id="cf-project-script"
                rows={4}
                maxLength={5000}
                value={script}
                onChange={(e) => setScript(e.target.value)}
                placeholder="Paste your narration script or click 'Draft with Mock AI'…"
                className="input-base resize-y min-h-[104px]"
              />
            </div>

            {/* Reference Images */}
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs">
                <span className="font-medium text-foreground">
                  Reference Images <span className="text-muted-foreground font-normal">(Optional · max 4)</span>
                </span>
                <span className="text-muted-foreground">{refImages.length} / 4</span>
              </div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                multiple
                className="hidden"
                onChange={(e) => {
                  handleUploadRefs(e.target.files);
                  e.target.value = "";
                }}
              />
              <div className="grid grid-cols-4 gap-2">
                {refImages.map((img, idx) => (
                  <div
                    key={`${img.name}-${idx}`}
                    className="relative aspect-square rounded-xl overflow-hidden border border-border bg-secondary"
                  >
                    <img src={img.dataUrl} alt={img.name} className="h-full w-full object-cover" />
                    <button
                      type="button"
                      aria-label={`Remove ${img.name}`}
                      onClick={() => setRefImages((prev) => prev.filter((_, i) => i !== idx))}
                      className="absolute top-1 right-1 grid h-5 w-5 place-items-center rounded-full bg-black/75 text-white hover:bg-rose-600 transition"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
                {refImages.length < 4 && (
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="aspect-square rounded-xl border border-dashed border-border bg-secondary/50 hover:border-primary/50 hover:bg-secondary flex flex-col items-center justify-center gap-1 text-[10px] font-medium text-muted-foreground hover:text-foreground transition p-1"
                  >
                    <Upload className="w-4 h-4" />
                    <span>Upload</span>
                  </button>
                )}
              </div>
            </div>
          </section>
        </div>

        {/* Column 2: Production Settings */}
        <section className="lg:col-span-4 glass rounded-2xl p-4 sm:p-5 space-y-3.5">
          <div className="flex items-center gap-2.5">
            <span className="grid h-6 w-6 place-items-center rounded-full gradient-primary text-xs font-bold text-white">
              3
            </span>
            <div>
              <h2 className="text-sm font-semibold text-foreground">Production Settings</h2>
              <p className="text-xs text-muted-foreground">Customize how your content is prepared.</p>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="cf-audience" className="text-xs font-medium text-foreground">
              Target Audience
            </label>
            <select
              id="cf-audience"
              value={audience}
              onChange={(e) => setAudience(e.target.value)}
              className="input-base"
            >
              {AUDIENCE_PRESETS.map((a) => (
                <option key={a} value={a}>
                  {a}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="cf-platform" className="text-xs font-medium text-foreground">
              Publishing Platform
            </label>
            <select
              id="cf-platform"
              value={platform}
              onChange={(e) => setPlatform(e.target.value)}
              className="input-base"
            >
              {PLATFORMS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="cf-language" className="text-xs font-medium text-foreground">
              Content Language (Telugu / Hindi / English & more)
            </label>
            <select
              id="cf-language"
              value={language}
              onChange={(e) => setLanguage(e.target.value)}
              className="input-base"
            >
              {LANGUAGE_CHOICES.map((l) => (
                <option key={l} value={l}>
                  {l === "Telugu" ? "Telugu (తెలుగు)" : l === "Hindi" ? "Hindi (हिन्दी)" : l}
                </option>
              ))}
            </select>
          </div>

          {isVideoType && (
            <div className="space-y-1">
              <label htmlFor="cf-duration" className="text-xs font-medium text-foreground">
                Duration
              </label>
              <select
                id="cf-duration"
                value={durationSec}
                onChange={(e) => setDurationSec(Number(e.target.value))}
                className="input-base"
              >
                {DURATION_OPTIONS.map((d) => (
                  <option key={d.sec} value={d.sec}>
                    {d.label}
                  </option>
                ))}
              </select>
            </div>
          )}

          {contentType === "carousel" && (
            <div className="space-y-1">
              <label htmlFor="cf-slides" className="text-xs font-medium text-foreground">
                Slide Count ({slideCount} slides)
              </label>
              <input
                id="cf-slides"
                type="range"
                min={3}
                max={10}
                value={slideCount}
                onChange={(e) => setSlideCount(Number(e.target.value))}
                className="w-full"
              />
            </div>
          )}

          <div className="space-y-1">
            <label htmlFor="cf-ratio" className="text-xs font-medium text-foreground">
              Aspect Ratio
            </label>
            <select
              id="cf-ratio"
              value={aspectRatio}
              onChange={(e) => setAspectRatio(e.target.value as "16:9" | "9:16" | "1:1" | "4:5")}
              className="input-base"
            >
              {ASPECT_OPTIONS.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div className="space-y-1">
              <label htmlFor="cf-style" className="text-xs font-medium text-foreground">
                Visual Style
              </label>
              <select
                id="cf-style"
                value={styleId}
                onChange={(e) => setStyleId(e.target.value)}
                className="input-base"
              >
                {STYLES.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1">
              <label htmlFor="cf-narration" className="text-xs font-medium text-foreground">
                Narration Style
              </label>
              <select
                id="cf-narration"
                value={narrationStyle}
                onChange={(e) => setNarrationStyle(e.target.value)}
                className="input-base"
              >
                {NARRATION_STYLES.map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="space-y-1">
            <label htmlFor="cf-model" className="text-xs font-medium text-foreground">
              AI Provider & Model
            </label>
            <select
              id="cf-model"
              value={aiModel}
              onChange={(e) => setAiModel(e.target.value as FlowWriterProviderId)}
              className="input-base"
            >
              {FLOW_WRITER_MODELS.map((m) => (
                <option key={m.id} value={m.id} disabled={m.id === "flowwriter-native-local"}>
                  {m.label}
                </option>
              ))}
            </select>
          </div>

          {mode === "advanced" && (
            <div className="space-y-3 pt-1 border-t border-border/80">
              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label htmlFor="cf-tone" className="text-xs font-medium text-foreground">
                    Tone
                  </label>
                  <select
                    id="cf-tone"
                    value={tone}
                    onChange={(e) => setTone(e.target.value)}
                    className="input-base"
                  >
                    {TONES.map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="cf-voice" className="text-xs font-medium text-foreground">
                    Voice Profile
                  </label>
                  <select
                    id="cf-voice"
                    value={voiceId}
                    onChange={(e) => setVoiceId(e.target.value)}
                    className="input-base"
                  >
                    {VOICES.map((v) => (
                      <option key={v.id} value={v.id}>
                        {v.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-medium text-foreground">Quality Strategy</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: "economy", label: "Economy" },
                      { id: "hybrid_pro", label: "Hybrid Pro" },
                      { id: "full_cinematic", label: "Cinematic" },
                    ] as const
                  ).map((qs) => (
                    <button
                      key={qs.id}
                      type="button"
                      onClick={() => setQualityStrategy(qs.id)}
                      className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium transition ${
                        qualityStrategy === qs.id
                          ? "border-primary bg-primary/15 text-foreground"
                          : "border-border bg-secondary/50 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {qs.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1">
                <span className="text-xs font-medium text-foreground">Provider Strategy</span>
                <div className="grid grid-cols-3 gap-1.5">
                  {(
                    [
                      { id: "native", label: "Native" },
                      { id: "hybrid", label: "Smart Hybrid" },
                      { id: "premium", label: "Premium" },
                    ] as const
                  ).map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      onClick={() => setProviderMode(pm.id)}
                      className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium transition ${
                        providerMode === pm.id
                          ? "border-primary bg-primary/15 text-foreground"
                          : "border-border bg-secondary/50 text-muted-foreground hover:text-foreground"
                      }`}
                    >
                      {pm.label}
                    </button>
                  ))}
                </div>
                <div className="rounded-lg border border-border/80 bg-secondary/40 px-2.5 py-1.5 text-[10px] text-muted-foreground">
                  {engineDecision.ok
                    ? `Engine Router: ${engineDecision.selectedEngine.name} (${engineDecision.isMock ? "Mock · ₹0" : engineDecision.modeUsed})`
                    : `Engine Notice: ${engineDecision.error.message}`}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2.5">
                <div className="space-y-1">
                  <label htmlFor="cf-folder" className="text-xs font-medium text-foreground">
                    Workspace Folder
                  </label>
                  <select
                    id="cf-folder"
                    value={folder}
                    onChange={(e) => setFolder(e.target.value)}
                    className="input-base"
                  >
                    {DEFAULT_FOLDERS.map((f) => (
                      <option key={f} value={f}>
                        {f}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="space-y-1">
                  <label htmlFor="cf-brand" className="text-xs font-medium text-foreground">
                    Brand Kit
                  </label>
                  <select
                    id="cf-brand"
                    value={selectedBrand}
                    onChange={(e) => setSelectedBrand(e.target.value)}
                    className="input-base"
                  >
                    <option value="">Default / None</option>
                    {(brandKits ?? []).map((b) => (
                      <option key={b.id} value={b.name}>
                        {b.name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          )}

          {/* Production Mode */}
          <div className="space-y-2 pt-1">
            <div className="text-xs font-medium text-foreground">Production Mode</div>
            <div className="space-y-2">
              {(
                [
                  {
                    id: "automatic",
                    title: "Automatic Production",
                    desc: "Prepare end-to-end plan and draft structure automatically.",
                  },
                  {
                    id: "manual",
                    title: "Manual Production",
                    desc: "Control each step (script, scenes, images, audio) before spending.",
                  },
                ] as const
              ).map((pm) => {
                const active = productionMode === pm.id;
                return (
                  <button
                    key={pm.id}
                    type="button"
                    onClick={() => setProductionMode(pm.id)}
                    className={`w-full text-left rounded-xl border p-3 flex items-start gap-2.5 transition ${
                      active
                        ? "border-primary bg-primary/12"
                        : "border-border bg-secondary/40 hover:border-primary/40"
                    }`}
                  >
                    <span
                      className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded-full border ${
                        active ? "border-primary bg-primary text-white" : "border-muted-foreground"
                      }`}
                    >
                      {active && <Check className="w-2.5 h-2.5" />}
                    </span>
                    <div>
                      <div className="text-xs font-semibold text-foreground">{pm.title}</div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">{pm.desc}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* Column 3: Sticky Project Summary */}
        <aside className="lg:col-span-3 glass rounded-2xl p-4 sm:p-5 space-y-4 lg:sticky lg:top-20">
          <h2 className="text-sm font-semibold text-foreground">Project Summary</h2>

          {/* Dynamic Preview Tile */}
          <div className="relative aspect-video w-full overflow-hidden rounded-xl border border-border bg-secondary">
            <img
              src={refImages[0]?.dataUrl || template?.preview_image_url || selectedStyleDef.image}
              alt={selectedStyleDef.label}
              className="h-full w-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/35 to-transparent p-3 flex flex-col justify-end">
              <div className="flex items-center gap-1.5 mb-1">
                <span className="rounded bg-primary/90 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                  {selectedTypeMeta?.short ?? contentType}
                </span>
                <span className="rounded bg-black/65 px-1.5 py-0.5 text-[10px] font-medium text-white">
                  {language}
                </span>
              </div>
              <div className="text-xs font-bold text-white line-clamp-2">
                {projectName.trim() || topic.trim() || "Untitled CreatorFlowAI Project"}
              </div>
            </div>
          </div>

          <dl className="space-y-2 text-xs">
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Content Type</dt>
              <dd className="font-semibold text-foreground">{selectedTypeMeta?.label ?? contentType}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Estimated Duration</dt>
              <dd className="font-semibold text-foreground">{durationDisplay}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Aspect Ratio</dt>
              <dd className="font-semibold text-foreground">{aspectRatio}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Language</dt>
              <dd className="font-semibold text-foreground">{language}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Platform</dt>
              <dd className="font-semibold text-foreground capitalize">{platform}</dd>
            </div>
            <div className="flex items-center justify-between gap-2">
              <dt className="text-muted-foreground">Production Mode</dt>
              <dd className="font-semibold text-foreground capitalize">{productionMode}</dd>
            </div>
          </dl>

          <div className="rounded-xl border border-primary/30 bg-primary/10 p-3 text-center space-y-1">
            <div className="text-[11px] font-medium text-muted-foreground">
              Estimated Full Generation Cost
            </div>
            <div className="text-xl font-bold text-foreground [font-family:'Space_Grotesk',Inter,sans-serif]">
              {unifiedEstimate.pricingStatus === "unavailable"
                ? "Pricing Unavailable"
                : `≈ ${unifiedEstimate.isMock ? estimate.total : (unifiedEstimate.userCreditCost ?? estimate.total)} Credits`}
            </div>
            <div className="text-[10px] text-muted-foreground">
              {unifiedEstimate.pricingStatus === "unavailable"
                ? unifiedEstimate.reason
                : `${estimate.parts} · ${qualityStrategy.replace("_", " ")}`}
            </div>
            <div className="pt-1 text-[10px] font-semibold text-teal-600 dark:text-teal-300">
              {aiModel === "flowwriter-mock"
                ? "Dev Mock Mode · Save Draft & Mock Create use 0 credits"
                : "Saving a Draft uses 0 credits"}
            </div>
          </div>

          <div className="space-y-2">
            <button
              type="button"
              disabled={savingDraft || creating}
              onClick={handleSaveDraft}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-border bg-secondary hover:bg-accent text-foreground py-2.5 text-sm font-semibold transition disabled:opacity-60"
            >
              {savingDraft ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              Save Draft (0 Credits)
            </button>

            <button
              type="button"
              disabled={creating || savingDraft}
              onClick={handleCreateProject}
              className="w-full inline-flex items-center justify-center gap-2 rounded-xl gradient-primary text-white py-2.5 text-sm font-semibold shadow-[var(--shadow-glow)] hover:brightness-110 transition disabled:opacity-60"
            >
              {creating ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <>
                  <span>{aiModel === "openrouter-live" ? "Generate Project" : "Create Project"}</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </div>

          <p className="text-[11px] text-muted-foreground flex items-center justify-center gap-1">
            <Clock className="w-3 h-3" /> Edits autosave to your workspace.
          </p>
        </aside>
      </div>
    </div>
  );
}
