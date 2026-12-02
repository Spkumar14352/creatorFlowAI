/**
 * Screen 07 — Script & Story Editor (/script-editor).
 *
 * Matches `design-references/07-Script-and-Story-Editor/Dark.png` & `Light.png`:
 *  - Left Panel: Outline & Chapters + Script Summary (Words, Reading Time, Narration Duration)
 *  - Center Panel: Multilingual Unicode Screenplay/Narration Editor (EN, తెలుగు, हिन्दी),
 *    Separate Original Script, Translated Track, Narration Track, Subtitle Track & Pronunciation Notes
 *  - Right Panel: AI Writing Assistant with Accept / Reject diff confirmation (never silently
 *    overwrites approved content!), exact-version Approval lock, Version Comparison & Restore,
 *    and "Convert Approved Script -> Storyboard"
 */
import { useEffect, useMemo, useState } from "react";
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  FileText,
  History,
  Languages,
  Layers,
  Plus,
  RotateCcw,
  Save,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import { useAccess } from "@/lib/access";
import { listWorkspaceProjects, type WorkspaceProject } from "@/lib/project-workspace";
import {
  approveExactScriptVersion,
  buildNaturalTranslationTrack,
  computeScriptMetrics,
  convertScriptToStoryboardScenes,
  createInitialScriptDocument,
  restoreScriptVersion,
  saveScriptVersion,
  type ScriptDocument,
  type ScriptSceneBlock,
  type ScriptTemplateKind,
  type StudioCharacter,
} from "@/lib/production";
import {
  listStudioCharacters,
  loadProjectScriptDocument,
  saveProjectScriptDocument,
} from "@/lib/production/studio-workspace-store";
import { MockDataBadge } from "@/components/studio/page-primitives";

export const Route = createFileRoute("/_authenticated/script-editor")({
  validateSearch: (s: Record<string, unknown>): { projectId?: string } => ({
    ...(typeof s.projectId === "string" && s.projectId.trim() ? { projectId: s.projectId } : {}),
  }),
  component: ScriptAndStoryEditorPage,
});

const TEMPLATE_OPTIONS: Array<{ id: ScriptTemplateKind; label: string }> = [
  { id: "educational", label: "Educational Explanation" },
  { id: "documentary", label: "Documentary Narration" },
  { id: "cinematic", label: "Cinematic Storytelling" },
  { id: "mythology", label: "Mythology" },
  { id: "kids_story", label: "Children's Story" },
  { id: "product_ad", label: "Product Advertising" },
  { id: "youtube_tutorial", label: "YouTube Tutorial" },
  { id: "short_story", label: "Short-Form Storytelling" },
  { id: "faceless", label: "Faceless Video" },
  { id: "dialogue_animation", label: "Dialogue-Based Animation" },
];

type EditorTab = "editor" | "translations" | "versions" | "characters";

function ScriptAndStoryEditorPage() {
  const navigate = useNavigate();
  const { projectId: qPid } = Route.useSearch();
  const { data: access } = useAccess();

  const [projectId, setProjectId] = useState(qPid || "script-local-1");
  const [linkedProject, setLinkedProject] = useState<WorkspaceProject | null>(null);
  const [doc, setDoc] = useState<ScriptDocument>(() =>
    createInitialScriptDocument({ projectId: qPid || "script-local-1", title: "Untitled Script" }),
  );
  const [activeSceneId, setActiveSceneId] = useState<string>(() => doc.scenes[0]?.id ?? "");
  const [tab, setTab] = useState<EditorTab>("editor");
  const [translateTarget, setTranslateTarget] = useState<"en" | "te" | "hi">("te");
  const [aiSuggestion, setAiSuggestion] = useState<{ actionLabel: string; sceneId: string; proposedText: string } | null>(null);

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
    let mounted = true;
    void loadProjectScriptDocument(projectId, access?.userId).then(({ doc: loaded, project }) => {
      if (!mounted) return;
      setDoc(loaded);
      setLinkedProject(project);
      setActiveSceneId(loaded.scenes[0]?.id ?? "");
    });
    return () => {
      mounted = false;
    };
  }, [projectId, access?.userId]);

  const metrics = useMemo(() => computeScriptMetrics(doc.scenes, doc.rawText), [doc.scenes, doc.rawText]);
  const activeScene = useMemo(
    () => doc.scenes.find((s) => s.id === activeSceneId) ?? doc.scenes[0] ?? null,
    [doc.scenes, activeSceneId],
  );

  // Autosave gently to local/project storage after edits
  useEffect(() => {
    const t = setTimeout(() => {
      void saveProjectScriptDocument(doc, linkedProject);
    }, 900);
    return () => clearTimeout(t);
  }, [doc, linkedProject]);

  function updateSceneField(sceneId: string, patch: Partial<ScriptSceneBlock>) {
    setDoc((prev) => {
      const nextScenes = prev.scenes.map((s) => (s.id === sceneId ? { ...s, ...patch } : s));
      const rawText = nextScenes.map((s) => `${s.heading}\n${s.narration}`).join("\n\n");
      const isNowModifiedAfterApproval = prev.status === "approved";
      return {
        ...prev,
        scenes: nextScenes,
        rawText,
        status: isNowModifiedAfterApproval ? "review" : prev.status,
        downstreamNeedsReview: isNowModifiedAfterApproval ? true : prev.downstreamNeedsReview,
        lastSavedAt: new Date().toISOString(),
      };
    });
  }

  function addScene() {
    const chId = doc.chapters[0]?.id ?? "ch_1";
    const num = doc.scenes.length + 1;
    const sc: ScriptSceneBlock = {
      id: `sc_${crypto.randomUUID().slice(0, 8)}`,
      chapterId: chId,
      sceneNumber: num,
      title: `Scene ${num}`,
      heading: `SCENE ${num} — NEXT BEAT`,
      narration: "",
      dialogue: "",
      actionDescription: "",
      onScreenText: "",
      productionNotes: "",
      citations: [],
      estimatedDurationSec: 12,
      visualDescription: "",
      imageInstructions: "",
      videoInstructions: "",
      characterIds: [],
      cameraDirection: "Medium Shot",
      lighting: "Studio Balanced",
      transitionNote: "Cut",
      subtitleText: "",
    };
    setDoc((prev) => ({
      ...prev,
      scenes: [...prev.scenes, sc],
      status: prev.status === "approved" ? "review" : prev.status,
      downstreamNeedsReview: prev.status === "approved" ? true : prev.downstreamNeedsReview,
    }));
    setActiveSceneId(sc.id);
  }

  function triggerMockAiAction(actionLabel: string) {
    if (!activeScene) return;
    const base = activeScene.narration || doc.title;
    const langPrefix = doc.primaryLanguage === "te" ? "[తెలుగు సూచన]" : doc.primaryLanguage === "hi" ? "[हिन्दी सुझाव]" : "[AI Suggestion]";
    const proposedText =
      actionLabel === "Shorten"
        ? `${base.slice(0, 95).trim()} — quick, focused takeaway.`
        : actionLabel === "Improve Hook"
          ? `${langPrefix} Stop scrolling — here is how ${doc.title} changes your workflow in 60 seconds: ${base}`
          : `${base}\n${langPrefix} (${actionLabel}): Clearer spoken rhythm + visual transition cue.`;
    setAiSuggestion({ actionLabel, sceneId: activeScene.id, proposedText });
  }

  function acceptAiSuggestion() {
    if (!aiSuggestion) return;
    updateSceneField(aiSuggestion.sceneId, { narration: aiSuggestion.proposedText });
    setAiSuggestion(null);
    toast.success("AI suggestion applied after review.");
  }

  function handleSaveVersion() {
    const updated = saveScriptVersion(doc, access?.userId ?? "local");
    setDoc(updated);
    void saveProjectScriptDocument(updated, linkedProject);
    toast.success(`Saved ${updated.versions[0]?.label}`);
  }

  function handleApproveScript() {
    const approved = approveExactScriptVersion(doc, access?.userId ?? "local");
    setDoc(approved);
    void saveProjectScriptDocument(approved, linkedProject);
    toast.success(`Approved ${approved.versions[0]?.label} (${approved.approvedContentHash})`);
  }

  function handleGenerateTranslation() {
    const track = buildNaturalTranslationTrack(doc, translateTarget);
    setDoc((prev) => ({
      ...prev,
      localizedTracks: { ...prev.localizedTracks, [translateTarget]: track },
    }));
    toast.success(`Generated ${translateTarget.toUpperCase()} adaptation track without overwriting original script.`);
  }

  async function handleConvertToStoryboard() {
    convertScriptToStoryboardScenes(doc);
    await saveProjectScriptDocument(doc, linkedProject);
    void navigate({ to: "/storyboard", search: { projectId: doc.projectId } });
  }

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        <div className="flex items-start gap-3">
          <span className="grid h-10 w-10 shrink-0 place-items-center rounded-xl gradient-primary text-white shadow-[var(--shadow-glow)]">
            <FileText className="w-5 h-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
                Script & Story Editor
              </h1>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  doc.status === "approved"
                    ? "bg-teal-500/15 text-teal-600 dark:text-teal-300"
                    : doc.status === "review"
                      ? "bg-amber-500/15 text-amber-600 dark:text-amber-300"
                      : "bg-primary/15 text-primary"
                }`}
              >
                {doc.status === "approved"
                  ? `Approved (${doc.approvedContentHash ?? "locked"})`
                  : doc.status === "review"
                    ? "Edited Since Approval — Re-Approve Required"
                    : "Draft"}
              </span>
              <MockDataBadge label="EN · తెలుగు · हिन्दी Supported" />
            </div>
            <p className="text-sm text-muted-foreground mt-0.5">
              {doc.title} · ~{Math.max(1, Math.round(metrics.narrationSeconds / 60))} min narration ({metrics.wordCount} words)
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(projectsQ.data ?? []).length > 0 && (
            <select
              value={projectId}
              onChange={(e) => setProjectId(e.target.value)}
              aria-label="Select project"
              className="input-base h-9 w-auto text-xs"
            >
              {(projectsQ.data ?? []).slice(0, 15).map((p) => (
                <option key={p.id} value={p.id}>
                  {p.title.slice(0, 28)}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            onClick={handleSaveVersion}
            className="inline-flex items-center gap-1.5 rounded-xl border border-border bg-card px-3 py-2 text-xs font-semibold text-foreground hover:bg-accent"
          >
            <Save className="w-3.5 h-3.5" /> Save Version
          </button>
          <button
            type="button"
            onClick={handleApproveScript}
            className="inline-flex items-center gap-1.5 rounded-xl bg-teal-600 hover:bg-teal-500 px-3.5 py-2 text-xs font-semibold text-white"
          >
            <CheckCircle2 className="w-3.5 h-3.5" /> Approve Script
          </button>
          <button
            type="button"
            onClick={() => void handleConvertToStoryboard()}
            className="inline-flex items-center gap-1.5 rounded-xl gradient-primary px-3.5 py-2 text-xs font-semibold text-white shadow-[var(--shadow-glow)]"
          >
            <Layers className="w-3.5 h-3.5" /> Storyboard →
          </button>
        </div>
      </div>

      {doc.downstreamNeedsReview && (
        <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-300 flex items-center gap-2">
          <AlertTriangle className="w-4 h-4 shrink-0" />
          Script content changed after approval. Review & re-approve this version so Storyboard & Voiceover stay synchronized.
        </div>
      )}

      {/* Workspace Tabs */}
      <div className="flex flex-wrap gap-1.5 border-b border-border pb-2">
        {(
          [
            { id: "editor", label: "Script & Scenes" },
            { id: "translations", label: "Multilingual & Pronunciation (EN / TE / HI)" },
            { id: "versions", label: `Versions (${doc.versions.length})` },
            { id: "characters", label: "Cast & Characters" },
          ] as const
        ).map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
              tab === t.id ? "gradient-primary text-white" : "text-muted-foreground hover:bg-accent hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "editor" && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Outline & Summary (3 cols) */}
          <aside className="lg:col-span-3 glass rounded-2xl p-3.5 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-foreground">Outline & Scenes</span>
              <button
                type="button"
                onClick={addScene}
                className="inline-flex items-center gap-1 rounded-lg bg-primary/15 px-2 py-1 text-[11px] font-semibold text-primary"
              >
                <Plus className="w-3 h-3" /> Scene
              </button>
            </div>

            <div className="space-y-1.5">
              {doc.scenes.map((sc) => (
                <button
                  key={sc.id}
                  type="button"
                  onClick={() => setActiveSceneId(sc.id)}
                  className={`w-full rounded-xl border p-2 text-left transition ${
                    sc.id === activeScene?.id ? "border-primary bg-primary/15" : "border-border bg-secondary/40 hover:border-primary/40"
                  }`}
                >
                  <div className="text-xs font-semibold text-foreground">
                    1.{sc.sceneNumber} {sc.title}
                  </div>
                  <div className="text-[10px] text-muted-foreground">~{sc.estimatedDurationSec}s</div>
                </button>
              ))}
            </div>

            <dl className="border-t border-border pt-2.5 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Word Count</dt>
                <dd className="font-semibold text-foreground">{metrics.wordCount}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Reading Est.</dt>
                <dd className="font-semibold text-foreground">{metrics.readingSeconds}s</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Narration Est.</dt>
                <dd className="font-semibold text-foreground">{metrics.narrationSeconds}s</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Total Scenes</dt>
                <dd className="font-semibold text-foreground">{doc.scenes.length}</dd>
              </div>
            </dl>
          </aside>

          {/* Center Editor (6 cols) */}
          <section className="lg:col-span-6 glass rounded-2xl p-4 sm:p-5 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <input
                value={doc.title}
                onChange={(e) => setDoc({ ...doc, title: e.target.value })}
                aria-label="Script title"
                className="input-base text-xs font-semibold"
              />
              <select
                value={doc.templateKind}
                onChange={(e) => setDoc({ ...doc, templateKind: e.target.value as ScriptTemplateKind })}
                aria-label="Storytelling template"
                className="input-base text-xs"
              >
                {TEMPLATE_OPTIONS.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.label}
                  </option>
                ))}
              </select>
              <select
                value={doc.primaryLanguage}
                onChange={(e) => setDoc({ ...doc, primaryLanguage: e.target.value as "en" | "te" | "hi" })}
                aria-label="Primary script language"
                className="input-base text-xs"
              >
                <option value="en">English</option>
                <option value="te">Telugu (తెలుగు)</option>
                <option value="hi">Hindi (हिन्दी)</option>
              </select>
            </div>

            {activeScene && (
              <div className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={activeScene.title}
                    onChange={(e) => updateSceneField(activeScene.id, { title: e.target.value })}
                    aria-label="Scene title"
                    placeholder="Scene title"
                    className="input-base text-xs"
                  />
                  <input
                    value={activeScene.heading}
                    onChange={(e) => updateSceneField(activeScene.id, { heading: e.target.value })}
                    aria-label="Scene heading"
                    placeholder="SCENE HEADING"
                    className="input-base text-xs font-mono"
                  />
                </div>

                <div className="space-y-1">
                  <label htmlFor="sc-narration" className="text-xs font-medium text-foreground">
                    Narration / Voiceover (Unicode EN · తెలుగు · हिन्दी)
                  </label>
                  <textarea
                    id="sc-narration"
                    rows={5}
                    value={activeScene.narration}
                    onChange={(e) => updateSceneField(activeScene.id, { narration: e.target.value })}
                    className="input-base text-sm leading-relaxed"
                    style={{ fontFamily: "'Noto Sans', 'Noto Sans Telugu', 'Noto Sans Devanagari', sans-serif" }}
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                  <textarea
                    rows={2}
                    value={activeScene.dialogue}
                    onChange={(e) => updateSceneField(activeScene.id, { dialogue: e.target.value })}
                    placeholder="Character dialogue..."
                    aria-label="Character dialogue"
                    className="input-base text-xs"
                  />
                  <textarea
                    rows={2}
                    value={activeScene.actionDescription}
                    onChange={(e) => updateSceneField(activeScene.id, { actionDescription: e.target.value })}
                    placeholder="Visual / Action description..."
                    aria-label="Action description"
                    className="input-base text-xs"
                  />
                </div>

                <div className="grid grid-cols-3 gap-2">
                  <input
                    value={activeScene.onScreenText}
                    onChange={(e) => updateSceneField(activeScene.id, { onScreenText: e.target.value })}
                    placeholder="On-screen text"
                    aria-label="On-screen text"
                    className="input-base text-xs"
                  />
                  <input
                    value={activeScene.productionNotes}
                    onChange={(e) => updateSceneField(activeScene.id, { productionNotes: e.target.value })}
                    placeholder="Production notes"
                    aria-label="Production notes"
                    className="input-base text-xs"
                  />
                  <input
                    type="number"
                    min={2}
                    max={120}
                    value={activeScene.estimatedDurationSec}
                    onChange={(e) => updateSceneField(activeScene.id, { estimatedDurationSec: Number(e.target.value) || 6 })}
                    aria-label="Estimated duration sec"
                    className="input-base text-xs"
                  />
                </div>
              </div>
            )}
          </section>

          {/* Right AI Writing Assistant (3 cols) */}
          <aside className="lg:col-span-3 glass rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-foreground inline-flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-primary" /> AI Writing Assistant
              </h2>
            </div>
            <p className="text-[11px] text-muted-foreground">
              Suggestions require explicit Accept before modifying your script (0 credits mock mode).
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {[
                "Improve Hook",
                "Rewrite Selection",
                "Expand",
                "Shorten",
                "Natural Spoken Tone",
                "Generate Dialogue",
                "Suggest CTA",
                "Scene Breakdown",
              ].map((action) => (
                <button
                  key={action}
                  type="button"
                  onClick={() => triggerMockAiAction(action)}
                  className="rounded-lg border border-border bg-secondary/50 hover:border-primary/50 px-2 py-1.5 text-[11px] font-medium text-foreground text-left transition"
                >
                  {action}
                </button>
              ))}
            </div>

            {aiSuggestion && (
              <div className="rounded-xl border border-primary/40 bg-primary/10 p-3 space-y-2">
                <div className="text-xs font-semibold text-foreground">
                  Review Suggestion ({aiSuggestion.actionLabel})
                </div>
                <p className="text-[11px] text-foreground whitespace-pre-wrap">{aiSuggestion.proposedText}</p>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={acceptAiSuggestion}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg bg-teal-600 py-1.5 text-xs font-semibold text-white"
                  >
                    <Check className="w-3.5 h-3.5" /> Accept
                  </button>
                  <button
                    type="button"
                    onClick={() => setAiSuggestion(null)}
                    className="flex-1 inline-flex items-center justify-center gap-1 rounded-lg border border-border py-1.5 text-xs font-semibold text-foreground"
                  >
                    <X className="w-3.5 h-3.5" /> Reject
                  </button>
                </div>
              </div>
            )}
          </aside>
        </div>
      )}

      {tab === "translations" && (
        <div className="glass rounded-2xl p-4 sm:p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-semibold text-foreground">Multilingual Localization Tracks</h2>
              <p className="text-[11px] text-muted-foreground">
                Original approved script stays untouched. Generate separate spoken Telugu, Hindi, or English versions & subtitle files.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <select
                value={translateTarget}
                onChange={(e) => setTranslateTarget(e.target.value as "en" | "te" | "hi")}
                aria-label="Target translation language"
                className="input-base h-9 w-auto text-xs"
              >
                <option value="te">Telugu (తెలుగు)</option>
                <option value="hi">Hindi (हिन्दी)</option>
                <option value="en">English</option>
              </select>
              <button
                type="button"
                onClick={handleGenerateTranslation}
                className="inline-flex items-center gap-1.5 rounded-xl gradient-primary px-3.5 py-2 text-xs font-semibold text-white"
              >
                <Languages className="w-3.5 h-3.5" /> Generate Localized Track (Mock · 0 Cr)
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {(["en", "te", "hi"] as const).map((lang) => {
              const track = doc.localizedTracks[lang];
              return (
                <div key={lang} className="rounded-xl border border-border bg-secondary/40 p-3.5 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-foreground">
                    <span>{lang === "te" ? "తెలుగు (Telugu)" : lang === "hi" ? "हिन्दी (Hindi)" : "English"}</span>
                    <span className="text-[10px] text-primary">{track ? "Ready" : "Not generated"}</span>
                  </div>
                  {track ? (
                    <>
                      <textarea
                        rows={5}
                        value={track.scriptBody}
                        onChange={(e) =>
                          setDoc((prev) => ({
                            ...prev,
                            localizedTracks: {
                              ...prev.localizedTracks,
                              [lang]: { ...track, scriptBody: e.target.value },
                            },
                          }))
                        }
                        className="input-base text-xs"
                      />
                      <div className="text-[10px] text-muted-foreground">
                        <strong>Pronunciation:</strong> {track.pronunciationGuidance}
                      </div>
                    </>
                  ) : (
                    <p className="text-[11px] text-muted-foreground">
                      Generate a natural spoken version to keep visuals unchanged across languages.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {tab === "versions" && (
        <div className="glass rounded-2xl p-4 sm:p-5 space-y-3">
          <h2 className="text-sm font-semibold text-foreground inline-flex items-center gap-2">
            <History className="w-4 h-4 text-primary" /> Script Versions & Approval History
          </h2>
          <div className="space-y-2">
            {doc.versions.map((ver) => (
              <div key={ver.versionId} className="rounded-xl border border-border bg-secondary/40 p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="text-xs font-semibold text-foreground">
                    {ver.label} · Hash <code className="text-[10px]">{ver.contentHash}</code>
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    {new Date(ver.createdAt).toLocaleString()} · {ver.scenes.length} scene(s) · Status: {ver.status}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setDoc((prev) => restoreScriptVersion(prev, ver.versionId));
                    toast.success(`Restored ${ver.label}`);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg border border-border bg-card px-2.5 py-1 text-xs font-semibold hover:bg-accent"
                >
                  <RotateCcw className="w-3 h-3" /> Restore
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "characters" && (
        <div className="glass rounded-2xl p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-foreground inline-flex items-center gap-2">
              <Users className="w-4 h-4 text-primary" /> Assign Characters to {activeScene?.title ?? "Scene"}
            </h2>
            <Link to="/characters" className="text-xs font-semibold text-primary hover:underline">
              Open Character Studio →
            </Link>
          </div>
          {(charsQ.data ?? []).length === 0 ? (
            <p className="text-xs text-muted-foreground">No saved characters found. Create characters in Character Studio first.</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(charsQ.data ?? []).map((ch) => {
                const attached = activeScene?.characterIds.includes(ch.id) ?? false;
                return (
                  <button
                    key={ch.id}
                    type="button"
                    onClick={() => {
                      if (!activeScene) return;
                      updateSceneField(activeScene.id, {
                        characterIds: attached
                          ? activeScene.characterIds.filter((x) => x !== ch.id)
                          : [...activeScene.characterIds, ch.id],
                      });
                    }}
                    className={`rounded-xl border p-3 text-left transition ${
                      attached ? "border-primary bg-primary/15" : "border-border bg-secondary/40"
                    }`}
                  >
                    <div className="text-xs font-semibold text-foreground">{ch.name}</div>
                    <div className="text-[11px] text-muted-foreground">{ch.category} · {attached ? "Assigned" : "Click to assign"}</div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
