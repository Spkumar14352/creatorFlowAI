/**
 * Screen 10 — Image Studio V2 Panel Component.
 *
 * Matches `design-references/10-Image-Studio/Dark.png` + `Image-Editor-Dark.png`
 * and token-derived Light/Mobile themes:
 *  - Separates deterministic 0-credit local edits (`runLocalDeterministicImageEdit`)
 *    from AI generation / AI edits (`editExisting`, `onLiveGenerate`).
 *  - Integrates Phase 03 Engine Router & Model Catalog (`UNIFIED_MODEL_CATALOG`).
 *  - Integrates Character Studio (`listStudioCharacters`) & Storyboard / Project saving.
 *  - Preserves original image assets & stores derived lineage (`parentId`).
 */
import { useMemo, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertTriangle,
  Crop,
  Download,
  Eraser,
  Expand,
  FlipHorizontal,
  FlipVertical,
  Heart,
  Image as ImageIcon,
  Layers,
  Loader2,
  PaintBucket,
  RotateCw,
  Scissors,
  Sparkles,
  Sun,
  Trash2,
  Upload,
  Users,
  Wand2,
} from "lucide-react";
import { useAccess } from "@/lib/access";
import { STYLES } from "@/lib/constants";
import {
  UNIFIED_MODEL_CATALOG,
  createDerivedImageRecord,
  estimateProductionCost,
  routeProductionEngine,
  type LocalDeterministicImageOp,
  type ProductionMode,
  type QualityStrategy,
  type StudioCharacter,
  type StudioImageVersion,
} from "@/lib/production";
import {
  deleteStudioImageVersion,
  listStudioCharacters,
  listStudioImageHistory,
  loadProjectStoryboard,
  saveProjectStoryboard,
  saveStudioCharacter,
  saveStudioImageVersion,
} from "@/lib/production/studio-workspace-store";
import { runLocalDeterministicImageEdit } from "@/lib/production/local-image-ops";
import { listWorkspaceProjects } from "@/lib/project-workspace";
import { MockDataBadge } from "@/components/studio/page-primitives";

export type ImageStudioV2Props = {
  prompt: string;
  setPrompt: (v: string) => void;
  negativePrompt: string;
  setNegativePrompt: (v: string) => void;
  style: string;
  setStyle: (v: string) => void;
  ratio: string;
  setRatio: (v: string) => void;
  quality: "standard" | "hd";
  setQuality: (v: "standard" | "hd") => void;
  batch: number;
  setBatch: (v: number) => void;
  seed: number | "";
  setSeed: (v: number | "") => void;
  cfg: number;
  setCfg: (v: number) => void;
  loading: boolean;
  onLiveGenerate: () => Promise<unknown>;
  onOpenStockPicker: () => void;
  existingResults: Array<{ id: string; prompt: string; style: string; ratio: string; image: string }>;
  onLiveAiEdit: (
    item: { id: string; prompt: string; style: string; ratio: string; image: string },
    op: "removeBg" | "inpaint" | "outpaint" | "upscale",
  ) => Promise<unknown>;
  onOpenClassicView: () => void;
};

const RATIOS = ["16:9", "9:16", "1:1", "4:5", "3:2", "2:3"] as const;

function createMockSvgDataUrl(label: string, ratio: string): string {
  const [rw, rh] = ratio === "9:16" ? [540, 960] : ratio === "1:1" ? [640, 640] : [800, 450];
  const safeLabel = label.replace(/[<>&"]/g, "").slice(0, 46) || "CreatorFlowAI Sample";
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${rw}" height="${rh}" viewBox="0 0 ${rw} ${rh}">
    <defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#4C1D95"/><stop offset="50%" stop-color="#7C3AED"/><stop offset="100%" stop-color="#0D9488"/></linearGradient></defs>
    <rect width="100%" height="100%" fill="url(#g)"/>
    <circle cx="${Math.round(rw * 0.72)}" cy="${Math.round(rh * 0.32)}" r="${Math.round(Math.min(rw, rh) * 0.16)}" fill="rgba(255,255,255,0.16)"/>
    <text x="36" y="${Math.round(rh * 0.56)}" fill="#ffffff" font-family="sans-serif" font-size="28" font-weight="700">${safeLabel}</text>
    <text x="36" y="${Math.round(rh * 0.64)}" fill="rgba(255,255,255,0.85)" font-family="sans-serif" font-size="18">Mock Sample Visual (${ratio}) · ₹0 Spend</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

export function ImageStudioV2({
  prompt,
  setPrompt,
  negativePrompt,
  setNegativePrompt,
  style,
  setStyle,
  ratio,
  setRatio,
  quality,
  setQuality,
  batch,
  setBatch,
  seed,
  setSeed,
  cfg,
  setCfg,
  loading,
  onLiveGenerate,
  onOpenStockPicker,
  existingResults,
  onLiveAiEdit,
  onOpenClassicView,
}: ImageStudioV2Props) {
  const { data: access } = useAccess();
  const userId = access?.userId ?? "local";

  const [sourceMode, setSourceMode] = useState<"t2i" | "i2i" | "ref" | "char">("t2i");
  const [productionMode, setProductionMode] = useState<ProductionMode>("native");
  const [qualityStrategy, setQualityStrategy] = useState<QualityStrategy>("economy");
  const [modelId, setModelId] = useState("flux-schnell");
  const [selectedCharId, setSelectedCharId] = useState("");
  const [targetProjectId, setTargetProjectId] = useState("");

  const [localVersions, setLocalVersions] = useState<StudioImageVersion[]>(() =>
    listStudioImageHistory(userId),
  );
  const [selectedImageId, setSelectedImageId] = useState<string>("");
  const [editingBusy, setEditingBusy] = useState(false);

  const charsQ = useQuery<StudioCharacter[]>({
    queryKey: ["studio-characters", userId],
    queryFn: () => listStudioCharacters(userId),
  });

  const projectsQ = useQuery({
    queryKey: ["workspace-projects", userId],
    enabled: !!access?.userId,
    queryFn: () => listWorkspaceProjects(access!.userId),
  });

  const imageModels = useMemo(
    () =>
      UNIFIED_MODEL_CATALOG.filter(
        (m) => m.category === "image_generation" || m.category === "image_editing",
      ),
    [],
  );

  const routerDecision = useMemo(
    () =>
      routeProductionEngine(
        {
          capability: "image_generation",
          productionMode,
          qualityStrategy,
          language: "en",
          preferredModelId: modelId,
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
    [productionMode, qualityStrategy, modelId, access?.plan],
  );

  const costQuote = useMemo(
    () =>
      estimateProductionCost({
        modelId,
        productionMode,
        qualityStrategy,
        imageCount: batch,
      }),
    [modelId, productionMode, qualityStrategy, batch],
  );

  const combinedGallery: StudioImageVersion[] = useMemo(() => {
    const dbMapped: StudioImageVersion[] = existingResults.map((r) => ({
      id: r.id,
      parentId: null,
      url: r.image,
      prompt: r.prompt,
      operation: "ai_generate",
      isAiOperation: true,
      creditsUsed: quality === "hd" ? 8 : 1,
      width: 1024,
      height: 1024,
      modelId,
      licenseInfo: "Account generated/stock image",
      createdAt: new Date().toISOString(),
    }));
    const seen = new Set(localVersions.map((v) => v.id));
    return [...localVersions, ...dbMapped.filter((d) => !seen.has(d.id))];
  }, [localVersions, existingResults, quality, modelId]);

  const activeImage = useMemo(
    () => combinedGallery.find((i) => i.id === selectedImageId) ?? combinedGallery[0] ?? null,
    [combinedGallery, selectedImageId],
  );

  function handleMockGenerate() {
    const cleanPrompt = prompt.trim() || "CreatorFlowAI Concept Illustration";
    const [w, h] = ratio === "9:16" ? [540, 960] : ratio === "1:1" ? [640, 640] : [800, 450];
    const url = createMockSvgDataUrl(cleanPrompt, ratio);
    const created: StudioImageVersion = {
      id: `mockimg_${Date.now()}`,
      parentId: null,
      url,
      prompt: cleanPrompt,
      operation: "mock_generate",
      isAiOperation: false,
      creditsUsed: 0,
      width: w,
      height: h,
      modelId: "flowimage-mock-svg",
      licenseInfo: "Local mock sample fixture (₹0)",
      projectId: targetProjectId || null,
      favorite: false,
      createdAt: new Date().toISOString(),
    };
    const next = saveStudioImageVersion(userId, created);
    setLocalVersions(next);
    setSelectedImageId(created.id);
    toast.success("Mock preview image generated & added to lineage (0 credits).");
  }

  async function handleLocalUpload(files: FileList | null) {
    if (!files?.length) return;
    const file = files[0];
    if (!file.type.startsWith("image/") || file.size > 5 * 1024 * 1024) {
      toast.error("Please upload PNG/JPG/WebP under 5 MB.");
      return;
    }
    const dataUrl = await new Promise<string>((resolve) => {
      const r = new FileReader();
      r.onload = () => resolve(String(r.result));
      r.readAsDataURL(file);
    });
    const rec: StudioImageVersion = {
      id: `up_${Date.now()}`,
      parentId: null,
      url: dataUrl,
      prompt: file.name,
      operation: "mock_generate",
      isAiOperation: false,
      creditsUsed: 0,
      width: 1024,
      height: 1024,
      modelId: "user-upload",
      licenseInfo: "User uploaded local source asset",
      projectId: targetProjectId || null,
      createdAt: new Date().toISOString(),
    };
    setLocalVersions(saveStudioImageVersion(userId, rec));
    setSelectedImageId(rec.id);
    toast.success(`Loaded "${file.name}" for non-destructive local editing.`);
  }

  async function applyDeterministicEdit(op: LocalDeterministicImageOp) {
    if (!activeImage) {
      toast.error("Select or generate an image first.");
      return;
    }
    setEditingBusy(true);
    try {
      const edited = await runLocalDeterministicImageEdit(activeImage.url, op);
      const derived = createDerivedImageRecord({
        source: activeImage,
        derivedUrl: edited.dataUrl,
        operation: op,
        width: edited.width,
        height: edited.height,
        isAiOperation: false,
        creditsUsed: 0,
      });
      setLocalVersions(saveStudioImageVersion(userId, derived));
      setSelectedImageId(derived.id);
      toast.success(`Applied ${op.replace("_", " ")} (0 credits · original preserved).`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Local image edit failed");
    } finally {
      setEditingBusy(false);
    }
  }

  async function sendToStoryboard() {
    if (!activeImage || !targetProjectId) {
      toast.error("Select both an image and a target project first.");
      return;
    }
    const { scenes, project } = await loadProjectStoryboard(targetProjectId, access?.userId);
    if (scenes.length === 0) {
      toast.error("Project has no storyboard scenes yet.");
      return;
    }
    const updated = scenes.map((sc, idx) =>
      idx === 0
        ? {
            ...sc,
            variations: [
              {
                id: `imgstudio_${Date.now()}`,
                kind: "image" as const,
                url: activeImage.url,
                prompt: activeImage.prompt,
                modelId: activeImage.modelId,
                createdAt: new Date().toISOString(),
                isMock: !activeImage.isAiOperation,
                isLocalSample: !activeImage.isAiOperation,
              },
              ...sc.variations,
            ],
            status: "image_ready" as const,
          }
        : sc,
    );
    await saveProjectStoryboard(targetProjectId, updated, project);
    toast.success("Image attached to Shot 1 in Storyboard Editor.");
  }

  async function assignAsCharacterRef() {
    if (!activeImage || !selectedCharId) {
      toast.error("Select an image and a Character from Character Studio first.");
      return;
    }
    const char = (charsQ.data ?? []).find((c) => c.id === selectedCharId);
    if (!char) return;
    await saveStudioCharacter(userId, {
      ...char,
      referencedAssetIds: [...new Set([...char.referencedAssetIds, activeImage.id])],
      referenceSheet: {
        ...char.referenceSheet,
        front: { assetId: activeImage.id, url: activeImage.url, approved: true },
      },
    });
    toast.success(`Linked as Front Reference on character "${char.name}".`);
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl gradient-primary text-white shadow-[var(--shadow-glow)]">
            <ImageIcon className="w-5 h-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                Image Studio
              </h1>
              <MockDataBadge label="0-Credit Local Edits + FlowImage Router" />
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Non-destructive image generation, deterministic local Canvas transforms, and storyboard/character handoff.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onOpenStockPicker}
            className="rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold hover:bg-accent"
          >
            Pixabay Free Stock (0 Cr)
          </button>
          <button
            type="button"
            onClick={onOpenClassicView}
            className="rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold hover:bg-accent"
          >
            Account Library View
          </button>
        </div>
      </div>

      {/* 3-Column V2 Image Studio Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
        {/* Left: Generation Controls (4 cols) */}
        <section className="lg:col-span-4 glass rounded-2xl p-4 space-y-3">
          <div className="grid grid-cols-4 gap-1 rounded-xl border border-border bg-secondary/50 p-1 text-[11px]">
            {(
              [
                { id: "t2i", label: "Text→Img" },
                { id: "i2i", label: "Img→Img" },
                { id: "ref", label: "Reference" },
                { id: "char", label: "Character" },
              ] as const
            ).map((m) => (
              <button
                key={m.id}
                type="button"
                onClick={() => setSourceMode(m.id)}
                className={`rounded-lg py-1.5 font-semibold transition ${
                  sourceMode === m.id ? "gradient-primary text-white" : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {m.label}
              </button>
            ))}
          </div>

          <textarea
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Describe subject, framing, golden light, lens, mood..."
            aria-label="Image prompt"
            className="input-base text-xs"
          />

          <input
            value={negativePrompt}
            onChange={(e) => setNegativePrompt(e.target.value)}
            placeholder="Negative prompt (blurry, watermark, distorted...)"
            aria-label="Negative prompt"
            className="input-base text-xs"
          />

          {sourceMode === "char" && (
            <select
              value={selectedCharId}
              onChange={(e) => setSelectedCharId(e.target.value)}
              aria-label="Select character reference"
              className="input-base text-xs"
            >
              <option value="">Attach Character Reference...</option>
              {(charsQ.data ?? []).map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.category})
                </option>
              ))}
            </select>
          )}

          <div className="grid grid-cols-2 gap-2">
            <select
              value={modelId}
              onChange={(e) => setModelId(e.target.value)}
              aria-label="AI Image model"
              className="input-base text-xs"
            >
              {imageModels.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.displayName}
                </option>
              ))}
            </select>
            <select
              value={style}
              onChange={(e) => setStyle(e.target.value)}
              aria-label="Visual style"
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
            <span className="text-[11px] font-medium text-muted-foreground">Aspect Ratio</span>
            <div className="grid grid-cols-6 gap-1">
              {RATIOS.map((r) => (
                <button
                  key={r}
                  type="button"
                  onClick={() => setRatio(r)}
                  className={`rounded-lg border py-1 text-[11px] font-semibold ${
                    ratio === r ? "border-primary bg-primary/15 text-primary" : "border-border bg-secondary"
                  }`}
                >
                  {r}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2 text-xs">
            <select
              value={quality}
              onChange={(e) => setQuality(e.target.value as "standard" | "hd")}
              aria-label="Quality"
              className="input-base text-xs"
            >
              <option value="standard">Standard</option>
              <option value="hd">HD / Edit</option>
            </select>
            <select
              value={batch}
              onChange={(e) => setBatch(Number(e.target.value))}
              aria-label="Variations count"
              className="input-base text-xs"
            >
              {[1, 2, 4, 8].map((n) => (
                <option key={n} value={n}>
                  {n} var
                </option>
              ))}
            </select>
            <input
              value={seed}
              onChange={(e) => setSeed(e.target.value ? Number(e.target.value) : "")}
              placeholder="Seed"
              aria-label="Seed"
              className="input-base text-xs"
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <select
              value={productionMode}
              onChange={(e) => setProductionMode(e.target.value as ProductionMode)}
              aria-label="Engine routing mode"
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

          <div className="rounded-xl border border-border bg-secondary/40 p-2.5 text-[11px] space-y-1">
            <div>
              <strong>Router:</strong>{" "}
              {routerDecision.ok ? routerDecision.selectedEngine.name : routerDecision.error.message}
            </div>
            <div>
              <strong>Estimate:</strong>{" "}
              {costQuote.pricingStatus === "known" ? `≈ ${costQuote.userCreditCost} Credits (Live AI)` : "Pricing Unavailable"}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 pt-1">
            <button
              type="button"
              onClick={handleMockGenerate}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-primary/40 bg-primary/10 py-2 text-xs font-semibold text-primary hover:bg-primary/20"
            >
              <Sparkles className="w-3.5 h-3.5" /> Mock Preview (0 Cr)
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => void onLiveGenerate()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl gradient-primary py-2 text-xs font-semibold text-white shadow-[var(--shadow-glow)] disabled:opacity-60"
            >
              {loading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Wand2 className="w-3.5 h-3.5" />}
              Live AI Generate
            </button>
          </div>
        </section>

        {/* Center: Preview Canvas & Lineage Strip (5 cols) */}
        <section className="lg:col-span-5 glass rounded-2xl p-4 space-y-3">
          <div className="flex items-center justify-between gap-2">
            <h2 className="text-sm font-semibold text-foreground">Image Canvas & History</h2>
            <label className="inline-flex cursor-pointer items-center gap-1 rounded-lg border border-border bg-secondary px-2.5 py-1 text-xs font-semibold hover:bg-accent">
              <Upload className="w-3.5 h-3.5" /> Upload Source
              <input type="file" accept="image/*" hidden onChange={(e) => void handleLocalUpload(e.target.files)} />
            </label>
          </div>

          <div className="aspect-video w-full rounded-xl border border-border bg-secondary/50 overflow-hidden flex items-center justify-center">
            {activeImage ? (
              <img src={activeImage.url} alt={activeImage.prompt} className="max-h-full max-w-full object-contain" />
            ) : (
              <div className="text-center p-4 text-xs text-muted-foreground">
                Generate a mock sample, upload an image, or run Live AI Generate.
              </div>
            )}
          </div>

          {activeImage && (
            <div className="rounded-xl border border-border bg-secondary/40 p-2.5 text-[11px] space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-foreground">
                  {activeImage.width}×{activeImage.height} · {activeImage.operation} ·{" "}
                  {activeImage.parentId ? "Derived Version (Original Preserved)" : "Root Asset"}
                </span>
                <a
                  href={activeImage.url}
                  download={`creatorflow-${activeImage.id}.png`}
                  className="inline-flex items-center gap-1 font-semibold text-primary hover:underline"
                >
                  <Download className="w-3 h-3" /> Download
                </a>
              </div>
              <div className="flex flex-wrap items-center gap-2 pt-1">
                <select
                  value={targetProjectId}
                  onChange={(e) => setTargetProjectId(e.target.value)}
                  aria-label="Target project for handoff"
                  className="input-base h-7 w-auto text-[11px]"
                >
                  <option value="">Attach to Project…</option>
                  {(projectsQ.data ?? []).slice(0, 12).map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.title.slice(0, 24)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => void sendToStoryboard()}
                  className="rounded-lg border border-border bg-card px-2 py-1 font-semibold hover:bg-accent"
                >
                  Use in Storyboard
                </button>
                <button
                  type="button"
                  onClick={() => void assignAsCharacterRef()}
                  className="rounded-lg border border-border bg-card px-2 py-1 font-semibold hover:bg-accent"
                >
                  Use as Char Ref
                </button>
              </div>
            </div>
          )}

          {/* Variation Thumbnail Strip */}
          {combinedGallery.length > 0 && (
            <div className="grid grid-cols-4 gap-2 max-h-40 overflow-y-auto pr-1">
              {combinedGallery.slice(0, 16).map((item) => (
                <div
                  key={item.id}
                  onClick={() => setSelectedImageId(item.id)}
                  className={`group relative aspect-square cursor-pointer overflow-hidden rounded-lg border ${
                    item.id === activeImage?.id ? "border-primary ring-2 ring-primary/30" : "border-border"
                  }`}
                >
                  <img src={item.url} alt={item.prompt} className="h-full w-full object-cover" />
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setLocalVersions(deleteStudioImageVersion(userId, item.id));
                    }}
                    aria-label="Remove local image"
                    className="hidden group-hover:flex absolute top-1 right-1 h-5 w-5 items-center justify-center rounded-full bg-black/70 text-white"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Right: Deterministic Local Edits vs AI Edits (3 cols) */}
        <aside className="lg:col-span-3 glass rounded-2xl p-4 space-y-3.5">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-teal-600 dark:text-teal-300">
                Local Canvas Edits (0 Credits)
              </h2>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Deterministic client transforms run offline at zero AI cost and save new non-destructive versions.
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {(
                [
                  { op: "crop_square", label: "Crop 1:1", icon: Crop },
                  { op: "crop_16_9", label: "Crop 16:9", icon: Crop },
                  { op: "resize_half", label: "Resize 50%", icon: Layers },
                  { op: "rotate_90", label: "Rotate 90°", icon: RotateCw },
                  { op: "flip_h", label: "Flip Horiz", icon: FlipHorizontal },
                  { op: "flip_v", label: "Flip Vert", icon: FlipVertical },
                  { op: "brightness_boost", label: "Brighten +15%", icon: Sun },
                ] as const
              ).map((btn) => (
                <button
                  key={btn.op}
                  type="button"
                  disabled={editingBusy || !activeImage}
                  onClick={() => void applyDeterministicEdit(btn.op)}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-border bg-secondary/50 px-2.5 py-1.5 text-[11px] font-medium text-foreground hover:border-primary/50 disabled:opacity-50"
                >
                  <btn.icon className="w-3 h-3 text-teal-500" /> {btn.label}
                </button>
              ))}
            </div>
          </div>

          <div className="space-y-2 border-t border-border pt-3">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-primary">
              AI Image Operations (Requires Live API)
            </h2>
            <div className="space-y-1.5">
              {(
                [
                  { op: "removeBg", label: "Remove Background", icon: Scissors },
                  { op: "inpaint", label: "Inpaint Region", icon: PaintBucket },
                  { op: "outpaint", label: "Outpaint Expand", icon: Expand },
                  { op: "upscale", label: "AI Upscale (HD)", icon: Eraser },
                ] as const
              ).map((aiOp) => (
                <button
                  key={aiOp.op}
                  type="button"
                  disabled={!activeImage || !activeImage.isAiOperation}
                  onClick={() =>
                    activeImage &&
                    void onLiveAiEdit(
                      {
                        id: activeImage.id,
                        prompt: activeImage.prompt,
                        style,
                        ratio,
                        image: activeImage.url,
                      },
                      aiOp.op,
                    )
                  }
                  className="w-full inline-flex items-center justify-between rounded-lg border border-border bg-secondary/40 px-2.5 py-2 text-xs font-medium text-foreground hover:border-primary/50 disabled:opacity-50"
                >
                  <span className="inline-flex items-center gap-1.5">
                    <aiOp.icon className="w-3.5 h-3.5 text-primary" /> {aiOp.label}
                  </span>
                  <span className="text-[10px] text-muted-foreground">Live API</span>
                </button>
              ))}
            </div>
          </div>

          <div className="text-[11px] border-t border-border pt-2 flex justify-between">
            <Link to="/characters" className="text-primary font-semibold hover:underline">
              Characters →
            </Link>
            <Link to="/storyboard" className="text-primary font-semibold hover:underline">
              Storyboard →
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
