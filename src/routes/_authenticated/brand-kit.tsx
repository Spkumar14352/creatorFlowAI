import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { BrandKitForm } from "@/components/brand-kit-form";
import { Palette, Sparkles, Languages } from "lucide-react";
import { readPhase07Workspace, savePhase07Workspace } from "@/lib/production";
import { toast } from "sonner";

export const Route = createFileRoute("/_authenticated/brand-kit")({
  head: () => ({ meta: [{ title: "Brand Kit — CreatorFlow AI" }, { name: "description", content: "Store your business identity, colors, voice, and assets. Every AI generation follows your brand automatically." }] }),
  component: BrandKitPage,
});

function BrandKitPage() {
  const [ws, setWs] = useState(() => readPhase07Workspace());
  const activeKit = ws.brandKits.find((b) => b.isDefault) ?? ws.brandKits[0];
  const [enVoice, setEnVoice] = useState(activeKit?.voiceToneByLanguage.en ?? "");
  const [teVoice, setTeVoice] = useState(activeKit?.voiceToneByLanguage.te ?? "");
  const [hiVoice, setHiVoice] = useState(activeKit?.voiceToneByLanguage.hi ?? "");

  function saveVoices() {
    if (!activeKit) return;
    const next = {
      ...ws,
      brandKits: ws.brandKits.map((k) =>
        k.brandKitId === activeKit.brandKitId
          ? { ...k, voiceToneByLanguage: { en: enVoice, te: teVoice, hi: hiVoice } }
          : k,
      ),
    };
    savePhase07Workspace(next);
    setWs(next);
    toast.success("Multilingual EN/TE/HI brand voice defaults saved");
  }

  return (
    <div className="max-w-[1600px] mx-auto p-4 md:p-6 space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold flex items-center gap-2">
            <Palette className="w-7 h-7 text-primary" /> Brand Kit
          </h1>
          <p className="text-sm text-muted-foreground mt-1 max-w-2xl">
            One source of truth for your brand identity. Every generator — captions, thumbnails, videos, carousels, series — reads your colors, typography, and EN/TE/HI voice defaults.
          </p>
        </div>
        <div className="glass rounded-full px-4 py-2 border border-primary/30 text-xs flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-primary" />
          <span>Auto-applied to all AI & Native studios</span>
        </div>
      </header>

      <section className="glass rounded-2xl p-5 border border-border space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold text-sm flex items-center gap-2">
            <Languages className="w-4 h-4 text-primary" /> Multilingual Brand Voice Defaults (English / Telugu / Hindi)
          </h2>
          <button
            type="button"
            onClick={saveVoices}
            className="rounded-lg gradient-primary text-white px-3 py-1.5 text-xs font-medium"
          >
            Save Voice Defaults
          </button>
        </div>
        <div className="grid md:grid-cols-3 gap-3 text-xs">
          <div>
            <label className="block text-muted-foreground mb-1">English Brand Voice</label>
            <input value={enVoice} onChange={(e) => setEnVoice(e.target.value)} className="input-base w-full" />
          </div>
          <div>
            <label className="block text-muted-foreground mb-1">Telugu Brand Voice (తెలుగు)</label>
            <input value={teVoice} onChange={(e) => setTeVoice(e.target.value)} className="input-base w-full" />
          </div>
          <div>
            <label className="block text-muted-foreground mb-1">Hindi Brand Voice (हिन्दी)</label>
            <input value={hiVoice} onChange={(e) => setHiVoice(e.target.value)} className="input-base w-full" />
          </div>
        </div>
      </section>

      <BrandKitForm />
    </div>
  );
}
