import { useMemo, useState } from "react";
import { toast } from "sonner";
import JSZip from "jszip";
import { jsPDF } from "jspdf";
import {
  Undo2, Redo2, Plus, Copy, Trash2, Download, FileText, FileArchive,
  Layers, ChevronLeft, ChevronRight, Palette, Type,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CreatorFlowSelect } from "@/components/ui/creator-flow-select";
import {
  addSlideToCarousel,
  CANVAS_SIZE_PRESETS,
  createCarouselDocument,
  createGraphicsHistory,
  deleteSlideFromCarousel,
  duplicateSlideInCarousel,
  exportSlideToImageDataUrl,
  pushGraphicsHistory,
  redoGraphics,
  renderSlideToSvg,
  reorderSlides,
  undoGraphics,
  updateLayerInSlide,
  type BackgroundLayer,
  type GraphicsDocument,
  type GraphicsMode,
  type TextLayer,
} from "@/lib/production/flow-graphics";

export function CarouselV2Workspace() {
  const [history, setHistory] = useState(() =>
    createGraphicsHistory(
      createCarouselDocument({
        title: "5 AI Workflow Steps for Indian Creators",
        language: "en",
        presetId: "ig_square",
        primaryColor: "#7C3AED",
        accentColor: "#EC4899",
        brandName: "ProdXStore · CreatorFlowAI",
        slidesCopy: [
          { headline: "5 AI Workflow Habits", body: "Ship YouTube, Shorts & Carousels from one structured script." },
          { headline: "1. Lock Visual Master", body: "Generate scenes once, reuse for EN / TE / HI variants at INR 0 render cost." },
          { headline: "2. Mix Clean Audio", body: "Duck music smoothly under voiceover with -16 LUFS loudness normalization." },
          { headline: "3. Burn Native Subtitles", body: "Use Noto Sans Telugu, Devanagari & Sans presets without broken glyphs." },
          { headline: "4. Export Everywhere", body: "One-click PNG slides, multi-page PDF carousel, and 1080p MP4 masters." },
        ],
      }),
    ),
  );

  const doc = history.present;
  const activeSlide = doc.slides[doc.activeSlideIndex] ?? doc.slides[0];
  const [exporting, setExporting] = useState(false);

  const headlineLayer = useMemo(
    () => activeSlide.layers.find((l): l is TextLayer => l.kind === "text" && l.id.startsWith("h_")) ?? null,
    [activeSlide],
  );
  const bodyLayer = useMemo(
    () => activeSlide.layers.find((l): l is TextLayer => l.kind === "text" && l.id.startsWith("b_")) ?? null,
    [activeSlide],
  );
  const bgLayer = useMemo(
    () => activeSlide.layers.find((l): l is BackgroundLayer => l.kind === "background") ?? null,
    [activeSlide],
  );

  const svgMarkup = useMemo(() => renderSlideToSvg(doc, doc.activeSlideIndex), [doc]);

  function commit(next: GraphicsDocument) {
    setHistory((h) => pushGraphicsHistory(h, next));
  }

  function switchLanguageSample(lang: "en" | "te" | "hi") {
    const slidesCopy =
      lang === "te"
        ? [
            { headline: "క్రియేటర్ల కోసం 5 AI అలవాట్లు", body: "ఒకే స్క్రిప్ట్‌తో YouTube, Shorts & Carousel రూపొందించండి." },
            { headline: "1. రా విజువల్ మాస్టర్", body: "ఒకసారి వీడియో సిద్ధం చేసి తెలుగు, హిందీ, ఇంగ్లీష్‌లో వాడండి." },
            { headline: "2. స్పష్టమైన ఆడియో మిక్స్", body: "వాయిస్ ఓవర్ క్రింద మ్యూజిక్ ఆటోమేటిక్‌గా తగ్గేలా చేయండి." },
            { headline: "3. తెలుగు సబ్‌టైటిల్స్", body: "Noto Sans Telugu ఫాంట్‌తో అందమైన క్యాప్షన్లు." },
            { headline: "4. PDF & PNG ఎగుమతి", body: "Instagram మరియు LinkedIn కోసం వెంటనే డౌన్‌లోడ్ చేయండి." },
          ]
        : lang === "hi"
          ? [
              { headline: "क्रिएटर्स के लिए 5 AI वर्कफ़्लो", body: "एक ही स्क्रिप्ट से YouTube, Reels और कैरोसेल बनाएं।" },
              { headline: "1. रॉ विज़ुअल मास्टर", body: "एक बार वीडियो बनाएं और हिन्दी, तेलुगु, इंग्लिश में एक्सपोर्ट करें।" },
              { headline: "2. क्लियर ऑडियो मिक्स", body: "वॉइसओवर के साथ म्यूज़िक डकिंग और लाउडनेस कंट्रोल।" },
              { headline: "3. हिन्दी सबटायटल्स", body: "Noto Sans Devanagari फ़ॉन्ट में सटीक कैप्शन।" },
              { headline: "4. PDF और PNG एक्सपोर्ट", body: "Instagram और LinkedIn के लिए तुरंत डाउनलोड करें।" },
            ]
          : [
              { headline: "5 AI Workflow Habits", body: "Ship YouTube, Shorts & Carousels from one structured script." },
              { headline: "1. Lock Visual Master", body: "Generate scenes once, reuse for EN / TE / HI variants." },
              { headline: "2. Mix Clean Audio", body: "Duck music smoothly under voiceover with loudness normalization." },
              { headline: "3. Burn Native Subtitles", body: "Use Noto Sans Telugu, Devanagari & Sans presets." },
              { headline: "4. Export Everywhere", body: "One-click PNG slides and multi-page PDF carousels." },
            ];

    commit(
      createCarouselDocument({
        title: doc.projectTitle,
        language: lang,
        presetId: doc.presetId,
        primaryColor: doc.brandPrimaryColor,
        accentColor: doc.brandAccentColor,
        slidesCopy,
      }),
    );
  }

  async function exportCurrentSlide(format: "image/png" | "image/jpeg") {
    setExporting(true);
    try {
      const dataUrl = await exportSlideToImageDataUrl(doc, doc.activeSlideIndex, format, 0.94);
      const ext = format === "image/png" ? "png" : "jpg";
      const a = document.createElement("a");
      a.href = dataUrl;
      a.download = `slide-${doc.activeSlideIndex + 1}-${doc.language}.${ext}`;
      a.click();
      toast.success(`Exported Slide ${doc.activeSlideIndex + 1} (${ext.toUpperCase()})`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setExporting(false);
    }
  }

  async function exportAllPdf() {
    setExporting(true);
    try {
      const orientation = doc.width >= doc.height ? "landscape" : "portrait";
      const pdf = new jsPDF({
        orientation,
        unit: "px",
        format: [doc.width, doc.height],
      });
      for (let i = 0; i < doc.slides.length; i++) {
        const pngData = await exportSlideToImageDataUrl(doc, i, "image/png", 0.94);
        if (i > 0) pdf.addPage([doc.width, doc.height], orientation);
        pdf.addImage(pngData, "PNG", 0, 0, doc.width, doc.height);
      }
      pdf.save(`${doc.projectTitle.toLowerCase().replace(/[^a-z0-9]+/g, "-") || "creatorflow-carousel"}-${doc.language}.pdf`);
      toast.success(`Exported ${doc.slides.length}-page Carousel PDF`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setExporting(false);
    }
  }

  async function exportAllZip() {
    setExporting(true);
    try {
      const zip = new JSZip();
      for (let i = 0; i < doc.slides.length; i++) {
        const pngData = await exportSlideToImageDataUrl(doc, i, "image/png", 0.94);
        const base64 = pngData.split(",")[1];
        zip.file(`slide-${String(i + 1).padStart(2, "0")}.png`, base64, { base64: true });
      }
      const blob = await zip.generateAsync({ type: "blob" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `carousel-${doc.slides.length}slides-${doc.language}.zip`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success(`Exported ZIP with ${doc.slides.length} PNG slides`);
    } catch (err) {
      toast.error((err as Error).message);
    } finally {
      setExporting(false);
    }
  }

  return (
    <div className="space-y-4">
      {/* Top Toolbar */}
      <Card className="p-3 flex flex-wrap items-center justify-between gap-3 border-border/60">
        <div className="flex flex-wrap items-center gap-2">
          <Layers className="h-4 w-4 text-primary" />
          <span className="font-semibold text-sm">FlowCarousel Multi-Slide Studio</span>
          <Badge variant="outline" className="text-[11px]">
            {doc.width}×{doc.height} · Slide {doc.activeSlideIndex + 1}/{doc.slides.length}
          </Badge>
          <div className="flex items-center gap-1 ml-2">
            {(["carousel", "social_post", "story", "reel_cover"] as GraphicsMode[]).map((m) => (
              <Button
                key={m}
                size="sm"
                variant={doc.mode === m ? "default" : "ghost"}
                className="h-7 text-xs capitalize"
                onClick={() => commit({ ...doc, mode: m, version: doc.version + 1 })}
              >
                {m.replace("_", " ")}
              </Button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" disabled={history.past.length === 0} onClick={() => setHistory((h) => undoGraphics(h))}>
            <Undo2 className="h-3.5 w-3.5 mr-1" /> Undo
          </Button>
          <Button variant="outline" size="sm" disabled={history.future.length === 0} onClick={() => setHistory((h) => redoGraphics(h))}>
            <Redo2 className="h-3.5 w-3.5 mr-1" /> Redo
          </Button>
          <Button size="sm" variant="outline" disabled={exporting} onClick={() => void exportCurrentSlide("image/png")}>
            <Download className="h-3.5 w-3.5 mr-1" /> PNG
          </Button>
          <Button size="sm" variant="outline" disabled={exporting} onClick={() => void exportAllZip()}>
            <FileArchive className="h-3.5 w-3.5 mr-1" /> ZIP ({doc.slides.length})
          </Button>
          <Button size="sm" disabled={exporting} onClick={() => void exportAllPdf()}>
            <FileText className="h-3.5 w-3.5 mr-1" /> Export PDF
          </Button>
        </div>
      </Card>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Language, Platform Size & Brand Kit */}
        <Card className="lg:col-span-3 p-3 space-y-4 border-border/60">
          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Language Sample & Script</Label>
            <div className="grid grid-cols-3 gap-1.5">
              {(["en", "te", "hi"] as const).map((lang) => (
                <Button
                  key={lang}
                  size="sm"
                  variant={doc.language === lang ? "default" : "outline"}
                  onClick={() => switchLanguageSample(lang)}
                >
                  {lang === "te" ? "తెలుగు" : lang === "hi" ? "हिन्दी" : "English"}
                </Button>
              ))}
            </div>
          </div>

          <div className="space-y-1.5">
            <Label className="text-xs font-semibold">Platform Canvas Preset</Label>
            <CreatorFlowSelect
              value={doc.presetId}
              onValueChange={(id) => {
                const p = CANVAS_SIZE_PRESETS.find((x) => x.id === id);
                if (!p) return;
                commit({ ...doc, presetId: p.id, width: p.width, height: p.height, version: doc.version + 1 });
              }}
              options={CANVAS_SIZE_PRESETS.map((p) => ({ value: p.id, label: p.label }))}
            />
          </div>

          <div className="space-y-2 border-t border-border/50 pt-3">
            <Label className="text-xs font-semibold flex items-center gap-1.5">
              <Palette className="h-3.5 w-3.5 text-primary" /> Brand Kit Colors
            </Label>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <Label className="text-[11px] text-muted-foreground">Primary</Label>
                <Input
                  type="color"
                  className="h-8 p-1 mt-1"
                  value={bgLayer?.colorEnd ?? doc.brandPrimaryColor}
                  onChange={(e) => {
                    if (!bgLayer) return;
                    commit(updateLayerInSlide(doc, doc.activeSlideIndex, bgLayer.id, { colorEnd: e.target.value }));
                  }}
                />
              </div>
              <div>
                <Label className="text-[11px] text-muted-foreground">Accent</Label>
                <Input
                  type="color"
                  className="h-8 p-1 mt-1"
                  value={doc.brandAccentColor}
                  onChange={(e) => commit({ ...doc, brandAccentColor: e.target.value })}
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Center: Live Slide Preview + Slide Navigator Strip */}
        <Card className="lg:col-span-6 p-4 space-y-4 border-border/60 bg-background/60">
          <div className="mx-auto max-w-[520px] rounded-xl overflow-hidden border border-border/60 shadow-lg">
            <div
              className="w-full [&>svg]:w-full [&>svg]:h-auto block"
              dangerouslySetInnerHTML={{ __html: svgMarkup }}
            />
          </div>

          {/* Slide Navigator Strip */}
          <div className="space-y-2 border-t border-border/50 pt-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Button size="sm" variant="outline" onClick={() => commit(addSlideToCarousel(doc))}>
                  <Plus className="h-3.5 w-3.5 mr-1" /> Add Slide
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => commit(duplicateSlideInCarousel(doc, doc.activeSlideIndex))}
                >
                  <Copy className="h-3.5 w-3.5 mr-1" /> Duplicate
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={doc.slides.length <= 1}
                  onClick={() => commit(deleteSlideFromCarousel(doc, doc.activeSlideIndex))}
                >
                  <Trash2 className="h-3.5 w-3.5 text-destructive" />
                </Button>
              </div>
              <div className="flex items-center gap-1">
                <Button
                  size="icon"
                  variant="outline"
                  className="h-7 w-7"
                  disabled={doc.activeSlideIndex === 0}
                  onClick={() => commit(reorderSlides(doc, doc.activeSlideIndex, doc.activeSlideIndex - 1))}
                  title="Move slide left"
                >
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                <Button
                  size="icon"
                  variant="outline"
                  className="h-7 w-7"
                  disabled={doc.activeSlideIndex >= doc.slides.length - 1}
                  onClick={() => commit(reorderSlides(doc, doc.activeSlideIndex, doc.activeSlideIndex + 1))}
                  title="Move slide right"
                >
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>

            <div className="flex gap-2 overflow-x-auto pb-1">
              {doc.slides.map((s, idx) => (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => setHistory((h) => ({ ...h, present: { ...h.present, activeSlideIndex: idx } }))}
                  className={`shrink-0 rounded-lg border px-3 py-2 text-xs text-left transition-all ${
                    idx === doc.activeSlideIndex
                      ? "border-primary bg-primary/15 font-semibold"
                      : "border-border/50 bg-card hover:border-border"
                  }`}
                >
                  <div>Slide {idx + 1}</div>
                  <div className="text-[10px] text-muted-foreground max-w-[96px] truncate">{s.title}</div>
                </button>
              ))}
            </div>
          </div>
        </Card>

        {/* Right: Active Slide Typography Inspector */}
        <Card className="lg:col-span-3 p-3 space-y-3 border-border/60">
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <Type className="h-3.5 w-3.5 text-primary" /> Slide Copy & Typography
          </div>
          {headlineLayer && (
            <div className="space-y-1.5">
              <Label className="text-xs">Headline</Label>
              <Input
                className="text-xs"
                value={headlineLayer.text}
                onChange={(e) =>
                  commit(updateLayerInSlide(doc, doc.activeSlideIndex, headlineLayer.id, { text: e.target.value }))
                }
              />
              <Label className="text-[11px] text-muted-foreground">Headline Size ({headlineLayer.fontSizePx}px)</Label>
              <input
                type="range"
                min={32}
                max={140}
                value={headlineLayer.fontSizePx}
                onChange={(e) =>
                  commit(
                    updateLayerInSlide(doc, doc.activeSlideIndex, headlineLayer.id, {
                      fontSizePx: Number(e.target.value),
                    }),
                  )
                }
                className="w-full accent-primary"
              />
            </div>
          )}
          {bodyLayer && (
            <div className="space-y-1.5 border-t border-border/50 pt-3">
              <Label className="text-xs">Supporting Body Copy</Label>
              <textarea
                rows={4}
                className="w-full rounded-md border border-input bg-background px-2.5 py-2 text-xs"
                value={bodyLayer.text}
                onChange={(e) =>
                  commit(updateLayerInSlide(doc, doc.activeSlideIndex, bodyLayer.id, { text: e.target.value }))
                }
              />
            </div>
          )}
        </Card>
      </div>
    </div>
  );
}
