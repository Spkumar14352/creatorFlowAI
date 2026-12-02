import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Undo2, Redo2, Download, Plus, Trash2, Eye, EyeOff, Smartphone, Monitor,
  Sparkles, Type, Sliders, Layers, Info,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CreatorFlowSelect } from "@/components/ui/creator-flow-select";
import {
  addTextLayerToSlide,
  CANVAS_SIZE_PRESETS,
  createGraphicsHistory,
  createThumbnailDocument,
  evaluateHeuristicReadability,
  exportSlideToImageDataUrl,
  pushGraphicsHistory,
  redoGraphics,
  removeLayerFromSlide,
  renderSlideToSvg,
  undoGraphics,
  updateLayerInSlide,
  type BackgroundLayer,
  type CompositionLayer,
  type GraphicsDocument,
  type TextLayer,
} from "@/lib/production/flow-graphics";

export function ThumbnailV2Workspace() {
  const [history, setHistory] = useState(() =>
    createGraphicsHistory(
      createThumbnailDocument({
        title: "CreatorFlowAI Studio V2 Launch",
        headline: "STOP WASTING 10 HOURS EDITING",
        subheadline: "One Raw Visual Master -> EN / TE / HI Exports",
        badgeText: "STUDIO MASTER",
        language: "en",
        presetId: "youtube_thumb",
        primaryColor: "#7C3AED",
        accentColor: "#F97316",
      }),
    ),
  );
  const doc = history.present;
  const activeSlide = doc.slides[0];
  const [selectedLayerId, setSelectedLayerId] = useState<string>("txt_headline");
  const [mobilePreview, setMobilePreview] = useState(false);
  const [exporting, setExporting] = useState(false);

  const selectedLayer = useMemo(
    () => activeSlide.layers.find((l) => l.id === selectedLayerId) ?? null,
    [activeSlide.layers, selectedLayerId],
  );
  const heuristic = useMemo(() => evaluateHeuristicReadability(doc, 0), [doc]);
  const svgMarkup = useMemo(() => renderSlideToSvg(doc, 0), [doc]);

  function commit(next: GraphicsDocument) {
    setHistory((h) => pushGraphicsHistory(h, next));
  }

  function applyLanguageTemplate(lang: "en" | "te" | "hi") {
    const sample =
      lang === "te"
        ? {
            headline: "ఒకే వీడియోతో 3 భాషల్లో కంటెంట్!",
            subheadline: "తెలుగు · హిందీ · ఇంగ్లీష్ ఆటో స్టూడియో",
            badgeText: "తెలుగు మాస్టర్",
          }
        : lang === "hi"
          ? {
              headline: "एक वीडियो से 3 भाषाओं में एक्सपोर्ट!",
              subheadline: "हिन्दी · तेलुगु · इंग्लिश स्टूडियो",
              badgeText: "हिन्दी मास्टर",
            }
          : {
              headline: "STOP WASTING 10 HOURS EDITING",
              subheadline: "One Raw Visual Master -> EN / TE / HI Exports",
              badgeText: "STUDIO MASTER",
            };
    commit(
      createThumbnailDocument({
        title: doc.projectTitle,
        headline: sample.headline,
        subheadline: sample.subheadline,
        badgeText: sample.badgeText,
        language: lang,
        presetId: doc.presetId,
        primaryColor: doc.brandPrimaryColor,
        accentColor: doc.brandAccentColor,
      }),
    );
    setSelectedLayerId("txt_headline");
  }

  async function handleExport(mime: "image/png" | "image/jpeg" | "image/webp") {
    setExporting(true);
    try {
      const dataUrl = await exportSlideToImageDataUrl(doc, 0, mime, 0.94);
      const ext = mime === "image/png" ? "png" : mime === "image/jpeg" ? "jpg" : "webp";
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `creatorflow-thumbnail-${doc.width}x${doc.height}-${doc.language}.${ext}`;
      a.click();
      toast.success(`Exported ${doc.width}×${doc.height} ${ext.toUpperCase()} thumbnail`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Header Toolbar */}
      <Card className="p-3 flex flex-wrap items-center justify-between gap-3 border-border/60">
        <div className="flex flex-wrap items-center gap-2">
          <Sparkles className="h-4 w-4 text-primary" />
          <span className="font-semibold text-sm">FlowThumbnail Interactive Layer Canvas</span>
          <Badge variant="outline" className="text-[11px]">
            {doc.width}×{doc.height} · v{doc.version}
          </Badge>
          <Badge variant="secondary" className="text-[11px]">
            Readability Estimate: {heuristic.readabilityScore}/100 ({heuristic.contrastGrade})
          </Badge>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" disabled={history.past.length === 0} onClick={() => setHistory((h) => undoGraphics(h))}>
            <Undo2 className="h-3.5 w-3.5 mr-1" /> Undo
          </Button>
          <Button variant="outline" size="sm" disabled={history.future.length === 0} onClick={() => setHistory((h) => redoGraphics(h))}>
            <Redo2 className="h-3.5 w-3.5 mr-1" /> Redo
          </Button>
          <Button variant="outline" size="sm" onClick={() => setMobilePreview((m) => !m)}>
            {mobilePreview ? <Monitor className="h-3.5 w-3.5 mr-1" /> : <Smartphone className="h-3.5 w-3.5 mr-1" />}
            {mobilePreview ? "Desktop Size" : "Mobile Feed Preview"}
          </Button>
          <Button size="sm" disabled={exporting} onClick={() => void handleExport("image/png")}>
            <Download className="h-3.5 w-3.5 mr-1" /> PNG
          </Button>
          <Button size="sm" variant="secondary" disabled={exporting} onClick={() => void handleExport("image/jpeg")}>
            <Download className="h-3.5 w-3.5 mr-1" /> JPG
          </Button>
          <Button size="sm" variant="outline" disabled={exporting} onClick={() => void handleExport("image/webp")}>
            WebP
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Language, Size Preset & Layer Stack */}
        <Card className="lg:col-span-3 p-3 space-y-4 border-border/60">
          <div className="space-y-2">
            <Label className="text-xs font-semibold">Language & Unicode Typography</Label>
            <div className="grid grid-cols-3 gap-1.5">
              {(["en", "te", "hi"] as const).map((lang) => (
                <Button
                  key={lang}
                  size="sm"
                  variant={doc.language === lang ? "default" : "outline"}
                  onClick={() => applyLanguageTemplate(lang)}
                >
                  {lang === "te" ? "తెలుగు" : lang === "hi" ? "हिन्दी" : "English"}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Canvas Dimensions</Label>
            <CreatorFlowSelect
              value={doc.presetId}
              onValueChange={(id) => {
                const p = CANVAS_SIZE_PRESETS.find((x) => x.id === id);
                if (!p) return;
                commit({ ...doc, presetId: p.id, width: p.width, height: p.height, version: doc.version + 1 });
              }}
              options={CANVAS_SIZE_PRESETS.slice(0, 4).map((p) => ({ value: p.id, label: p.label }))}
            />
          </div>

          <div className="space-y-2 border-t border-border/50 pt-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold flex items-center gap-1.5">
                <Layers className="h-3.5 w-3.5 text-primary" /> Layers ({activeSlide.layers.length})
              </span>
              <Button
                size="sm"
                variant="outline"
                className="h-7 text-xs"
                onClick={() => commit(addTextLayerToSlide(doc, 0, "NEW CALLOUT"))}
              >
                <Plus className="h-3 w-3 mr-1" /> Text
              </Button>
            </div>
            <div className="space-y-1">
              {activeSlide.layers.map((layer: CompositionLayer) => (
                <div
                  key={layer.id}
                  onClick={() => setSelectedLayerId(layer.id)}
                  className={`flex items-center justify-between rounded-md px-2.5 py-1.5 text-xs cursor-pointer border ${
                    selectedLayerId === layer.id
                      ? "border-primary bg-primary/10 font-medium"
                      : "border-border/40 hover:border-border"
                  }`}
                >
                  <span className="truncate">{layer.name}</span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        commit(updateLayerInSlide(doc, 0, layer.id, { visible: !layer.visible }));
                      }}
                      className="p-0.5 text-muted-foreground hover:text-foreground"
                    >
                      {layer.visible ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
                    </button>
                    {layer.kind !== "background" && (
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          commit(removeLayerFromSlide(doc, 0, layer.id));
                        }}
                        className="p-0.5 text-muted-foreground hover:text-destructive"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </Card>

        {/* Center: Live Scalable Canvas + Honest Estimate Disclaimer */}
        <Card className="lg:col-span-6 p-4 flex flex-col items-center justify-center gap-3 border-border/60 bg-background/60">
          <div
            className={`w-full overflow-hidden rounded-xl border border-border/60 shadow-lg transition-all ${
              mobilePreview ? "max-w-[320px]" : "max-w-[720px]"
            }`}
          >
            <div
              className="w-full [&>svg]:w-full [&>svg]:h-auto block"
              dangerouslySetInnerHTML={{ __html: svgMarkup }}
            />
          </div>

          <div className="w-full rounded-lg border border-border/60 bg-muted/30 px-3 py-2 text-[11px] text-muted-foreground flex items-start gap-2">
            <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <div>
              <span className="font-medium text-foreground">{heuristic.disclaimer}</span>
              {heuristic.notes.length > 0 && <div className="mt-0.5">{heuristic.notes.join(" · ")}</div>}
            </div>
          </div>
        </Card>

        {/* Right: Selected Layer Inspector */}
        <Card className="lg:col-span-3 p-3 space-y-3 border-border/60">
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <Sliders className="h-3.5 w-3.5 text-primary" /> Layer Inspector
          </div>

          {!selectedLayer ? (
            <p className="text-xs text-muted-foreground">Select a layer from the left stack to edit.</p>
          ) : selectedLayer.kind === "text" ? (
            <div className="space-y-2.5">
              <div>
                <Label className="text-xs flex items-center gap-1">
                  <Type className="h-3 w-3" /> Text Content
                </Label>
                <Input
                  className="mt-1 text-xs"
                  value={(selectedLayer as TextLayer).text}
                  onChange={(e) => commit(updateLayerInSlide(doc, 0, selectedLayer.id, { text: e.target.value }))}
                />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">Size ({(selectedLayer as TextLayer).fontSizePx}px)</Label>
                  <Input
                    type="number"
                    min={16}
                    max={220}
                    className="mt-1 h-8 text-xs"
                    value={(selectedLayer as TextLayer).fontSizePx}
                    onChange={(e) =>
                      commit(updateLayerInSlide(doc, 0, selectedLayer.id, { fontSizePx: Number(e.target.value) || 48 }))
                    }
                  />
                </div>
                <div>
                  <Label className="text-xs">Text Color</Label>
                  <Input
                    type="color"
                    className="mt-1 h-8 p-1"
                    value={(selectedLayer as TextLayer).color}
                    onChange={(e) => commit(updateLayerInSlide(doc, 0, selectedLayer.id, { color: e.target.value }))}
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">X Pos ({selectedLayer.xPct}%)</Label>
                  <input
                    type="range"
                    min={10}
                    max={90}
                    value={selectedLayer.xPct}
                    onChange={(e) => commit(updateLayerInSlide(doc, 0, selectedLayer.id, { xPct: Number(e.target.value) }))}
                    className="w-full accent-primary mt-1.5"
                  />
                </div>
                <div>
                  <Label className="text-xs">Y Pos ({selectedLayer.yPct}%)</Label>
                  <input
                    type="range"
                    min={10}
                    max={90}
                    value={selectedLayer.yPct}
                    onChange={(e) => commit(updateLayerInSlide(doc, 0, selectedLayer.id, { yPct: Number(e.target.value) }))}
                    className="w-full accent-primary mt-1.5"
                  />
                </div>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">Outline Width</Label>
                  <Input
                    type="number"
                    min={0}
                    max={14}
                    className="mt-1 h-8 text-xs"
                    value={(selectedLayer as TextLayer).outlineWidthPx ?? 0}
                    onChange={(e) =>
                      commit(updateLayerInSlide(doc, 0, selectedLayer.id, { outlineWidthPx: Number(e.target.value) }))
                    }
                  />
                </div>
                <div>
                  <Label className="text-xs">Align</Label>
                  <CreatorFlowSelect
                    value={(selectedLayer as TextLayer).align}
                    onValueChange={(v) =>
                      commit(updateLayerInSlide(doc, 0, selectedLayer.id, { align: v as TextLayer["align"] }))
                    }
                    options={[
                      { value: "left", label: "Left" },
                      { value: "center", label: "Center" },
                      { value: "right", label: "Right" },
                    ]}
                  />
                </div>
              </div>
            </div>
          ) : selectedLayer.kind === "background" ? (
            <div className="space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <Label className="text-xs">Start Color</Label>
                  <Input
                    type="color"
                    className="mt-1 h-8 p-1"
                    value={(selectedLayer as BackgroundLayer).colorStart}
                    onChange={(e) =>
                      commit(updateLayerInSlide(doc, 0, selectedLayer.id, { colorStart: e.target.value }))
                    }
                  />
                </div>
                <div>
                  <Label className="text-xs">Gradient End</Label>
                  <Input
                    type="color"
                    className="mt-1 h-8 p-1"
                    value={(selectedLayer as BackgroundLayer).colorEnd}
                    onChange={(e) =>
                      commit(updateLayerInSlide(doc, 0, selectedLayer.id, { colorEnd: e.target.value }))
                    }
                  />
                </div>
              </div>
            </div>
          ) : (
            <div className="space-y-2">
              <Label className="text-xs">Opacity ({Math.round(selectedLayer.opacity * 100)}%)</Label>
              <input
                type="range"
                min={0.1}
                max={1}
                step={0.05}
                value={selectedLayer.opacity}
                onChange={(e) => commit(updateLayerInSlide(doc, 0, selectedLayer.id, { opacity: Number(e.target.value) }))}
                className="w-full accent-primary"
              />
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
