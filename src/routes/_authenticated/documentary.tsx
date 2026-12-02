/**
 * Screen 06 — Documentary Studio (/documentary).
 *
 * Matches `design-references/06-Documentary-Studio/Dark.png` & `Light.png`:
 *  - Factual vs. Fictional/Mythology distinction
 *  - Research workspace with explicit provenance tags (`verified_source`,
 *    `user_provided`, `ai_suggestion`, `unverified_claim`), source URLs, dates & fact-check status
 *  - Editable storytelling sections & chapter CRUD (add/edit/duplicate/reorder/delete)
 *  - Chapter-level scene generation & selective re-render without regenerating whole film
 *  - AI reconstruction & archival media labeling + asset provenance
 *  - Repurposing workflow launcher (links built studios + marks planned targets cleanly)
 */
import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Film,
  Layers,
  Plus,
  RefreshCw,
  Save,
  Search,
  Sparkles,
  Trash2,
} from "lucide-react";
import { useAccess } from "@/lib/access";
import {
  createProjectDraft,
  listWorkspaceProjects,
} from "@/lib/project-workspace";
import {
  assertSafeExternalMediaUrl,
  calculateDocumentaryTotals,
  createInitialDocumentaryState,
  estimateProductionCost,
  routeProductionEngine,
  type DocumentaryChapter,
  type DocumentaryFormat,
  type DocumentaryProjectState,
  type ProductionMode,
  type QualityStrategy,
  type ResearchProvenance,
  type ResearchSourceItem,
} from "@/lib/production";
import {
  loadDocumentaryState,
  saveDocumentaryState,
} from "@/lib/production/studio-workspace-store";
import { MockDataBadge } from "@/components/studio/page-primitives";

export const Route = createFileRoute("/_authenticated/documentary")({
  validateSearch: (s: Record<string, unknown>): { projectId?: string } => ({
    ...(typeof s.projectId === "string" && s.projectId.trim() ? { projectId: s.projectId } : {}),
  }),
  component: DocumentaryStudioPage,
});

const DOC_FORMATS: Array<{ id: DocumentaryFormat; label: string; factual: boolean }> = [
  { id: "nature", label: "Nature & Ecology", factual: true },
  { id: "historical", label: "Historical Documentary", factual: true },
  { id: "scientific", label: "Scientific Explainer", factual: true },
  { id: "technology", label: "Technology Deep Dive", factual: true },
  { id: "cultural", label: "Cultural & Heritage", factual: true },
  { id: "biographical", label: "Biographical Study", factual: true },
  { id: "educational", label: "Educational Essay", factual: true },
  { id: "mythology", label: "Mythology / Folklore", factual: false },
];

const PROVENANCE_BADGES: Record<ResearchProvenance, { label: string; cls: string }> = {
  verified_source: { label: "Verified Source", cls: "bg-teal-500/15 text-teal-600 dark:text-teal-300 border-teal-500/30" },
  user_provided: { label: "User-Provided", cls: "bg-blue-500/15 text-blue-600 dark:text-blue-300 border-blue-500/30" },
  ai_suggestion: { label: "AI Suggestion", cls: "bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-500/30" },
  unverified_claim: { label: "Unverified Claim", cls: "bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/30" },
};

type DocTab = "overview" | "research" | "chapters" | "scenes" | "repurpose";

function DocumentaryStudioPage() {
  const qc = useQueryClient();
  const { projectId: queryProjectId } = Route.useSearch();
  const { data: access } = useAccess();

  const [tab, setTab] = useState<DocTab>("overview");
  const [projectId, setProjectId] = useState<string>(queryProjectId || "doc-demo-local");
  const [doc, setDoc] = useState<DocumentaryProjectState>(() =>
    createInitialDocumentaryState({ projectId: queryProjectId || "doc-demo-local" }),
  );
  const [selectedChapterId, setSelectedChapterId] = useState<string>(() => doc.chapters[0]?.id ?? "");
  const [saving, setSaving] = useState(false);

  // Add source form
  const [srcTitle, setSrcTitle] = useState("");
  const [srcUrl, setSrcUrl] = useState("");
  const [srcNotes, setSrcNotes] = useState("");
  const [srcProvenance, setSrcProvenance] = useState<ResearchProvenance>("user_provided");

  const projectsQ = useQuery({
    queryKey: ["workspace-projects", access?.userId],
    enabled: !!access?.userId,
    queryFn: () => listWorkspaceProjects(access!.userId),
  });

  useEffect(() => {
    let active = true;
    void loadDocumentaryState(projectId, access?.userId).then(({ docState }) => {
      if (!active) return;
      setDoc(docState);
      setSelectedChapterId(docState.chapters[0]?.id ?? "");
    });
    return () => {
      active = false;
    };
  }, [projectId, access?.userId]);

  const totals = useMemo(() => calculateDocumentaryTotals(doc), [doc]);
  const selectedChapter = useMemo(
    () => doc.chapters.find((c) => c.id === selectedChapterId) ?? doc.chapters[0] ?? null,
    [doc.chapters, selectedChapterId],
  );

  const routerCheck = useMemo(
    () =>
      routeProductionEngine(
        {
          capability: "research",
          productionMode: doc.productionMode,
          qualityStrategy: doc.qualityStrategy,
          language: doc.language,
          userTier: (access?.plan?.toLowerCase() as "free" | "starter" | "creator" | "pro") || "free",
          allowPaidFallback: doc.productionMode !== "native",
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
    [doc.productionMode, doc.qualityStrategy, doc.language, access?.plan],
  );

  const est = useMemo(
    () =>
      estimateProductionCost({
        modelId: "flowwriter-mock",
        productionMode: doc.productionMode,
        qualityStrategy: doc.qualityStrategy,
        contentType: "documentary",
        durationSec: totals.totalDurationSec || doc.targetDurationMin * 60,
        language: doc.language,
      }),
    [doc.productionMode, doc.qualityStrategy, doc.targetDurationMin, doc.language, totals.totalDurationSec],
  );

  async function handleSaveDocumentary() {
    setSaving(true);
    try {
      let targetPid = projectId;
      let existing = (projectsQ.data ?? []).find((p) => p.id === projectId) ?? null;

      if (!existing && access?.userId) {
        existing = await createProjectDraft({
          userId: access.userId,
          title: doc.title,
          topic: doc.topic,
          contentType: "documentary",
          audience: doc.audience,
          platform: doc.platform,
          language: doc.language === "te" ? "Telugu" : doc.language === "hi" ? "Hindi" : "English",
          durationSec: totals.totalDurationSec || doc.targetDurationMin * 60,
          aspectRatio: "16:9",
          style: doc.visualStyle,
          folder: "Documentaries",
          status: "draft",
          metadata: {
            created_via: "screen02",
            quality_strategy: doc.qualityStrategy,
            documentary_state: doc as unknown as Record<string, unknown>,
          },
        });
        targetPid = existing.id;
        setProjectId(existing.id);
      }

      const updated: DocumentaryProjectState = {
        ...doc,
        projectId: targetPid,
        updatedAt: new Date().toISOString(),
      };
      setDoc(updated);
      await saveDocumentaryState(updated, existing);
      await qc.invalidateQueries({ queryKey: ["workspace-projects"] });
      toast.success("Documentary saved to workspace (0 credits deducted).");
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Could not save documentary");
    } finally {
      setSaving(false);
    }
  }

  function handleAddSource(e: React.FormEvent) {
    e.preventDefault();
    if (!srcTitle.trim()) return;
    const cleanedUrl = srcUrl.trim();
    if (cleanedUrl) {
      try {
        assertSafeExternalMediaUrl(cleanedUrl);
      } catch (err) {
        toast.error(err instanceof Error ? err.message : "Source URL must use public https://");
        return;
      }
    }
    const item: ResearchSourceItem = {
      id: `src_${crypto.randomUUID().slice(0, 8)}`,
      title: srcTitle.trim(),
      url: cleanedUrl || "https://example.org/local-reference",
      retrievedAt: new Date().toISOString().slice(0, 10),
      notes: srcNotes.trim() || "Added during research planning.",
      provenance: srcProvenance,
      factCheckStatus: srcProvenance === "verified_source" ? "verified" : "pending_check",
    };
    setDoc((prev) => ({ ...prev, sources: [item, ...prev.sources] }));
    setSrcTitle("");
    setSrcUrl("");
    setSrcNotes("");
    toast.success("Research source added with provenance tag.");
  }

  function addChapter() {
    const num = doc.chapters.length + 1;
    const ch: DocumentaryChapter = {
      id: `dch_${crypto.randomUUID().slice(0, 8)}`,
      order: num,
      title: `Chapter ${num}: Key Developments`,
      sectionRole: "key_developments",
      summary: "Describe primary narrative and supporting evidence.",
      narrationDraft: "Editable chapter narration segment...",
      estimatedDurationSec: 180,
      isAiReconstruction: false,
      archivalNotes: "Specify archival reference or visual recreation notice.",
      musicMood: "Ambient Documentary",
      ambientSound: "Natural Room / Field Bed",
      approved: false,
      scenes: [],
    };
    setDoc((prev) => ({ ...prev, chapters: [...prev.chapters, ch] }));
    setSelectedChapterId(ch.id);
  }

  function duplicateChapter(ch: DocumentaryChapter) {
    const copy: DocumentaryChapter = {
      ...structuredClone(ch),
      id: `dch_${crypto.randomUUID().slice(0, 8)}`,
      order: doc.chapters.length + 1,
      title: `${ch.title} (Copy)`,
      approved: false,
    };
    setDoc((prev) => ({ ...prev, chapters: [...prev.chapters, copy] }));
    setSelectedChapterId(copy.id);
  }

  function moveChapter(idx: number, dir: -1 | 1) {
    const target = idx + dir;
    if (target < 0 || target >= doc.chapters.length) return;
    const arr = [...doc.chapters];
    const [moved] = arr.splice(idx, 1);
    arr.splice(target, 0, moved);
    setDoc((prev) => ({
      ...prev,
      chapters: arr.map((c, i) => ({ ...c, order: i + 1 })),
    }));
  }

  function removeChapter(id: string) {
    if (doc.chapters.length <= 1) {
      toast.error("Keep at least one documentary chapter.");
      return;
    }
    const next = doc.chapters.filter((c) => c.id !== id).map((c, i) => ({ ...c, order: i + 1 }));
    setDoc((prev) => ({ ...prev, chapters: next }));
    if (selectedChapterId === id) setSelectedChapterId(next[0]?.id ?? "");
  }

  function generateMockChapterScenes(chapter: DocumentaryChapter) {
    const newScene = {
      id: `dsc_${crypto.randomUUID().slice(0, 8)}`,
      chapterId: chapter.id,
      sceneNumber: chapter.scenes.length + 1,
      title: `${chapter.title.slice(0, 28)} · Scene ${chapter.scenes.length + 1}`,
      description: chapter.summary,
      narration: chapter.narrationDraft.slice(0, 140),
      dialogue: "",
      imagePrompt: `${doc.visualStyle} documentary scene: ${chapter.summary}`,
      videoPrompt: "Slow observational pan",
      negativePrompt: "watermark, cartoon",
      characterIds: [],
      referenceAssetUrls: [],
      cameraAngle: "Eye Level",
      cameraMovement: "Slow Push In",
      shotType: "Establishing Wide",
      lighting: "Authentic Natural",
      motionIntensity: "subtle" as const,
      durationSec: 15,
      visualStyle: doc.visualStyle,
      providerId: "flow-image",
      modelId: "flowwriter-mock",
      resolution: "1920x1080",
      aspectRatio: "16:9" as const,
      status: "image_ready" as const,
      variations: [
        {
          id: `var_${Date.now()}`,
          kind: "image" as const,
          url: "/brand/logo-fallback.svg",
          prompt: chapter.summary,
          modelId: "flowwriter-mock",
          createdAt: new Date().toISOString(),
          isMock: true,
        },
      ],
      selectedVariationId: null,
      outdatedAssets: false,
      approvedAssetVersion: null,
      snapshotHash: `ch_${chapter.id}_${chapter.scenes.length + 1}`,
    };
    setDoc((prev) => ({
      ...prev,
      chapters: prev.chapters.map((c) =>
        c.id === chapter.id ? { ...c, scenes: [...c.scenes, newScene] } : c,
      ),
    }));
    toast.success(`Added mock scene to ${chapter.title} without touching other chapters (0 credits).`);
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl gradient-primary text-white shadow-[var(--shadow-glow)]">
            <Film className="w-5 h-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                Documentary Studio
              </h1>
              <span
                className={`rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  doc.isFactual
                    ? "border-teal-500/30 bg-teal-500/15 text-teal-600 dark:text-teal-300"
                    : "border-amber-500/30 bg-amber-500/15 text-amber-600 dark:text-amber-300"
                }`}
              >
                {doc.isFactual ? "Factual Documentary (Citation-Tracked)" : "Mythology / Fictional Storytelling"}
              </span>
              <MockDataBadge label="Research & Mock Chapter Planner" />
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              Plan researched, chaptered long-form documentaries with explicit source provenance and selective scene updates.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={saving}
            onClick={() => void handleSaveDocumentary()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card hover:bg-accent px-3.5 py-2 text-xs font-semibold text-foreground transition"
          >
            <Save className="w-3.5 h-3.5" /> Save Draft (0 Credits)
          </button>
          <Link
            to="/storyboard"
            search={{ projectId: doc.projectId }}
            className="inline-flex items-center gap-1.5 rounded-xl gradient-primary px-4 py-2 text-xs font-semibold text-white shadow-[var(--shadow-glow)] hover:brightness-110 transition"
          >
            Open Storyboard & Blueprint →
          </Link>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1.5 border-b border-border pb-2.5">
        {(
          [
            { id: "overview", label: "Overview & Config" },
            { id: "research", label: `Research & Citations (${doc.sources.length})` },
            { id: "chapters", label: `Chapters & Narrative (${doc.chapters.length})` },
            { id: "scenes", label: `Chapter Scenes (${totals.totalScenes})` },
            { id: "repurpose", label: "Repurposing Plan" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-semibold transition ${
              tab === t.id ? "gradient-primary text-white" : "text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}

        <div className="ml-auto flex items-center gap-4 text-xs text-muted-foreground">
          <span>
            <Clock className="w-3.5 h-3.5 inline mr-1" />
            ~{Math.round(totals.totalDurationSec / 60)} min calculated
          </span>
          <span>
            <FileText className="w-3.5 h-3.5 inline mr-1" />
            {totals.totalWordsEstimate} words
          </span>
          <span className="font-semibold text-foreground">
            {est.pricingStatus === "known" ? `≈ ${est.userCreditCost} credits est.` : "Pricing unavailable"}
          </span>
        </div>
      </div>

      {tab === "overview" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <div className="lg:col-span-7 glass rounded-2xl p-4 sm:p-5 space-y-3.5">
            <h2 className="text-sm font-semibold text-foreground">Documentary Configuration</h2>
            <div className="space-y-1">
              <label htmlFor="doc-title" className="text-xs font-medium text-foreground">Documentary Title</label>
              <input
                id="doc-title"
                value={doc.title}
                onChange={(e) => setDoc({ ...doc, title: e.target.value })}
                className="input-base"
              />
            </div>
            <div className="space-y-1">
              <label htmlFor="doc-topic" className="text-xs font-medium text-foreground">Topic & Research Objective</label>
              <textarea
                id="doc-topic"
                rows={2}
                value={doc.topic}
                onChange={(e) => setDoc({ ...doc, topic: e.target.value })}
                className="input-base"
              />
              <textarea
                rows={2}
                value={doc.researchObjective}
                onChange={(e) => setDoc({ ...doc, researchObjective: e.target.value })}
                aria-label="Research objective"
                className="input-base text-xs"
              />
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              <div className="space-y-1">
                <label htmlFor="doc-fmt" className="text-xs font-medium text-foreground">Category</label>
                <select
                  id="doc-fmt"
                  value={doc.format}
                  onChange={(e) => {
                    const fmt = e.target.value as DocumentaryFormat;
                    const meta = DOC_FORMATS.find((f) => f.id === fmt);
                    setDoc({ ...doc, format: fmt, isFactual: meta?.factual ?? true });
                  }}
                  className="input-base text-xs"
                >
                  {DOC_FORMATS.map((f) => (
                    <option key={f.id} value={f.id}>{f.label}</option>
                  ))}
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="doc-lang" className="text-xs font-medium text-foreground">Language</label>
                <select
                  id="doc-lang"
                  value={doc.language}
                  onChange={(e) => setDoc({ ...doc, language: e.target.value as "en" | "te" | "hi" })}
                  className="input-base text-xs"
                >
                  <option value="en">English</option>
                  <option value="te">Telugu (తెలుగు)</option>
                  <option value="hi">Hindi (हिन्दी)</option>
                </select>
              </div>
              <div className="space-y-1">
                <label htmlFor="doc-dur" className="text-xs font-medium text-foreground">Target Minutes</label>
                <input
                  id="doc-dur"
                  type="number"
                  min={3}
                  max={60}
                  value={doc.targetDurationMin}
                  onChange={(e) => setDoc({ ...doc, targetDurationMin: Number(e.target.value) || 10 })}
                  className="input-base text-xs"
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2.5">
              <select
                value={doc.productionMode}
                onChange={(e) => setDoc({ ...doc, productionMode: e.target.value as ProductionMode })}
                aria-label="Production mode"
                className="input-base text-xs"
              >
                <option value="native">Mode: Native (No paid fallback)</option>
                <option value="smart_hybrid">Mode: Smart Hybrid</option>
                <option value="premium_api">Mode: Premium API</option>
              </select>
              <select
                value={doc.qualityStrategy}
                onChange={(e) => setDoc({ ...doc, qualityStrategy: e.target.value as QualityStrategy })}
                aria-label="Quality strategy"
                className="input-base text-xs"
              >
                <option value="economy">Strategy: Economy (Images + FFmpeg)</option>
                <option value="hybrid_pro">Strategy: Hybrid Pro</option>
                <option value="full_cinematic">Strategy: Full Cinematic</option>
              </select>
            </div>
            <div className="rounded-xl border border-border bg-secondary/40 p-3 text-xs text-muted-foreground">
              <strong className="text-foreground">Engine Router Status:</strong>{" "}
              {routerCheck.ok ? `${routerCheck.selectedEngine.name} (${routerCheck.reason})` : routerCheck.error.message}
            </div>
          </div>

          <div className="lg:col-span-5 glass rounded-2xl p-4 sm:p-5 space-y-3">
            <h2 className="text-sm font-semibold text-foreground">Chapter Summary & Production Package</h2>
            <div className="space-y-2">
              {doc.chapters.map((ch) => (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => {
                    setSelectedChapterId(ch.id);
                    setTab("chapters");
                  }}
                  className="w-full rounded-xl border border-border bg-secondary/40 hover:border-primary/50 p-3 text-left transition"
                >
                  <div className="flex items-center justify-between gap-2 text-xs font-semibold text-foreground">
                    <span>{ch.title}</span>
                    <span>{Math.round(ch.estimatedDurationSec / 60)} min</span>
                  </div>
                  <p className="text-[11px] text-muted-foreground mt-1 line-clamp-2">{ch.summary}</p>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "research" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <form onSubmit={handleAddSource} className="lg:col-span-5 glass rounded-2xl p-4 space-y-3">
            <h2 className="text-sm font-semibold text-foreground">Add Research Source & Provenance</h2>
            <p className="text-[11px] text-muted-foreground">
              Citations distinguish verified sources from user-provided notes or AI suggestions. Never fabricate citations.
            </p>
            <input
              value={srcTitle}
              onChange={(e) => setSrcTitle(e.target.value)}
              placeholder="Source title / publication *"
              className="input-base text-xs"
            />
            <input
              value={srcUrl}
              onChange={(e) => setSrcUrl(e.target.value)}
              placeholder="https://... (optional verified reference URL)"
              className="input-base text-xs"
            />
            <select
              value={srcProvenance}
              onChange={(e) => setSrcProvenance(e.target.value as ResearchProvenance)}
              aria-label="Source provenance"
              className="input-base text-xs"
            >
              <option value="verified_source">Verified Source</option>
              <option value="user_provided">User-Provided Note/Document</option>
              <option value="ai_suggestion">AI-Generated Suggestion</option>
              <option value="unverified_claim">Unverified Claim</option>
            </select>
            <textarea
              rows={2}
              value={srcNotes}
              onChange={(e) => setSrcNotes(e.target.value)}
              placeholder="Key findings, quote, or fact-checking note..."
              className="input-base text-xs"
            />
            <button type="submit" className="w-full rounded-xl gradient-primary py-2 text-xs font-semibold text-white">
              Add Citation Source
            </button>
          </form>

          <div className="lg:col-span-7 glass rounded-2xl p-4 space-y-3">
            <h2 className="text-sm font-semibold text-foreground">Citations & Fact-Checking Ledger</h2>
            <div className="space-y-2.5">
              {doc.sources.map((src) => {
                const badge = PROVENANCE_BADGES[src.provenance];
                return (
                  <div key={src.id} className="rounded-xl border border-border bg-secondary/40 p-3 space-y-1.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-foreground">{src.title}</span>
                      <span className={`rounded-full border px-2 py-0.5 text-[10px] font-semibold ${badge.cls}`}>
                        {badge.label}
                      </span>
                    </div>
                    <p className="text-[11px] text-muted-foreground">{src.notes}</p>
                    <div className="flex flex-wrap items-center justify-between text-[10px] text-muted-foreground">
                      <span>Retrieved: {src.retrievedAt}</span>
                      <span>Status: {src.factCheckStatus.replace("_", " ")}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === "chapters" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          <section className="lg:col-span-5 glass rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground">Storytelling Chapters</h2>
              <button
                type="button"
                onClick={addChapter}
                className="inline-flex items-center gap-1 rounded-lg gradient-primary px-2.5 py-1 text-xs font-semibold text-white"
              >
                <Plus className="w-3.5 h-3.5" /> Add Chapter
              </button>
            </div>
            <div className="space-y-2">
              {doc.chapters.map((ch, idx) => (
                <div
                  key={ch.id}
                  className={`rounded-xl border p-3 transition ${
                    ch.id === selectedChapter?.id ? "border-primary bg-primary/12" : "border-border bg-secondary/40"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => setSelectedChapterId(ch.id)}
                      className="text-left text-xs font-semibold text-foreground flex-1 truncate"
                    >
                      {ch.title}
                    </button>
                    <div className="flex items-center gap-1">
                      <button type="button" onClick={() => moveChapter(idx, -1)} aria-label="Move chapter up" className="p-1 text-muted-foreground hover:text-foreground">
                        <ArrowUp className="w-3 h-3" />
                      </button>
                      <button type="button" onClick={() => moveChapter(idx, 1)} aria-label="Move chapter down" className="p-1 text-muted-foreground hover:text-foreground">
                        <ArrowDown className="w-3 h-3" />
                      </button>
                      <button type="button" onClick={() => duplicateChapter(ch)} aria-label="Duplicate chapter" className="p-1 text-muted-foreground hover:text-foreground">
                        <Copy className="w-3 h-3" />
                      </button>
                      <button type="button" onClick={() => removeChapter(ch.id)} aria-label="Delete chapter" className="p-1 text-red-500">
                        <Trash2 className="w-3 h-3" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-1 text-[10px] text-muted-foreground flex items-center gap-3">
                    <span>Role: {ch.sectionRole}</span>
                    <span>{ch.estimatedDurationSec}s</span>
                    <span>{ch.scenes.length} scene(s)</span>
                  </div>
                </div>
              ))}
            </div>
          </section>

          {selectedChapter && (
            <section className="lg:col-span-7 glass rounded-2xl p-4 sm:p-5 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-sm font-semibold text-foreground">Edit {selectedChapter.title}</h2>
                <label className="flex items-center gap-1.5 text-xs font-medium text-foreground">
                  <input
                    type="checkbox"
                    checked={selectedChapter.isAiReconstruction}
                    onChange={(e) =>
                      setDoc((prev) => ({
                        ...prev,
                        chapters: prev.chapters.map((c) =>
                          c.id === selectedChapter.id ? { ...c, isAiReconstruction: e.target.checked } : c,
                        ),
                      }))
                    }
                  />
                  Mark visuals as AI Reconstruction (never archival)
                </label>
              </div>
              <input
                value={selectedChapter.title}
                onChange={(e) =>
                  setDoc((prev) => ({
                    ...prev,
                    chapters: prev.chapters.map((c) =>
                      c.id === selectedChapter.id ? { ...c, title: e.target.value } : c,
                    ),
                  }))
                }
                aria-label="Chapter title"
                className="input-base text-xs"
              />
              <textarea
                rows={4}
                value={selectedChapter.narrationDraft}
                onChange={(e) =>
                  setDoc((prev) => ({
                    ...prev,
                    chapters: prev.chapters.map((c) =>
                      c.id === selectedChapter.id ? { ...c, narrationDraft: e.target.value } : c,
                    ),
                  }))
                }
                aria-label="Chapter narration"
                className="input-base text-xs"
              />
              <div className="grid grid-cols-2 gap-2.5">
                <input
                  value={selectedChapter.musicMood}
                  onChange={(e) =>
                    setDoc((prev) => ({
                      ...prev,
                      chapters: prev.chapters.map((c) =>
                        c.id === selectedChapter.id ? { ...c, musicMood: e.target.value } : c,
                      ),
                    }))
                  }
                  placeholder="Background music plan"
                  className="input-base text-xs"
                />
                <input
                  type="number"
                  min={15}
                  max={900}
                  value={selectedChapter.estimatedDurationSec}
                  onChange={(e) =>
                    setDoc((prev) => ({
                      ...prev,
                      chapters: prev.chapters.map((c) =>
                        c.id === selectedChapter.id ? { ...c, estimatedDurationSec: Number(e.target.value) || 60 } : c,
                      ),
                    }))
                  }
                  aria-label="Chapter duration in seconds"
                  className="input-base text-xs"
                />
              </div>
            </section>
          )}
        </div>
      )}

      {tab === "scenes" && (
        <div className="space-y-4">
          {doc.chapters.map((ch) => (
            <section key={ch.id} className="glass rounded-2xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-semibold text-foreground">{ch.title}</h3>
                  <p className="text-[11px] text-muted-foreground">
                    {ch.isAiReconstruction ? "Labeled as AI Visualization / Reconstruction · " : "Field / Reference Framing · "}
                    Selective generation affects only this chapter.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => generateMockChapterScenes(ch)}
                  className="inline-flex items-center gap-1.5 rounded-xl gradient-primary px-3 py-1.5 text-xs font-semibold text-white"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Generate Chapter Scene (Mock · 0 Cr)
                </button>
              </div>
              {ch.scenes.length === 0 ? (
                <div className="text-xs text-muted-foreground rounded-xl border border-dashed border-border p-4 text-center">
                  No scenes in this chapter yet.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5">
                  {ch.scenes.map((sc) => (
                    <div key={sc.id} className="rounded-xl border border-border bg-secondary/40 p-3 space-y-1">
                      <div className="text-xs font-semibold text-foreground">{sc.title}</div>
                      <div className="text-[11px] text-muted-foreground line-clamp-2">{sc.imagePrompt}</div>
                      <div className="text-[10px] text-primary font-semibold">
                        {sc.durationSec}s · {sc.variations.length} output variation(s)
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </section>
          ))}
        </div>
      )}

      {tab === "repurpose" && (
        <div className="glass rounded-2xl p-4 sm:p-5 space-y-3">
          <h2 className="text-sm font-semibold text-foreground">Documentary Repurposing Destinations</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {[
              { label: "Short Clips / Reels", to: "/repurpose", status: "Available", desc: "Split key documentary chapters into vertical Shorts." },
              { label: "Educational Carousel", to: "/carousels", status: "Available", desc: "Convert chapter takeaways into multi-slide carousels." },
              { label: "Thumbnail Variations", to: "/thumbnails", status: "Available", desc: "Test documentary titles & cover concepts." },
              { label: "YouTube SEO Package", to: "/seo", status: "Available", desc: "Generate descriptions, timestamps, and keywords." },
              { label: "Multilingual Audio Branches", to: "/script-editor", status: "Phase 05 Render Planned", desc: "Create Telugu, Hindi & English script tracks cleanly." },
              { label: "Full Multi-Track Timeline", to: null, status: "Planned (Phase 05)", desc: "Non-destructive chapter assembly in Phase 05 Timeline Editor." },
            ].map((dest) => (
              <div key={dest.label} className="rounded-xl border border-border bg-secondary/40 p-3.5 space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-foreground">{dest.label}</span>
                  <span className="rounded-full bg-primary/15 px-2 py-0.5 text-[10px] font-semibold text-primary">
                    {dest.status}
                  </span>
                </div>
                <p className="text-[11px] text-muted-foreground">{dest.desc}</p>
                {dest.to ? (
                  <Link to={dest.to} className="inline-flex text-xs font-semibold text-primary hover:underline">
                    Open Workspace →
                  </Link>
                ) : (
                  <span className="inline-flex text-[11px] text-muted-foreground">Planned in next phase</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
