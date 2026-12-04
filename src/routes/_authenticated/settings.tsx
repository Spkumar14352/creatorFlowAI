import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useAccess } from "@/lib/access";
import { supabase } from "@/integrations/supabase/client";
import { useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { createTelegramLinkCode } from "@/lib/agent-hq.functions";
import { PLATFORMS, TONES, STYLES } from "@/lib/constants";
import { Loader2, Download, Upload, Trash2, AlertTriangle, Sliders, ShieldCheck } from "lucide-react";
import { exportAll, importAll, clearAll, type LocalExportBundle } from "@/lib/local-store";
import { readPhase09Workspace, savePhase09Workspace, type CustomerAiPreferences } from "@/lib/production";
import { EnterpriseWorkspaceHub } from "@/components/enterprise/EnterpriseWorkspaceHub";
import JSZip from "jszip";

export const Route = createFileRoute("/_authenticated/settings")({ component: SettingsPage });

function SettingsPage() {
  const { data: access } = useAccess();
  const { data: profile, refetch } = useQuery({
    queryKey: ["profile"],
    queryFn: async () => {
      const { data: u } = await supabase.auth.getUser();
      if (!u.user) return null;
      const { data } = await supabase.from("profiles").select("*").eq("id", u.user.id).maybeSingle();
      return data;
    },
  });

  const [form, setForm] = useState({ full_name: "", brand_name: "", default_platform: "", default_tone: "", default_style: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (profile) {
      setForm({
        full_name: profile.full_name ?? "",
        brand_name: profile.brand_name ?? "",
        default_platform: profile.default_platform ?? "",
        default_tone: profile.default_tone ?? "",
        default_style: profile.default_style ?? "",
      });
    }
  }, [profile]);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    const { data: u } = await supabase.auth.getUser();
    if (!u.user) return;
    const { error } = await supabase.from("profiles").update(form).eq("id", u.user.id);
    setSaving(false);
    if (error) toast.error(error.message);
    else { toast.success("Settings saved"); refetch(); }
  }

  return (
    <div className="max-w-3xl space-y-6">
      <div>
        <h1 className="text-3xl md:text-4xl font-bold">Settings</h1>
        <p className="text-muted-foreground mt-1">Personalize your defaults across the platform.</p>
      </div>

      <form onSubmit={save} className="glass rounded-2xl p-6 space-y-5">
        <div>
          <label className="text-sm font-medium">Full name</label>
          <input value={form.full_name} onChange={(e) => setForm({ ...form, full_name: e.target.value })}
            className="mt-1 w-full bg-input/50 border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-[color:var(--neon-purple)]" />
        </div>
        <div>
          <label className="text-sm font-medium">Brand name</label>
          <input value={form.brand_name} onChange={(e) => setForm({ ...form, brand_name: e.target.value })}
            placeholder="Your creator / brand identity"
            className="mt-1 w-full bg-input/50 border border-border rounded-lg px-4 py-2.5 focus:outline-none focus:border-[color:var(--neon-purple)]" />
        </div>
        <div>
          <label className="text-sm font-medium">Default platform</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {PLATFORMS.map((p) => (
              <button type="button" key={p.id} onClick={() => setForm({ ...form, default_platform: p.id })}
                className={`px-3 py-1.5 rounded-full text-xs border ${form.default_platform === p.id ? "gradient-primary text-white border-transparent" : "glass border-border"}`}>{p.label}</button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-sm font-medium">Default tone</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {TONES.map((t) => (
              <button type="button" key={t} onClick={() => setForm({ ...form, default_tone: t })}
                className={`px-3 py-1.5 rounded-full text-xs border ${form.default_tone === t ? "gradient-primary text-white border-transparent" : "glass border-border"}`}>{t}</button>
            ))}
          </div>
        </div>
        <div>
          <label className="text-sm font-medium">Default style</label>
          <div className="mt-2 flex flex-wrap gap-2">
            {STYLES.map((s) => (
              <button type="button" key={s.id} onClick={() => setForm({ ...form, default_style: s.id })}
                className={`px-3 py-1.5 rounded-full text-xs border ${form.default_style === s.id ? "gradient-primary text-white border-transparent" : "glass border-border"}`}>{s.label}</button>
            ))}
          </div>
        </div>

        <button disabled={saving} className="rounded-lg gradient-primary text-white px-6 py-2.5 text-sm font-medium flex items-center gap-2 shadow-[var(--shadow-glow)]">
          {saving && <Loader2 className="w-4 h-4 animate-spin" />} Save changes
        </button>
      </form>

      <AiSpendPreferencesCard />

      <EnterpriseWorkspaceHub />

      <DataAndCacheCard />

      <TelegramLinkCard />

      <div className="glass rounded-2xl p-6">
        <h2 className="font-semibold">Account</h2>
        <p className="text-sm text-muted-foreground mt-1">Signed in as <span className="text-foreground">{profile?.email}</span></p>
        <p className="text-sm text-muted-foreground mt-1">Plan: <span className="text-foreground capitalize">{access?.isAdmin ? "Admin — unlimited" : (access?.plan ?? "free")}</span>{" "}
          <Link to="/billing" className="underline text-xs ml-1">Billing</Link></p>
      </div>
    </div>
  );
}

function DataAndCacheCard() {
  const [busy, setBusy] = useState<null | "export-json" | "export-zip" | "import" | "clear">(null);
  const [confirmClear, setConfirmClear] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  async function doExportJson() {
    setBusy("export-json");
    try {
      const bundle = await exportAll();
      download(new Blob([JSON.stringify(bundle, null, 2)], { type: "application/json" }),
        `creatorflow-export-${Date.now()}.json`);
      toast.success(`Exported ${bundle.outputs.length} projects · ${bundle.image_gens.length} logs`);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Export failed"); }
    finally { setBusy(null); }
  }

  async function doExportZip() {
    setBusy("export-zip");
    try {
      const bundle = await exportAll();
      const zip = new JSZip();
      zip.file("bundle.json", JSON.stringify(bundle, null, 2));
      // Also break out per-project script/captions/images.
      for (const o of bundle.outputs) {
        const folder = zip.folder(`projects/${slug(o.title || o.project_id)}`);
        if (!folder) continue;
        folder.file("script.txt", o.script || "");
        folder.file("captions.txt", o.captions || "");
        folder.file("hashtags.txt", (o.hashtags ?? []).join(" "));
        folder.file("meta.json", JSON.stringify({
          id: o.project_id, title: o.title, aspect_ratio: o.aspect_ratio,
          slide_count: o.slide_count, updated_at: o.updated_at,
        }, null, 2));
        if (o.render_diagnostics) folder.file("diagnostics.json", JSON.stringify(o.render_diagnostics, null, 2));
        (o.carousel_images ?? []).forEach((src, i) => {
          if (!src) return;
          const b64 = src.replace(/^data:image\/\w+;base64,/, "");
          folder.file(`slide-${String(i + 1).padStart(2, "0")}.png`, b64, { base64: true });
        });
      }
      const blob = await zip.generateAsync({ type: "blob" });
      download(blob, `creatorflow-export-${Date.now()}.zip`);
      toast.success("ZIP exported");
    } catch (e) { toast.error(e instanceof Error ? e.message : "Export failed"); }
    finally { setBusy(null); }
  }

  async function doImport(file: File) {
    setBusy("import");
    try {
      const text = await file.text();
      const bundle = JSON.parse(text) as LocalExportBundle;
      const res = await importAll(bundle);
      toast.success(`Imported ${res.outputs} projects · ${res.logs} logs`);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Import failed"); }
    finally { setBusy(null); if (fileRef.current) fileRef.current.value = ""; }
  }

  async function doClear() {
    setBusy("clear");
    try {
      await clearAll();
      toast.success("Local cache cleared");
      setConfirmClear(false);
    } catch (e) { toast.error(e instanceof Error ? e.message : "Clear failed"); }
    finally { setBusy(null); }
  }

  return (
    <div className="glass rounded-2xl p-6 space-y-4">
      <div>
        <h2 className="font-semibold">Data & local cache</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Your generations are <span className="text-foreground">saved to your account</span> and synced across devices —
          sign in anywhere and they're there. This browser also keeps a fast local copy. You can still export a backup bundle.
        </p>
      </div>
      <div className="flex flex-wrap gap-2">
        <button disabled={!!busy} onClick={doExportJson}
          className="rounded-lg glass border border-border px-3 py-2 text-sm flex items-center gap-2 disabled:opacity-50">
          {busy === "export-json" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} Export JSON
        </button>
        <button disabled={!!busy} onClick={doExportZip}
          className="rounded-lg glass border border-border px-3 py-2 text-sm flex items-center gap-2 disabled:opacity-50">
          {busy === "export-zip" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Download className="w-4 h-4" />} Export ZIP
        </button>
        <button disabled={!!busy} onClick={() => fileRef.current?.click()}
          className="rounded-lg glass border border-border px-3 py-2 text-sm flex items-center gap-2 disabled:opacity-50">
          {busy === "import" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />} Import JSON
        </button>
        <input ref={fileRef} type="file" accept="application/json" className="hidden"
          onChange={(e) => { const f = e.target.files?.[0]; if (f) doImport(f); }} />
        <button disabled={!!busy} onClick={() => setConfirmClear(true)}
          className="rounded-lg border border-rose-500/40 bg-rose-500/10 hover:bg-rose-500/20 text-rose-200 px-3 py-2 text-sm flex items-center gap-2 disabled:opacity-50">
          <Trash2 className="w-4 h-4" /> Clear this browser's copy
        </button>
      </div>

      {confirmClear && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => busy !== "clear" && setConfirmClear(false)}>
          <div className="glass rounded-2xl p-6 max-w-md w-full" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-semibold">Clear this browser's copy?</h3>
                <p className="text-sm text-muted-foreground mt-1">
                  This removes the local copy of your generations, scripts and images from this browser only.
                  Everything stays in your account and is restored the next time you open the app.
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button disabled={busy === "clear"} onClick={() => setConfirmClear(false)}
                className="rounded-lg glass border border-border px-4 py-2 text-sm">Cancel</button>
              <button disabled={busy === "clear"} onClick={doClear}
                className="rounded-lg bg-rose-500 hover:bg-rose-600 text-white px-4 py-2 text-sm font-medium flex items-center gap-2">
                {busy === "clear" ? <Loader2 className="w-4 h-4 animate-spin" /> : <Trash2 className="w-4 h-4" />} Yes, clear it
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  URL.revokeObjectURL(url);
}
function slug(s: string) {
  return (s || "project").toLowerCase().replace(/[^\w]+/g, "-").replace(/^-|-$/g, "");
}

function AiSpendPreferencesCard() {
  const [prefs, setPrefs] = useState<CustomerAiPreferences>(() => readPhase09Workspace().aiPreferences);

  const handleSavePrefs = () => {
    const cur = readPhase09Workspace();
    savePhase09Workspace({ ...cur, aiPreferences: prefs });
    toast.success("AI production & spend preferences saved");
  };

  return (
    <div className="glass rounded-2xl p-6 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="font-semibold flex items-center gap-2">
            <Sliders className="w-4 h-4 text-primary" /> AI Production & Spend Controls
          </h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Set default API-First production routing, project credit caps, and notification safeguards.
          </p>
        </div>
        <span className="inline-flex items-center gap-1 text-[11px] text-emerald-500 font-medium">
          <ShieldCheck className="w-3.5 h-3.5" /> Cost-Controlled
        </span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
        <div>
          <label className="text-muted-foreground block mb-1">Production Mode</label>
          <select
            value={prefs.defaultProductionMode}
            onChange={(e) =>
              setPrefs({ ...prefs, defaultProductionMode: e.target.value as CustomerAiPreferences["defaultProductionMode"] })
            }
            className="w-full rounded-lg border border-border bg-secondary px-3 py-2 text-xs"
          >
            <option value="smart_hybrid">Smart Hybrid (API-First Default)</option>
            <option value="premium_api">Premium External API</option>
            <option value="native">Native-First (When Enabled)</option>
          </select>
        </div>
        <div>
          <label className="text-muted-foreground block mb-1">Quality Strategy</label>
          <select
            value={prefs.defaultQualityStrategy}
            onChange={(e) =>
              setPrefs({ ...prefs, defaultQualityStrategy: e.target.value as CustomerAiPreferences["defaultQualityStrategy"] })
            }
            className="w-full rounded-lg border border-border bg-secondary px-3 py-2 text-xs"
          >
            <option value="economy">Economy (Lowest Cost / Cr)</option>
            <option value="hybrid_pro">Hybrid Pro (Balanced)</option>
            <option value="full_cinematic">Full Cinematic (Highest Fidelity)</option>
          </select>
        </div>
        <div>
          <label className="text-muted-foreground block mb-1">Per-Project Spend Cap (Credits)</label>
          <input
            type="number"
            min={10}
            value={prefs.projectSpendLimitCredits}
            onChange={(e) => setPrefs({ ...prefs, projectSpendLimitCredits: Math.max(10, Number(e.target.value) || 10) })}
            className="w-full rounded-lg border border-border bg-secondary px-3 py-2 text-xs"
          />
        </div>
      </div>

      <div className="flex flex-wrap gap-4 text-xs">
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={prefs.allowExternalPaidFallback}
            onChange={(e) => setPrefs({ ...prefs, allowExternalPaidFallback: e.target.checked })}
          />
          <span>Allow external commercial API fallback</span>
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={prefs.notifyOnLowCredits}
            onChange={(e) => setPrefs({ ...prefs, notifyOnLowCredits: e.target.checked })}
          />
          <span>Alert on low spendable credits</span>
        </label>
        <label className="inline-flex items-center gap-2 cursor-pointer">
          <input
            type="checkbox"
            checked={prefs.notifyOnApprovalNeeded}
            onChange={(e) => setPrefs({ ...prefs, notifyOnApprovalNeeded: e.target.checked })}
          />
          <span>Notify before publishing approvals</span>
        </label>
      </div>

      <button
        type="button"
        onClick={handleSavePrefs}
        className="rounded-lg border border-border bg-secondary hover:bg-accent px-4 py-2 text-xs font-medium"
      >
        Save AI & Spend Preferences
      </button>
    </div>
  );
}

function TelegramLinkCard() {
  const linkCode = useServerFn(createTelegramLinkCode);
  const [r, setR] = useState<{ code: string; botUsername: string | null; linkedAs: string | null } | null>(null);
  const [busy, setBusy] = useState(false);
  return (
    <div className="glass rounded-2xl p-6 space-y-3">
      <h2 className="font-semibold">Telegram support</h2>
      <p className="text-sm text-muted-foreground">
        Link your Telegram so our support assistant can check your account when you ask for help in the buyers' group. Your details are never posted in the group.
      </p>
      <button disabled={busy} onClick={async () => {
        setBusy(true);
        try { setR(await linkCode()); } catch (e) { toast.error(e instanceof Error ? e.message : "Couldn't create a code"); }
        finally { setBusy(false); }
      }} className="rounded-lg glass border border-border px-3 py-1.5 text-sm disabled:opacity-60">
        {busy ? "Creating…" : "Get my link code"}
      </button>
      {r && (r.botUsername ? (
        <p className="text-sm">
          Open <a className="underline" href={`https://t.me/${r.botUsername}`} target="_blank" rel="noreferrer">@{r.botUsername}</a>, press Start, and send{" "}
          <code className="px-1.5 py-0.5 rounded bg-black/40">/link {r.code}</code> (valid for 30 minutes).
          {r.linkedAs && <span className="block text-xs text-muted-foreground mt-1">Already linked — sending a new code replaces the old link.</span>}
        </p>
      ) : <p className="text-sm text-muted-foreground">Telegram support isn't available yet.</p>)}
    </div>
  );
}
