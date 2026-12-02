import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useMemo, useRef, useState } from "react";
import { toast } from "sonner";
import {
  Mic2, Music2, Volume2, Play, Pause, Download, Plus, Trash2,
  Sliders, Sparkles, ArrowLeft, Info, VolumeX, Radio,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsList, TabsTrigger, TabsContent } from "@/components/ui/tabs";
import {
  buildSyntheticWavBytes,
  generateDeterministicPeaks,
  LOCAL_ROYALTY_FREE_SYNTH_LIBRARY,
  VOICE_LIBRARY_CATALOG,
  type AudioMixSettings,
  type AudioTrackItem,
} from "@/lib/production/flow-audio-client";

export const Route = createFileRoute("/_authenticated/audio-studio")({
  head: () => ({
    meta: [
      { title: "Voiceover & Audio Studio — CreatorFlowAI" },
      { name: "description", content: "Multilingual EN/TE/HI voiceover, local music mixing, ducking, and audio export." },
    ],
  }),
  component: AudioStudioPage,
});

function AudioStudioPage() {
  const [tab, setTab] = useState<"voiceover" | "music" | "sfx" | "mix">("voiceover");
  const [langFilter, setLangFilter] = useState<"all" | "en" | "te" | "hi">("all");
  const [selectedVoiceId, setSelectedVoiceId] = useState<string>(VOICE_LIBRARY_CATALOG[0].id);
  const [scriptText, setScriptText] = useState(
    "ఒకే రా విజువల్ మాస్టర్‌తో తెలుగు, హిందీ, ఇంగ్లీష్ ఆడియో మరియు సబ్‌టైటిల్స్ రూపొందించండి.",
  );
  const [speed, setSpeed] = useState(1.0);
  const [pitch, setPitch] = useState(1.0);
  const [mixSettings, setMixSettings] = useState<AudioMixSettings>({
    normalizeLoudness: true,
    targetLufs: -16,
    duckAmountDb: -10,
    exportFormat: "wav",
  });
  const [tracks, setTracks] = useState<AudioTrackItem[]>(() => [
    {
      id: "trk_vo_1",
      trackKind: "voiceover",
      title: "Narration Stem (TE/EN Synth Preview)",
      language: "te",
      startMs: 200,
      durationMs: 4200,
      trimStartMs: 0,
      trimEndMs: 4200,
      volume: 1,
      fadeInMs: 50,
      fadeOutMs: 120,
      duckUnderSpeech: false,
      muted: false,
      solo: false,
      waveformPeaks: generateDeterministicPeaks("vo_1"),
    },
    {
      id: "trk_bgm_1",
      trackKind: "music",
      title: "Soft Ambient Pad (Lo-Fi Focus)",
      startMs: 0,
      durationMs: 6000,
      trimStartMs: 0,
      trimEndMs: 6000,
      volume: 0.35,
      fadeInMs: 400,
      fadeOutMs: 700,
      duckUnderSpeech: true,
      muted: false,
      solo: false,
      waveformPeaks: generateDeterministicPeaks("bgm_1"),
    },
  ]);
  const [selectedTrackId, setSelectedTrackId] = useState<string>("trk_vo_1");
  const [playingId, setPlayingId] = useState<string | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);

  const selectedVoice = useMemo(
    () => VOICE_LIBRARY_CATALOG.find((v) => v.id === selectedVoiceId) ?? VOICE_LIBRARY_CATALOG[0],
    [selectedVoiceId],
  );
  const filteredVoices = useMemo(
    () => VOICE_LIBRARY_CATALOG.filter((v) => langFilter === "all" || v.language === langFilter),
    [langFilter],
  );
  const selectedTrack = useMemo(
    () => tracks.find((t) => t.id === selectedTrackId) ?? null,
    [tracks, selectedTrackId],
  );

  useEffect(() => {
    return () => {
      audioRef.current?.pause();
      if ("speechSynthesis" in window) window.speechSynthesis.cancel();
    };
  }, []);

  function previewBrowserSpeech() {
    if (!("speechSynthesis" in window)) {
      return toast.error("Browser speechSynthesis API is unavailable in this runtime");
    }
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(scriptText);
    utter.lang = selectedVoice.language === "te" ? "te-IN" : selectedVoice.language === "hi" ? "hi-IN" : "en-IN";
    utter.rate = speed;
    utter.pitch = pitch;
    window.speechSynthesis.speak(utter);
    toast.success(`Playing local browser preview (${selectedVoice.language.toUpperCase()}) — ₹0 spend`);
  }

  function playSynthStem(trackId: string, frequenciesHz: number[], durationSec: number) {
    if (playingId === trackId) {
      audioRef.current?.pause();
      setPlayingId(null);
      return;
    }
    const wav = buildSyntheticWavBytes({ frequenciesHz, durationSec: Math.min(4, durationSec) });
    const blob = new Blob([wav], { type: "audio/wav" });
    const url = URL.createObjectURL(blob);
    audioRef.current?.pause();
    const el = new Audio(url);
    audioRef.current = el;
    el.onended = () => {
      setPlayingId(null);
      URL.revokeObjectURL(url);
    };
    setPlayingId(trackId);
    void el.play().catch((err) => toast.error((err as Error).message));
  }

  function addPresetToTimeline(presetId: string) {
    const preset = LOCAL_ROYALTY_FREE_SYNTH_LIBRARY.find((p) => p.id === presetId);
    if (!preset) return;
    const durMs = Math.round(preset.defaultDurationSec * 1000);
    const next: AudioTrackItem = {
      id: `trk_${Date.now()}`,
      trackKind: preset.kind,
      title: preset.label,
      startMs: preset.kind === "sfx" ? 1200 : 0,
      durationMs: durMs,
      trimStartMs: 0,
      trimEndMs: durMs,
      volume: preset.kind === "music" ? 0.35 : 0.75,
      fadeInMs: preset.kind === "music" ? 400 : 20,
      fadeOutMs: preset.kind === "music" ? 600 : 50,
      duckUnderSpeech: preset.kind === "music",
      muted: false,
      solo: false,
      waveformPeaks: generateDeterministicPeaks(preset.id + Date.now()),
    };
    setTracks((prev) => [...prev, next]);
    setSelectedTrackId(next.id);
    toast.success(`Added ${preset.label} to audio mix`);
  }

  function downloadLocalMixWav() {
    const totalDur = Math.max(2, ...tracks.filter((t) => !t.muted).map((t) => (t.startMs + t.durationMs) / 1000));
    const freqs = tracks
      .filter((t) => !t.muted)
      .map((t) => (t.trackKind === "voiceover" ? 330 : t.trackKind === "music" ? 220 : 587));
    const wav = buildSyntheticWavBytes({
      frequenciesHz: freqs.length > 0 ? freqs : [220, 330],
      durationSec: Math.min(12, totalDur),
      amplitude: 0.28,
      fadeInSec: 0.2,
      fadeOutSec: 0.4,
    });
    const blob = new Blob([wav], { type: "audio/wav" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `creatorflow-audio-mix-${selectedVoice.language}.wav`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Exported local WAV stem (${mixSettings.targetLufs} LUFS preset)`);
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
                <Mic2 className="h-5 w-5 text-primary" /> Voiceover &amp; Audio Studio
              </h1>
              <Badge variant="outline" className="text-[11px]">FlowAudio + Future FlowVoice</Badge>
            </div>
            <p className="text-xs text-muted-foreground">
              Telugu · Hindi · English voice direction, multi-track BGM ducking, loudness normalization &amp; WAV/MP3/AAC export
            </p>
          </div>
        </div>
        <Button size="sm" onClick={downloadLocalMixWav}>
          <Download className="h-4 w-4 mr-1.5" /> Export Mix (.WAV)
        </Button>
      </div>

      <Tabs value={tab} onValueChange={(v) => setTab(v as typeof tab)}>
        <TabsList>
          <TabsTrigger value="voiceover">Voiceover (EN/TE/HI)</TabsTrigger>
          <TabsTrigger value="music">Background Music</TabsTrigger>
          <TabsTrigger value="sfx">Sound Effects</TabsTrigger>
          <TabsTrigger value="mix">Audio Mix &amp; Master</TabsTrigger>
        </TabsList>

        <TabsContent value="voiceover" className="pt-4">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <Card className="lg:col-span-4 p-3 space-y-3 border-border/60">
              <div className="flex items-center justify-between">
                <Label className="text-xs font-semibold">Voice Library</Label>
                <div className="flex gap-1">
                  {(["all", "te", "hi", "en"] as const).map((l) => (
                    <Button
                      key={l}
                      size="sm"
                      variant={langFilter === l ? "default" : "ghost"}
                      className="h-6 px-2 text-[11px] uppercase"
                      onClick={() => setLangFilter(l)}
                    >
                      {l}
                    </Button>
                  ))}
                </div>
              </div>
              <div className="space-y-2 max-h-[360px] overflow-y-auto pr-1">
                {filteredVoices.map((v) => (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setSelectedVoiceId(v.id)}
                    className={`w-full text-left rounded-lg border p-2.5 transition-all ${
                      selectedVoiceId === v.id ? "border-primary bg-primary/10" : "border-border/50 hover:border-border"
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-semibold">{v.label}</span>
                      <Badge variant="outline" className="text-[10px] uppercase">{v.language}</Badge>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      <Badge variant="secondary" className="text-[10px]">
                        {v.provider === "flowvoice_planned"
                          ? "FlowVoice Planned (GPU)"
                          : v.provider === "browser_preview"
                            ? "Browser Local Preview"
                            : "Commercial API (Disabled in Dev)"}
                      </Badge>
                    </div>
                  </button>
                ))}
              </div>
            </Card>

            <Card className="lg:col-span-8 p-4 space-y-4 border-border/60">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-semibold text-sm">{selectedVoice.label}</div>
                  <div className="text-xs text-muted-foreground">{selectedVoice.notes}</div>
                </div>
                <Button size="sm" onClick={previewBrowserSpeech}>
                  <Play className="h-3.5 w-3.5 mr-1.5" /> Speak Local Preview
                </Button>
              </div>

              <textarea
                rows={4}
                value={scriptText}
                onChange={(e) => setScriptText(e.target.value)}
                className="w-full rounded-lg border border-input bg-background p-3 text-sm"
                placeholder="Enter Telugu, Hindi, or English voiceover script..."
              />

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs">Speaking Speed ({speed.toFixed(2)}×)</Label>
                  <input
                    type="range"
                    min={0.7}
                    max={1.4}
                    step={0.05}
                    value={speed}
                    onChange={(e) => setSpeed(Number(e.target.value))}
                    className="w-full accent-primary mt-2"
                  />
                </div>
                <div>
                  <Label className="text-xs">Pitch ({pitch.toFixed(2)})</Label>
                  <input
                    type="range"
                    min={0.75}
                    max={1.25}
                    step={0.05}
                    value={pitch}
                    onChange={(e) => setPitch(Number(e.target.value))}
                    className="w-full accent-primary mt-2"
                  />
                </div>
              </div>

              <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3 text-xs flex items-start gap-2 text-muted-foreground">
                <Info className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
                <span>
                  Custom voice cloning and generative neural TTS (FlowVoice Indic Parler-TTS) require explicit consent &amp; GPU worker availability; disabled in INR 0 CPU dev mode.
                </span>
              </div>
            </Card>
          </div>
        </TabsContent>

        <TabsContent value="music" className="pt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {LOCAL_ROYALTY_FREE_SYNTH_LIBRARY.filter((x) => x.kind === "music").map((item) => (
              <Card key={item.id} className="p-4 flex items-center justify-between gap-3 border-border/60">
                <div>
                  <div className="font-semibold text-sm flex items-center gap-2">
                    <Music2 className="h-4 w-4 text-primary" /> {item.label}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {item.mood} · {item.bpm} BPM · {item.licenseNotice}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => playSynthStem(item.id, item.frequenciesHz, 3)}
                  >
                    {playingId === item.id ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  </Button>
                  <Button size="sm" onClick={() => addPresetToTimeline(item.id)}>
                    <Plus className="h-3.5 w-3.5 mr-1" /> Add
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="sfx" className="pt-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {LOCAL_ROYALTY_FREE_SYNTH_LIBRARY.filter((x) => x.kind === "sfx").map((item) => (
              <Card key={item.id} className="p-4 flex items-center justify-between gap-3 border-border/60">
                <div>
                  <div className="font-semibold text-sm flex items-center gap-2">
                    <Radio className="h-4 w-4 text-emerald-500" /> {item.label}
                  </div>
                  <div className="text-xs text-muted-foreground mt-0.5">
                    {item.defaultDurationSec}s · {item.licenseNotice}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => playSynthStem(item.id, item.frequenciesHz, item.defaultDurationSec)}
                  >
                    {playingId === item.id ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
                  </Button>
                  <Button size="sm" onClick={() => addPresetToTimeline(item.id)}>
                    <Plus className="h-3.5 w-3.5 mr-1" /> Add
                  </Button>
                </div>
              </Card>
            ))}
          </div>
        </TabsContent>

        <TabsContent value="mix" className="pt-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <Card className="p-4 space-y-3 border-border/60">
              <div className="font-semibold text-sm flex items-center gap-2">
                <Sliders className="h-4 w-4 text-primary" /> Master Loudness
              </div>
              <div className="flex items-center justify-between text-xs">
                <span>EBU R128 Normalization</span>
                <Badge variant="outline">{mixSettings.targetLufs} LUFS</Badge>
              </div>
              <div className="grid grid-cols-3 gap-1.5">
                {([-18, -16, -14] as const).map((lufs) => (
                  <Button
                    key={lufs}
                    size="sm"
                    variant={mixSettings.targetLufs === lufs ? "default" : "outline"}
                    onClick={() => setMixSettings((s) => ({ ...s, targetLufs: lufs }))}
                  >
                    {lufs} LUFS
                  </Button>
                ))}
              </div>
            </Card>
            <Card className="md:col-span-2 p-4 space-y-3 border-border/60">
              <div className="font-semibold text-sm">Selected Track Trim, Fade &amp; Ducking</div>
              {selectedTrack ? (
                <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                  <div>
                    <Label className="text-xs">Volume ({Math.round(selectedTrack.volume * 100)}%)</Label>
                    <input
                      type="range"
                      min={0}
                      max={1.5}
                      step={0.05}
                      value={selectedTrack.volume}
                      onChange={(e) =>
                        setTracks((ts) =>
                          ts.map((t) => (t.id === selectedTrack.id ? { ...t, volume: Number(e.target.value) } : t)),
                        )
                      }
                      className="w-full accent-primary mt-2"
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Fade In (ms)</Label>
                    <Input
                      type="number"
                      className="h-8 mt-1"
                      value={selectedTrack.fadeInMs}
                      onChange={(e) =>
                        setTracks((ts) =>
                          ts.map((t) => (t.id === selectedTrack.id ? { ...t, fadeInMs: Number(e.target.value) } : t)),
                        )
                      }
                    />
                  </div>
                  <div>
                    <Label className="text-xs">Fade Out (ms)</Label>
                    <Input
                      type="number"
                      className="h-8 mt-1"
                      value={selectedTrack.fadeOutMs}
                      onChange={(e) =>
                        setTracks((ts) =>
                          ts.map((t) => (t.id === selectedTrack.id ? { ...t, fadeOutMs: Number(e.target.value) } : t)),
                        )
                      }
                    />
                  </div>
                  <div className="flex items-end">
                    <Button
                      size="sm"
                      variant={selectedTrack.duckUnderSpeech ? "default" : "outline"}
                      className="w-full"
                      onClick={() =>
                        setTracks((ts) =>
                          ts.map((t) =>
                            t.id === selectedTrack.id ? { ...t, duckUnderSpeech: !t.duckUnderSpeech } : t,
                          ),
                        )
                      }
                    >
                      <Sparkles className="h-3.5 w-3.5 mr-1" /> Ducking {selectedTrack.duckUnderSpeech ? "ON" : "OFF"}
                    </Button>
                  </div>
                </div>
              ) : (
                <p className="text-xs text-muted-foreground">Select a track below.</p>
              )}
            </Card>
          </div>
        </TabsContent>
      </Tabs>

      {/* Bottom 3-Track Audio Waveform Timeline */}
      <Card className="p-4 space-y-2 border-border/60">
        <div className="flex items-center justify-between pb-1 border-b border-border/50">
          <span className="text-xs font-semibold flex items-center gap-1.5">
            <Volume2 className="h-3.5 w-3.5 text-primary" /> Multi-Track Audio Mix ({tracks.length} stems)
          </span>
        </div>
        <div className="space-y-2">
          {tracks.map((trk) => (
            <div
              key={trk.id}
              onClick={() => setSelectedTrackId(trk.id)}
              className={`flex flex-col sm:flex-row sm:items-center gap-3 rounded-lg border p-2.5 cursor-pointer transition-all ${
                selectedTrackId === trk.id ? "border-primary bg-primary/5" : "border-border/50 hover:border-border"
              }`}
            >
              <div className="w-48 shrink-0 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <div className="text-xs font-medium truncate">{trk.title}</div>
                  <div className="text-[10px] text-muted-foreground uppercase">
                    {trk.trackKind} · {Math.round(trk.volume * 100)}% vol
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    onClick={(e) => {
                      e.stopPropagation();
                      setTracks((ts) => ts.map((t) => (t.id === trk.id ? { ...t, muted: !t.muted } : t)));
                    }}
                  >
                    {trk.muted ? <VolumeX className="h-3.5 w-3.5 text-destructive" /> : <Volume2 className="h-3.5 w-3.5" />}
                  </Button>
                  <Button
                    size="icon"
                    variant="ghost"
                    className="h-7 w-7"
                    onClick={(e) => {
                      e.stopPropagation();
                      setTracks((ts) => ts.filter((t) => t.id !== trk.id));
                    }}
                  >
                    <Trash2 className="h-3.5 w-3.5 text-muted-foreground hover:text-destructive" />
                  </Button>
                </div>
              </div>

              {/* Waveform Visualization Bars */}
              <div className={`flex-1 h-9 rounded bg-muted/40 px-2 flex items-center gap-0.5 overflow-hidden ${trk.muted ? "opacity-40" : ""}`}>
                {trk.waveformPeaks.map((p, i) => (
                  <div
                    key={i}
                    className={`flex-1 rounded-full ${
                      trk.trackKind === "voiceover"
                        ? "bg-primary/70"
                        : trk.trackKind === "music"
                          ? "bg-emerald-500/70"
                          : "bg-amber-500/70"
                    }`}
                    style={{ height: `${Math.round(p * 100)}%` }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
