import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Play, Pause, Scissors, Copy, Trash2, Undo2, Redo2, Volume2, VolumeX,
  Lock, Unlock, Layers, Film, Music2, Type, Mic2, Sparkles, Sliders,
  Download, Plus, ZoomIn, ZoomOut, Globe, Monitor, Smartphone, Square,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import { CreatorFlowSelect } from "@/components/ui/creator-flow-select";
import {
  addClip,
  computeCompositionDurationMs,
  createLocalizationVariantComposition,
  createTimelineComposition,
  createTimelineHistory,
  duplicateClip,
  moveClip,
  pushTimelineHistory,
  redoTimeline,
  removeClip,
  resolveDimensions,
  splitClipAt,
  toggleTrackFlag,
  toFlowRenderSpec,
  trimClip,
  undoTimeline,
  updateClip,
  validateComposition,
  type AspectRatioPreset,
  type LocalizationLanguage,
  type ResolutionPreset,
  type TimelineClip,
  type TimelineComposition,
  type TransitionType,
} from "@/lib/production/flow-editor";
import { readWorkspaceRecord, writeWorkspaceRecord } from "@/lib/production/studio-models";

export type TimelineEditorWorkspaceProps = {
  projectId?: string;
  initialTitle?: string;
  rawMasterVideoUrl?: string | null;
  initialScenes?: Array<{
    id: string;
    label: string;
    durationSec: number;
    previewImage?: string;
    voiceover?: string;
  }>;
  onExportSpec?: (spec: ReturnType<typeof toFlowRenderSpec>, comp: TimelineComposition) => void;
};

function formatTimecode(ms: number): string {
  const s = Math.max(0, ms / 1000);
  const mins = Math.floor(s / 60);
  const secs = Math.floor(s % 60);
  const tenths = Math.floor((s * 10) % 10);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${tenths}`;
}

function buildSeedComposition(props: TimelineEditorWorkspaceProps): TimelineComposition {
  const pid = props.projectId || "phase05-local-timeline";
  const saved = readWorkspaceRecord<TimelineComposition | null>(`cf_timeline_${pid}`, null);
  if (saved && saved.clips.length > 0) return saved;

  let comp = createTimelineComposition({
    projectId: pid,
    title: props.initialTitle || "ProdXStore Explainer Master",
    aspectRatio: "16:9",
    resolution: "720p",
    fps: 24,
    language: "en",
  });

  const scenes = props.initialScenes?.length
    ? props.initialScenes
    : [
        { id: "sc_hook", label: "Scene 1 · Hook", durationSec: 2.5 },
        { id: "sc_core", label: "Scene 2 · Product", durationSec: 3.0 },
        { id: "sc_cta", label: "Scene 3 · CTA", durationSec: 2.5 },
      ];

  let cursorMs = 0;
  scenes.forEach((sc, idx) => {
    const durMs = Math.max(500, Math.round(sc.durationSec * 1000));
    comp = addClip(comp, {
      id: sc.id || `v_${idx + 1}`,
      trackId: "v1",
      kind: "video",
      label: sc.label,
      sourcePath: props.rawMasterVideoUrl || `scene-${idx + 1}.png`,
      sourceKind: props.rawMasterVideoUrl ? "video" : "image",
      startMs: cursorMs,
      durationMs: durMs,
      colorTag: idx % 2 === 0 ? "#7C3AED" : "#2563EB",
      transitionOut: { type: idx < scenes.length - 1 ? "cross_dissolve" : "fade_out", durationMs: 400 },
    });
    cursorMs += durMs;
  });

  comp = addClip(comp, {
    id: "vo_seed_en",
    trackId: "vo",
    kind: "voiceover",
    label: "Narration Track (EN Demo)",
    sourcePath: "voice-en-sample.wav",
    sourceKind: "audio",
    startMs: 200,
    durationMs: Math.max(1500, cursorMs - 400),
    language: "en",
    volume: 1,
  });

  comp = addClip(comp, {
    id: "bgm_seed",
    trackId: "m1",
    kind: "music",
    label: "Lo-Fi Creator Bed (Local)",
    sourcePath: "bgm-lofi.wav",
    sourceKind: "audio",
    startMs: 0,
    durationMs: cursorMs,
    volume: 0.35,
    fadeInMs: 400,
    fadeOutMs: 600,
    duckUnderSpeech: true,
  });

  comp = addClip(comp, {
    id: "brand_wm",
    trackId: "v2",
    kind: "overlay",
    label: "ProdXStore Brand Overlay",
    sourceKind: "text",
    startMs: 0,
    durationMs: cursorMs,
    textOverlay: {
      text: "ProdXStore · CreatorFlowAI",
      fontSizePx: 24,
      color: "#FFFFFF",
      xPct: 82,
      yPct: 12,
      isWatermark: true,
    },
  });

  return comp;
}

export function TimelineEditorWorkspace(props: TimelineEditorWorkspaceProps) {
  const [history, setHistory] = useState(() => createTimelineHistory(buildSeedComposition(props)));
  const comp = history.present;
  const [selectedClipId, setSelectedClipId] = useState<string | null>(() => comp.clips[0]?.id ?? null);
  const [playheadMs, setPlayheadMs] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [pxPerSec, setPxPerSec] = useState(64);
  const [leftTab, setLeftTab] = useState<"media" | "localize">("media");
  const [rightTab, setRightTab] = useState<"edit" | "audio" | "export">("edit");
  const [showSafeFrame, setShowSafeFrame] = useState(true);
  const [langOverlayNote, setLangOverlayNote] = useState<Record<LocalizationLanguage, string>>({
    en: "CreatorFlowAI Studio (EN)",
    te: "క్రియేటర్‌ఫ్లో AI (తెలుగు)",
    hi: "क्रिएटरफ्लो AI (हिन्दी)",
  });
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const totalMs = useMemo(() => Math.max(1000, computeCompositionDurationMs(comp)), [comp]);
  const selectedClip: TimelineClip | null = useMemo(
    () => comp.clips.find((c) => c.id === selectedClipId) ?? null,
    [comp.clips, selectedClipId],
  );
  const dims = resolveDimensions(comp.aspectRatio, comp.resolution);
  const validation = useMemo(() => validateComposition(comp), [comp]);

  const commitComp = (next: TimelineComposition) => {
    setHistory((h) => pushTimelineHistory(h, next));
    writeWorkspaceRecord(`cf_timeline_${comp.projectId}`, next);
  };

  // Playback ticker & <video> sync
  useEffect(() => {
    if (!playing) {
      videoRef.current?.pause();
      return;
    }
    if (videoRef.current && Math.abs(videoRef.current.currentTime * 1000 - playheadMs) > 250) {
      videoRef.current.currentTime = playheadMs / 1000;
    }
    void videoRef.current?.play().catch(() => {});

    let last = performance.now();
    let raf = 0;
    const step = (now: number) => {
      const dt = now - last;
      last = now;
      setPlayheadMs((prev) => {
        const next = prev + dt;
        if (next >= totalMs) {
          setPlaying(false);
          return 0;
        }
        return next;
      });
      raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [playing, totalMs]);

  // Guarded keyboard shortcuts (never steal focus when typing in inputs/textareas)
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA" || target.isContentEditable)) {
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (e.shiftKey) setHistory((h) => redoTimeline(h));
        else setHistory((h) => undoTimeline(h));
      } else if (e.code === "Space") {
        e.preventDefault();
        setPlaying((p) => !p);
      } else if (e.key === "Delete" && selectedClipId) {
        try {
          commitComp(removeClip(comp, selectedClipId));
          setSelectedClipId(null);
        } catch (err) {
          toast.error((err as Error).message);
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [comp, selectedClipId]);

  const activeVideoClip = useMemo(() => {
    return (
      comp.clips.find(
        (c) => c.kind === "video" && playheadMs >= c.startMs && playheadMs <= c.startMs + c.durationMs,
      ) ?? comp.clips.find((c) => c.kind === "video")
    );
  }, [comp.clips, playheadMs]);

  const activeOverlayText = useMemo(() => {
    return comp.clips.filter(
      (c) =>
        c.kind === "overlay" &&
        !c.muted &&
        c.textOverlay?.text &&
        playheadMs >= c.startMs &&
        playheadMs <= c.startMs + c.durationMs,
    );
  }, [comp.clips, playheadMs]);

  function handleSplitSelected() {
    if (!selectedClip) return toast.info("Select a clip on the timeline first");
    try {
      const splitMs =
        playheadMs > selectedClip.startMs + 150 && playheadMs < selectedClip.startMs + selectedClip.durationMs - 150
          ? playheadMs
          : Math.round(selectedClip.startMs + selectedClip.durationMs / 2);
      const next = splitClipAt(comp, selectedClip.id, splitMs);
      commitComp(next);
      toast.success(`Split clip at ${formatTimecode(splitMs)}`);
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  function handleDuplicateSelected() {
    if (!selectedClip) return;
    try {
      commitComp(duplicateClip(comp, selectedClip.id));
      toast.success("Clip duplicated");
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  function handleGenerateLanguageVariant(lang: LocalizationLanguage) {
    const variant = createLocalizationVariantComposition(comp, {
      language: lang,
      voiceoverClip: {
        label: `Narration (${lang.toUpperCase()})`,
        sourcePath: `voice-${lang}.wav`,
        durationMs: Math.max(1500, totalMs - 200),
      },
      musicClip: {
        label: `BGM (${lang.toUpperCase()})`,
        sourcePath: "bgm-lofi.wav",
        durationMs: totalMs,
        volume: 0.35,
        duckUnderSpeech: true,
      },
      brandTextOverlay: langOverlayNote[lang],
    });
    commitComp(variant);
    toast.success(`Created ${lang.toUpperCase()} localization variant reusing Raw Visual Master (₹0 scene cost)`);
  }

  function handleExportJsonSpec(rawOnly = false) {
    const spec = toFlowRenderSpec(comp, { rawVisualMasterOnly: rawOnly });
    if (props.onExportSpec) {
      props.onExportSpec(spec, comp);
    }
    const blob = new Blob([JSON.stringify(spec, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${comp.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${rawOnly ? "raw-master" : comp.language}-v${comp.version}.json`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(
      rawOnly
        ? `Exported Raw Visual Master spec (${spec.width}×${spec.height}, 0 audio tracks)`
        : `Exported FlowRender spec (${spec.scenes.length} scenes, ${spec.audioClips.length} audio tracks, ${comp.language.toUpperCase()})`,
    );
  }

  return (
    <div className="space-y-4">
      {/* Top Studio Bar */}
      <Card className="p-3 flex flex-wrap items-center justify-between gap-3 border-border/60 bg-card/80">
        <div className="flex flex-wrap items-center gap-2">
          <Film className="h-5 w-5 text-primary" />
          <span className="font-semibold text-sm md:text-base">{comp.title}</span>
          <Badge variant="outline" className="text-[11px]">
            v{comp.version} · {dims.width}×{dims.height} ({comp.aspectRatio}) · {comp.fps}fps
          </Badge>
          <Badge className="bg-primary/15 text-primary border-primary/30 text-[11px]">
            {comp.language.toUpperCase()} Track
          </Badge>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            disabled={history.past.length === 0}
            onClick={() => setHistory((h) => undoTimeline(h))}
            title="Undo (Ctrl+Z)"
          >
            <Undo2 className="h-4 w-4 mr-1" /> Undo
          </Button>
          <Button
            variant="outline"
            size="sm"
            disabled={history.future.length === 0}
            onClick={() => setHistory((h) => redoTimeline(h))}
            title="Redo (Ctrl+Shift+Z)"
          >
            <Redo2 className="h-4 w-4 mr-1" /> Redo
          </Button>
          <Button variant="outline" size="sm" onClick={() => handleExportJsonSpec(true)}>
            <Layers className="h-4 w-4 mr-1" /> Raw Master Spec
          </Button>
          <Button size="sm" onClick={() => handleExportJsonSpec(false)}>
            <Download className="h-4 w-4 mr-1" /> Export Render Spec
          </Button>
        </div>
      </Card>

      {/* Main 3-Pane Desktop / Responsive Workspace */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Project Media & Reusable Raw Master Multilingual Switcher */}
        <Card className="lg:col-span-3 p-3 space-y-3 border-border/60">
          <Tabs value={leftTab} onValueChange={(v) => setLeftTab(v as "media" | "localize")}>
            <TabsList className="grid grid-cols-2 w-full">
              <TabsTrigger value="media">Project Media</TabsTrigger>
              <TabsTrigger value="localize">
                <Globe className="h-3.5 w-3.5 mr-1" /> Raw Master
              </TabsTrigger>
            </TabsList>

            <TabsContent value="media" className="pt-3 space-y-2">
              <p className="text-xs text-muted-foreground">
                Add non-destructive clips to timeline tracks without regenerating base visuals.
              </p>
              <div className="grid grid-cols-1 gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  className="justify-start"
                  onClick={() =>
                    commitComp(
                      addClip(comp, {
                        id: `scene_${Date.now()}`,
                        trackId: "v1",
                        kind: "video",
                        label: `Visual Beat ${comp.clips.filter((c) => c.trackId === "v1").length + 1}`,
                        sourcePath: "scene-extra.png",
                        sourceKind: "image",
                        startMs: totalMs,
                        durationMs: 2500,
                      }),
                    )
                  }
                >
                  <Plus className="h-3.5 w-3.5 mr-2 text-primary" /> Append Visual Scene (2.5s)
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="justify-start"
                  onClick={() =>
                    commitComp(
                      addClip(comp, {
                        id: `ov_${Date.now()}`,
                        trackId: "v2",
                        kind: "overlay",
                        label: "Lower Third Callout",
                        sourceKind: "text",
                        startMs: playheadMs,
                        durationMs: 2500,
                        textOverlay: {
                          text: "CreatorFlowAI · Non-Destructive Overlay",
                          fontSizePx: 24,
                          color: "#FFFFFF",
                          xPct: 50,
                          yPct: 82,
                        },
                      }),
                    )
                  }
                >
                  <Type className="h-3.5 w-3.5 mr-2 text-accent" /> Add Text Overlay at Playhead
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  className="justify-start"
                  onClick={() =>
                    commitComp(
                      addClip(comp, {
                        id: `sfx_${Date.now()}`,
                        trackId: "fx",
                        kind: "sfx",
                        label: "Whoosh Transition SFX",
                        sourcePath: "sfx-whoosh.wav",
                        sourceKind: "audio",
                        startMs: playheadMs,
                        durationMs: 800,
                        volume: 0.75,
                      }),
                    )
                  }
                >
                  <Volume2 className="h-3.5 w-3.5 mr-2 text-emerald-500" /> Drop SFX Cue at Playhead
                </Button>
              </div>
              <div className="pt-2 border-t border-border/50 space-y-1">
                <Label className="text-[11px] uppercase tracking-wider text-muted-foreground">
                  Format & Resolution
                </Label>
                <div className="grid grid-cols-2 gap-2">
                  <CreatorFlowSelect
                    value={comp.aspectRatio}
                    onValueChange={(v) => commitComp({ ...comp, version: comp.version + 1, aspectRatio: v as AspectRatioPreset })}
                    options={[
                      { value: "16:9", label: "16:9 Landscape" },
                      { value: "9:16", label: "9:16 Vertical" },
                      { value: "1:1", label: "1:1 Square" },
                      { value: "4:5", label: "4:5 Portrait" },
                    ]}
                  />
                  <CreatorFlowSelect
                    value={comp.resolution}
                    onValueChange={(v) => commitComp({ ...comp, version: comp.version + 1, resolution: v as ResolutionPreset })}
                    options={[
                      { value: "480p", label: "480p Preview" },
                      { value: "720p", label: "720p HD" },
                      { value: "1080p", label: "1080p Full HD" },
                    ]}
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="localize" className="pt-3 space-y-3">
              <div className="rounded-lg border border-primary/30 bg-primary/5 p-2.5 text-xs space-y-1">
                <div className="font-medium text-foreground flex items-center gap-1.5">
                  <Sparkles className="h-3.5 w-3.5 text-primary" /> Reusable Raw Visual Master
                </div>
                <p className="text-muted-foreground leading-relaxed">
                  Swap Telugu, Hindi &amp; English voiceovers, subtitles, music &amp; branding without regenerating video scenes.
                </p>
              </div>
              {(["te", "hi", "en"] as const).map((lang) => (
                <div key={lang} className="rounded-lg border border-border/60 p-2.5 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold uppercase">
                      {lang === "te" ? "Telugu (తెలుగు)" : lang === "hi" ? "Hindi (हिन्दी)" : "English (EN)"}
                    </span>
                    <Button size="sm" variant="secondary" className="h-7 text-xs" onClick={() => handleGenerateLanguageVariant(lang)}>
                      Switch / Derive
                    </Button>
                  </div>
                  <Input
                    value={langOverlayNote[lang]}
                    onChange={(e) => setLangOverlayNote((prev) => ({ ...prev, [lang]: e.target.value }))}
                    className="h-7 text-xs"
                  />
                </div>
              ))}
            </TabsContent>
          </Tabs>
        </Card>

        {/* Center: Live Composition Preview + Transport Controls */}
        <Card className="lg:col-span-6 p-3 flex flex-col justify-between border-border/60 bg-background/60">
          <div className="flex items-center justify-between text-xs text-muted-foreground pb-2">
            <span>Composition Monitor · {comp.aspectRatio}</span>
            <div className="flex items-center gap-2">
              <Button variant="ghost" size="sm" className="h-6 px-2 text-xs" onClick={() => setShowSafeFrame((s) => !s)}>
                {showSafeFrame ? "Hide Safe Zone" : "Show Safe Zone"}
              </Button>
              <span className="font-mono text-foreground">
                {formatTimecode(playheadMs)} / {formatTimecode(totalMs)}
              </span>
            </div>
          </div>

          <div className="relative mx-auto w-full flex items-center justify-center rounded-lg bg-black/90 overflow-hidden min-h-[260px] max-h-[380px] border border-border/50">
            <div
              className="relative flex items-center justify-center overflow-hidden bg-gradient-to-br from-slate-900 via-violet-950/70 to-slate-950"
              style={{
                aspectRatio: comp.aspectRatio.replace(":", "/"),
                maxHeight: "360px",
                width: comp.aspectRatio === "9:16" ? "auto" : "100%",
                height: comp.aspectRatio === "9:16" ? "350px" : "auto",
              }}
            >
              {props.rawMasterVideoUrl ? (
                <video
                  ref={videoRef}
                  src={props.rawMasterVideoUrl}
                  className="h-full w-full object-contain"
                  muted
                />
              ) : (
                <div className="text-center p-6 space-y-2 select-none">
                  <Badge variant="outline" className="border-white/25 text-white/80">
                    {activeVideoClip ? activeVideoClip.label : "Visual Track Empty"}
                  </Badge>
                  <div className="text-sm font-medium text-white/90">
                    {dims.width}×{dims.height} · Non-Destructive Preview
                  </div>
                  <div className="text-xs text-white/60">
                    Local composition v{comp.version} ({comp.language.toUpperCase()} mix active)
                  </div>
                </div>
              )}

              {/* Live Overlay Preview */}
              {activeOverlayText.map((ov) => (
                <div
                  key={ov.id}
                  className="absolute px-2.5 py-1 rounded bg-black/55 text-white text-xs font-semibold pointer-events-none border border-white/15"
                  style={{
                    left: `${ov.textOverlay?.xPct ?? 50}%`,
                    top: `${ov.textOverlay?.yPct ?? 15}%`,
                    transform: "translate(-50%, -50%)",
                    color: ov.textOverlay?.color ?? "#FFFFFF",
                  }}
                >
                  {ov.textOverlay?.text}
                </div>
              ))}

              {showSafeFrame && (
                <div className="absolute inset-4 border border-dashed border-white/20 pointer-events-none rounded-sm" />
              )}
            </div>
          </div>

          {/* Transport Bar */}
          <div className="pt-3 space-y-2">
            <input
              type="range"
              min={0}
              max={totalMs}
              step={50}
              value={playheadMs}
              onChange={(e) => setPlayheadMs(Number(e.target.value))}
              className="w-full accent-primary cursor-pointer"
            />
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Button size="sm" onClick={() => setPlaying((p) => !p)}>
                  {playing ? <Pause className="h-4 w-4 mr-1" /> : <Play className="h-4 w-4 mr-1" />}
                  {playing ? "Pause" : "Play"}
                </Button>
                <Button variant="outline" size="sm" onClick={handleSplitSelected} disabled={!selectedClip}>
                  <Scissors className="h-3.5 w-3.5 mr-1" /> Split
                </Button>
                <Button variant="outline" size="sm" onClick={handleDuplicateSelected} disabled={!selectedClip}>
                  <Copy className="h-3.5 w-3.5 mr-1" /> Duplicate
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  disabled={!selectedClip}
                  onClick={() => {
                    if (!selectedClip) return;
                    try {
                      commitComp(removeClip(comp, selectedClip.id));
                      setSelectedClipId(null);
                    } catch (err) {
                      toast.error((err as Error).message);
                    }
                  }}
                >
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </div>
              <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
                <Monitor className="h-3.5 w-3.5" />
                <Smartphone className="h-3.5 w-3.5" />
                <Square className="h-3.5 w-3.5" />
                <span>{comp.clips.length} clips</span>
              </div>
            </div>
          </div>
        </Card>

        {/* Right: Clip Inspector */}
        <Card className="lg:col-span-3 p-3 border-border/60 space-y-3">
          <Tabs value={rightTab} onValueChange={(v) => setRightTab(v as "edit" | "audio" | "export")}>
            <TabsList className="grid grid-cols-3 w-full">
              <TabsTrigger value="edit">Edit</TabsTrigger>
              <TabsTrigger value="audio">Audio</TabsTrigger>
              <TabsTrigger value="export">Export</TabsTrigger>
            </TabsList>

            <TabsContent value="edit" className="pt-3 space-y-3">
              {!selectedClip ? (
                <p className="text-xs text-muted-foreground">Click any clip in the timeline below to inspect its transform, timing, transition, or text overlay.</p>
              ) : (
                <div className="space-y-2.5">
                  <div className="flex items-center justify-between">
                    <Badge variant="outline">{selectedClip.kind.toUpperCase()}</Badge>
                    <span className="text-[11px] font-mono text-muted-foreground">{selectedClip.id}</span>
                  </div>
                  <div>
                    <Label className="text-xs">Clip Label</Label>
                    <Input
                      className="h-8 text-xs mt-1"
                      value={selectedClip.label}
                      onChange={(e) => commitComp(updateClip(comp, selectedClip.id, { label: e.target.value }))}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-xs">Start (ms)</Label>
                      <Input
                        type="number"
                        step={100}
                        min={0}
                        className="h-8 text-xs mt-1"
                        value={selectedClip.startMs}
                        onChange={(e) => commitComp(moveClip(comp, selectedClip.id, Number(e.target.value)))}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Duration (ms)</Label>
                      <Input
                        type="number"
                        step={100}
                        min={200}
                        className="h-8 text-xs mt-1"
                        value={selectedClip.durationMs}
                        onChange={(e) => commitComp(trimClip(comp, selectedClip.id, { durationMs: Number(e.target.value) }))}
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-xs">Speed ({selectedClip.transform.speed.toFixed(2)}×)</Label>
                      <input
                        type="range"
                        min={0.5}
                        max={2}
                        step={0.1}
                        value={selectedClip.transform.speed}
                        onChange={(e) =>
                          commitComp(
                            updateClip(comp, selectedClip.id, {
                              transform: { ...selectedClip.transform, speed: Number(e.target.value) },
                            }),
                          )
                        }
                        className="w-full accent-primary mt-2"
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Opacity ({Math.round(selectedClip.transform.opacity * 100)}%)</Label>
                      <input
                        type="range"
                        min={0.1}
                        max={1}
                        step={0.05}
                        value={selectedClip.transform.opacity}
                        onChange={(e) =>
                          commitComp(
                            updateClip(comp, selectedClip.id, {
                              transform: { ...selectedClip.transform, opacity: Number(e.target.value) },
                            }),
                          )
                        }
                        className="w-full accent-primary mt-2"
                      />
                    </div>
                  </div>
                  <div>
                    <Label className="text-xs">Out Transition</Label>
                    <CreatorFlowSelect
                      value={selectedClip.transitionOut.type}
                      onValueChange={(v) =>
                        commitComp(
                          updateClip(comp, selectedClip.id, {
                            transitionOut: {
                              type: v as TransitionType,
                              durationMs: v === "hard_cut" ? 0 : 400,
                            },
                          }),
                        )
                      }
                      options={[
                        { value: "hard_cut", label: "Hard Cut" },
                        { value: "cross_dissolve", label: "Cross Dissolve (400ms)" },
                        { value: "fade_out", label: "Fade Out" },
                      ]}
                    />
                  </div>
                  {selectedClip.textOverlay && (
                    <div>
                      <Label className="text-xs">Overlay Text</Label>
                      <Input
                        className="h-8 text-xs mt-1"
                        value={selectedClip.textOverlay.text}
                        onChange={(e) =>
                          commitComp(
                            updateClip(comp, selectedClip.id, {
                              textOverlay: { ...selectedClip.textOverlay!, text: e.target.value },
                            }),
                          )
                        }
                      />
                    </div>
                  )}
                </div>
              )}
            </TabsContent>

            <TabsContent value="audio" className="pt-3 space-y-3">
              {selectedClip && (selectedClip.kind === "voiceover" || selectedClip.kind === "music" || selectedClip.kind === "sfx" || selectedClip.kind === "dialogue") ? (
                <div className="space-y-3">
                  <div>
                    <Label className="text-xs">Clip Volume ({Math.round(selectedClip.volume * 100)}%)</Label>
                    <input
                      type="range"
                      min={0}
                      max={1.5}
                      step={0.05}
                      value={selectedClip.volume}
                      onChange={(e) => commitComp(updateClip(comp, selectedClip.id, { volume: Number(e.target.value) }))}
                      className="w-full accent-primary mt-2"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <Label className="text-xs">Fade In (ms)</Label>
                      <Input
                        type="number"
                        step={100}
                        min={0}
                        className="h-8 text-xs mt-1"
                        value={selectedClip.fadeInMs}
                        onChange={(e) => commitComp(updateClip(comp, selectedClip.id, { fadeInMs: Number(e.target.value) }))}
                      />
                    </div>
                    <div>
                      <Label className="text-xs">Fade Out (ms)</Label>
                      <Input
                        type="number"
                        step={100}
                        min={0}
                        className="h-8 text-xs mt-1"
                        value={selectedClip.fadeOutMs}
                        onChange={(e) => commitComp(updateClip(comp, selectedClip.id, { fadeOutMs: Number(e.target.value) }))}
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">Select a Voiceover, Music, or SFX clip to adjust volume, fades, and speech ducking.</p>
              )}
            </TabsContent>

            <TabsContent value="export" className="pt-3 space-y-3">
              <div className="rounded-lg border border-border/60 p-2.5 text-xs space-y-1">
                <div className="font-medium">FlowRender Validation</div>
                <div className={validation.valid ? "text-emerald-500" : "text-destructive"}>
                  {validation.valid ? "Composition ready for FlowRender MP4 compose" : validation.errors.join(" ")}
                </div>
              </div>
              <Button className="w-full" size="sm" onClick={() => handleExportJsonSpec(false)}>
                <Download className="h-4 w-4 mr-1.5" /> Download Render Spec (JSON)
              </Button>
              <Button variant="outline" className="w-full" size="sm" onClick={() => handleExportJsonSpec(true)}>
                <Layers className="h-4 w-4 mr-1.5" /> Export Visual-Only Master Spec
              </Button>
            </TabsContent>
          </Tabs>
        </Card>
      </div>

      {/* Bottom Multi-Track Timeline */}
      <Card className="p-3 border-border/60 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-1 border-b border-border/50">
          <div className="flex items-center gap-2 text-xs font-medium">
            <Sliders className="h-3.5 w-3.5 text-primary" /> Multi-Track Timeline ({comp.tracks.length} tracks)
          </div>
          <div className="flex items-center gap-2">
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setPxPerSec((z) => Math.max(24, z - 12))}>
              <ZoomOut className="h-3.5 w-3.5" />
            </Button>
            <span className="text-[11px] font-mono w-14 text-center">{pxPerSec}px/s</span>
            <Button variant="ghost" size="icon" className="h-7 w-7" onClick={() => setPxPerSec((z) => Math.min(140, z + 12))}>
              <ZoomIn className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <div className="min-w-[680px] space-y-1.5" style={{ width: Math.max(720, (totalMs / 1000) * pxPerSec + 180) }}>
            {comp.tracks.map((track) => {
              const clipsOnTrack = comp.clips.filter((c) => c.trackId === track.id);
              const TrackIcon =
                track.kind === "video"
                  ? Film
                  : track.kind === "music"
                    ? Music2
                    : track.kind === "voiceover" || track.kind === "dialogue"
                      ? Mic2
                      : track.kind === "subtitle" || track.kind === "overlay"
                        ? Type
                        : Volume2;
              return (
                <div key={track.id} className="flex items-stretch gap-2">
                  {/* Track Header */}
                  <div className="w-40 shrink-0 rounded-md border border-border/50 bg-muted/30 px-2 py-1.5 flex items-center justify-between">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <TrackIcon className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
                      <span className="text-[11px] font-medium truncate">{track.name}</span>
                    </div>
                    <div className="flex items-center gap-0.5">
                      <button
                        type="button"
                        onClick={() => commitComp(toggleTrackFlag(comp, track.id, "muted"))}
                        className={`p-1 rounded text-[10px] ${track.muted ? "text-destructive" : "text-muted-foreground hover:text-foreground"}`}
                        title="Mute track"
                      >
                        {track.muted ? <VolumeX className="h-3 w-3" /> : <Volume2 className="h-3 w-3" />}
                      </button>
                      <button
                        type="button"
                        onClick={() => commitComp(toggleTrackFlag(comp, track.id, "locked"))}
                        className={`p-1 rounded text-[10px] ${track.locked ? "text-amber-500" : "text-muted-foreground hover:text-foreground"}`}
                        title="Lock track"
                      >
                        {track.locked ? <Lock className="h-3 w-3" /> : <Unlock className="h-3 w-3" />}
                      </button>
                    </div>
                  </div>

                  {/* Track Lane */}
                  <div className="relative flex-1 h-11 rounded-md border border-border/40 bg-background/50 overflow-hidden">
                    {/* Playhead indicator */}
                    <div
                      className="absolute top-0 bottom-0 w-0.5 bg-rose-500 z-20 pointer-events-none"
                      style={{ left: `${(playheadMs / 1000) * pxPerSec}px` }}
                    />
                    {clipsOnTrack.map((c) => {
                      const left = (c.startMs / 1000) * pxPerSec;
                      const width = Math.max(44, (c.durationMs / 1000) * pxPerSec);
                      const isSel = selectedClipId === c.id;
                      return (
                        <button
                          key={c.id}
                          type="button"
                          onClick={() => setSelectedClipId(c.id)}
                          className={`absolute top-1 bottom-1 rounded px-2 text-left text-[11px] font-medium truncate border transition-all ${
                            isSel
                              ? "border-primary ring-2 ring-primary/40 bg-primary/25 text-foreground z-10"
                              : "border-border/70 bg-secondary/70 text-secondary-foreground hover:border-primary/60"
                          }`}
                          style={{ left, width }}
                        >
                          {c.label}
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </Card>
    </div>
  );
}
