import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import {
  Type, Upload, Download, Scissors, Merge, AlertTriangle, CheckCircle2,
  ArrowLeft, Search, Sparkles, Info,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { CreatorFlowSelect } from "@/components/ui/creator-flow-select";
import {
  buildCuesFromPlainText,
  checkAutomatedSttAvailability,
  defaultSubtitleStyleForLanguage,
  exportAss,
  exportSrt,
  exportVtt,
  fixOverlaps,
  formatSrtTimestamp,
  mergeWithNextCue,
  parseSrtOrVtt,
  splitSubtitleCue,
  validateSubtitleCues,
  type SubtitleCue,
  type SubtitleLanguage,
  type SubtitleStyleConfig,
} from "@/lib/production/flow-subtitle";

export const Route = createFileRoute("/_authenticated/subtitles")({
  head: () => ({
    meta: [
      { title: "Subtitle Studio — CreatorFlowAI" },
      { name: "description", content: "Multilingual SRT, VTT, ASS caption editor & burn-in style composer." },
    ],
  }),
  component: SubtitlesStudioPage,
});

const SAMPLE_TRACKS: Record<SubtitleLanguage, SubtitleCue[]> = {
  te: buildCuesFromPlainText(
    "ఒకే రా విజువల్ మాస్టర్‌తో తెలుగులో క్యాప్షన్లు రూపొందించండి.\nవీడియో సీన్లు తిరిగి రెండర్ చేయాల్సిన అవసరం లేదు.\nసులభంగా SRT, VTT మరియు బర్న్-ఇన్ ఎగుమతి చేయండి.",
    9000,
  ),
  hi: buildCuesFromPlainText(
    "एक ही रॉ विज़ुअल मास्टर से हिन्दी सबटाइटल्स बनाएं।\nवीडियो सीन दोबारा रेंडर करने की ज़रूरत नहीं है।\nआसानी से SRT, VTT और बर्न-इन वीडियो एक्सपोर्ट करें।",
    9000,
  ),
  en: buildCuesFromPlainText(
    "Create clean English captions synced to your Raw Visual Master.\nNever pay to regenerate scenes just to switch languages.\nExport crisp SRT, VTT, ASS, or burn subtitles straight into MP4.",
    9000,
  ),
};

function SubtitlesStudioPage() {
  const [activeLang, setActiveLang] = useState<SubtitleLanguage>("te");
  const [tracks, setTracks] = useState<Record<SubtitleLanguage, SubtitleCue[]>>(SAMPLE_TRACKS);
  const [style, setStyle] = useState<SubtitleStyleConfig>(() => defaultSubtitleStyleForLanguage("te"));
  const [searchTerm, setSearchTerm] = useState("");
  const [previewTimeMs, setPreviewTimeMs] = useState(1200);

  const cues = tracks[activeLang];
  const sttStatus = useMemo(() => checkAutomatedSttAvailability(false), []);
  const validation = useMemo(() => validateSubtitleCues(cues), [cues]);

  const filteredCues = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    if (!q) return cues;
    return cues.filter((c) => c.text.toLowerCase().includes(q));
  }, [cues, searchTerm]);

  const activeCue = useMemo(
    () => cues.find((c) => previewTimeMs >= c.startMs && previewTimeMs <= c.endMs) ?? cues[0] ?? null,
    [cues, previewTimeMs],
  );

  function setActiveCues(next: SubtitleCue[]) {
    setTracks((prev) => ({ ...prev, [activeLang]: next }));
  }

  function handleLanguageSwitch(lang: SubtitleLanguage) {
    setActiveLang(lang);
    setStyle(defaultSubtitleStyleForLanguage(lang));
  }

  async function handleFileImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const content = await file.text();
    try {
      const parsed = parseSrtOrVtt(content);
      if (parsed.length === 0) throw new Error("No valid SRT/VTT cues found in file.");
      setActiveCues(parsed);
      toast.success(`Imported ${parsed.length} cues into ${activeLang.toUpperCase()} track`);
    } catch (err) {
      toast.error((err as Error).message);
    }
  }

  function downloadSubtitleFile(kind: "srt" | "vtt" | "ass") {
    const payload =
      kind === "srt"
        ? exportSrt(cues, style.uppercase)
        : kind === "vtt"
          ? exportVtt(cues, style.uppercase)
          : exportAss(cues, style, { width: 1280, height: 720 });
    const blob = new Blob([payload], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `creatorflow-subtitles-${activeLang}.${kind}`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported ${kind.toUpperCase()} (${activeLang.toUpperCase()}, Unicode preserved)`);
  }

  return (
    <div className="p-4 md:p-6 max-w-[1550px] mx-auto space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <Button asChild variant="ghost" size="icon">
            <Link to="/timeline">
              <ArrowLeft className="h-4 w-4" />
            </Link>
          </Button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-bold tracking-tight flex items-center gap-2">
                <Type className="h-5 w-5 text-primary" /> Subtitle Studio
              </h1>
              <Badge variant="outline" className="text-[11px]">FlowSubtitle · SRT / VTT / ASS</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Independent Telugu, Hindi &amp; English cue tracks · Overlap validation · Burn-in styling preview
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <label className="inline-flex items-center gap-1.5 rounded-md border border-input bg-background px-3 py-1.5 text-xs font-medium cursor-pointer hover:bg-muted/50">
            <Upload className="h-3.5 w-3.5" /> Import SRT / VTT
            <input type="file" accept=".srt,.vtt,.txt" className="hidden" onChange={handleFileImport} />
          </label>
          <Button size="sm" variant="outline" onClick={() => downloadSubtitleFile("srt")}>
            <Download className="h-3.5 w-3.5 mr-1" /> SRT
          </Button>
          <Button size="sm" variant="outline" onClick={() => downloadSubtitleFile("vtt")}>
            <Download className="h-3.5 w-3.5 mr-1" /> VTT
          </Button>
          <Button size="sm" onClick={() => downloadSubtitleFile("ass")}>
            <Download className="h-3.5 w-3.5 mr-1" /> ASS (Burn-In)
          </Button>
        </div>
      </div>

      {/* Honest STT Status Banner */}
      {!sttStatus.available && (
        <Card className="px-3.5 py-2.5 border-amber-500/30 bg-amber-500/5 text-xs flex items-center gap-2 text-muted-foreground">
          <Info className="h-4 w-4 text-amber-500 shrink-0" />
          <span>{sttStatus.reason} Word-level karaoke timestamps require verified STT input and are not fabricated automatically.</span>
        </Card>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
        {/* Left: Independent EN/TE/HI Track & Cue Editor */}
        <Card className="lg:col-span-5 p-3 space-y-3 border-border/60">
          <div className="flex items-center justify-between gap-2">
            <div className="flex gap-1">
              {(["te", "hi", "en"] as const).map((lang) => (
                <Button
                  key={lang}
                  size="sm"
                  variant={activeLang === lang ? "default" : "outline"}
                  onClick={() => handleLanguageSwitch(lang)}
                >
                  {lang === "te" ? "తెలుగు" : lang === "hi" ? "हिन्दी" : "English"}
                </Button>
              ))}
            </div>
            <div className="flex items-center gap-1.5 text-xs">
              {validation.valid ? (
                <Badge className="bg-emerald-500/15 text-emerald-500 border-emerald-500/30">
                  <CheckCircle2 className="h-3 w-3 mr-1" /> Valid ({cues.length})
                </Badge>
              ) : (
                <Button
                  size="sm"
                  variant="destructive"
                  className="h-7 text-xs"
                  onClick={() => {
                    setActiveCues(fixOverlaps(cues));
                    toast.success("Fixed overlapping timestamps cleanly");
                  }}
                >
                  <AlertTriangle className="h-3 w-3 mr-1" /> Fix {validation.issues.length} Issues
                </Button>
              )}
            </div>
          </div>

          <div className="relative">
            <Search className="h-3.5 w-3.5 absolute left-2.5 top-2.5 text-muted-foreground" />
            <Input
              className="pl-8 h-8 text-xs"
              placeholder="Find text across active subtitle track..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>

          <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
            {filteredCues.map((c) => (
              <div key={c.id} className="rounded-lg border border-border/60 p-2.5 space-y-2 bg-card/60">
                <div className="flex items-center justify-between gap-2 text-[11px] font-mono text-muted-foreground">
                  <span>
                    #{c.index} · {formatSrtTimestamp(c.startMs)} → {formatSrtTimestamp(c.endMs)}
                  </span>
                  <div className="flex items-center gap-1">
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6"
                      title="Split cue"
                      onClick={() => {
                        try {
                          setActiveCues(splitSubtitleCue(cues, c.id));
                        } catch (err) {
                          toast.error((err as Error).message);
                        }
                      }}
                    >
                      <Scissors className="h-3 w-3" />
                    </Button>
                    <Button
                      size="icon"
                      variant="ghost"
                      className="h-6 w-6"
                      title="Merge with next cue"
                      onClick={() => setActiveCues(mergeWithNextCue(cues, c.id))}
                    >
                      <Merge className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
                <textarea
                  rows={2}
                  value={c.text}
                  onChange={(e) =>
                    setActiveCues(cues.map((x) => (x.id === c.id ? { ...x, text: e.target.value } : x)))
                  }
                  onFocus={() => setPreviewTimeMs(c.startMs + 50)}
                  className="w-full rounded border border-input bg-background px-2 py-1 text-xs"
                />
              </div>
            ))}
          </div>
        </Card>

        {/* Center: Subtitle Burn-In Style Preview */}
        <Card className="lg:col-span-4 p-4 flex flex-col justify-between gap-3 border-border/60">
          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <span>Caption Preview ({style.fontFamily})</span>
            <span className="font-mono">{formatSrtTimestamp(previewTimeMs)}</span>
          </div>

          <div className="relative aspect-video rounded-xl overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-950 border border-border/60 flex items-center justify-center p-6">
            {activeCue && (
              <div
                className={`absolute left-4 right-4 text-center px-3 py-1.5 rounded-lg ${
                  style.position === "top"
                    ? "top-4"
                    : style.position === "middle"
                      ? "top-1/2 -translate-y-1/2"
                      : "bottom-4"
                }`}
                style={{
                  color: style.primaryColor,
                  fontSize: `${Math.max(14, Math.round(style.fontSizePx * 0.68))}px`,
                  backgroundColor: `rgba(0,0,0,${style.backgroundOpacity})`,
                  fontWeight: 700,
                  textTransform: style.uppercase ? "uppercase" : "none",
                }}
              >
                {activeCue.text}
              </div>
            )}
          </div>

          <input
            type="range"
            min={0}
            max={9000}
            step={100}
            value={previewTimeMs}
            onChange={(e) => setPreviewTimeMs(Number(e.target.value))}
            className="w-full accent-primary"
          />
        </Card>

        {/* Right: Typography & Burn-In Styling */}
        <Card className="lg:col-span-3 p-3 space-y-3 border-border/60">
          <div className="flex items-center gap-1.5 text-xs font-semibold">
            <Sparkles className="h-3.5 w-3.5 text-primary" /> Burn-In Style Presets
          </div>

          <div>
            <Label className="text-xs">Script Font Family</Label>
            <Input
              className="mt-1 h-8 text-xs"
              value={style.fontFamily}
              onChange={(e) => setStyle((s) => ({ ...s, fontFamily: e.target.value }))}
            />
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">Size ({style.fontSizePx}px)</Label>
              <Input
                type="number"
                min={16}
                max={64}
                className="mt-1 h-8 text-xs"
                value={style.fontSizePx}
                onChange={(e) => setStyle((s) => ({ ...s, fontSizePx: Number(e.target.value) || 28 }))}
              />
            </div>
            <div>
              <Label className="text-xs">Position</Label>
              <CreatorFlowSelect
                value={style.position}
                onValueChange={(v) => setStyle((s) => ({ ...s, position: v as SubtitleStyleConfig["position"] }))}
                options={[
                  { value: "bottom", label: "Bottom" },
                  { value: "middle", label: "Middle" },
                  { value: "top", label: "Top" },
                ]}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div>
              <Label className="text-xs">Text Color</Label>
              <Input
                type="color"
                className="mt-1 h-8 p-1"
                value={style.primaryColor}
                onChange={(e) => setStyle((s) => ({ ...s, primaryColor: e.target.value }))}
              />
            </div>
            <div>
              <Label className="text-xs">Box Opacity ({Math.round(style.backgroundOpacity * 100)}%)</Label>
              <input
                type="range"
                min={0}
                max={1}
                step={0.05}
                value={style.backgroundOpacity}
                onChange={(e) => setStyle((s) => ({ ...s, backgroundOpacity: Number(e.target.value) }))}
                className="w-full accent-primary mt-2.5"
              />
            </div>
          </div>
        </Card>
      </div>
    </div>
  );
}
