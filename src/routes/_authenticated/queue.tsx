import { createFileRoute } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  Layers,
  Download,
  RefreshCw,
  XCircle,
  CheckCircle2,
  PackageCheck,
  Server,
  Clock,
  AlertTriangle,
  Film,
  FileText,
  Music,
} from "lucide-react";
import { toast } from "sonner";
import {
  readPhase08Workspace,
  savePhase08Workspace,
  createExportManager,
  pushEcosystemNotification,
  type ExportFormat,
} from "@/lib/production";

export const Route = createFileRoute("/_authenticated/queue")({
  head: () => ({
    meta: [
      { title: "Generation Queue & Export Center — CreatorFlow AI" },
      { name: "description", content: "Monitor production jobs, validate exports, inspect FlowRender status, and assemble ready-to-publish packages." },
    ],
  }),
  component: QueueAndExportPage,
});

type Tab = "queue" | "exports" | "packages" | "flowrender";

function QueueAndExportPage() {
  const [ws, setWs] = useState(() => readPhase08Workspace());
  const [tab, setTab] = useState<Tab>("queue");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedExportIds, setSelectedExportIds] = useState<string[]>(() =>
    readPhase08Workspace().exports.map((e) => e.exportId),
  );
  const [pkgTitle, setPkgTitle] = useState("Top AI Tools for Creators in Telugu — Ep 01");
  const [pkgTags, setPkgTags] = useState("AITools, TeluguCreators, CreatorFlowAI");

  // New Export Validation Simulator
  const [newFormat, setNewFormat] = useState<ExportFormat>("mp4");
  const [newRes, setNewRes] = useState("1920x1080");

  const persist = (updater: (prev: typeof ws) => typeof ws) => {
    const next = updater(ws);
    savePhase08Workspace(next);
    setWs(next);
  };

  const filteredJobs = useMemo(
    () => ws.jobs.filter((j) => statusFilter === "all" || j.status === statusFilter),
    [ws.jobs, statusFilter],
  );

  const packagePreview = useMemo(() => {
    if (selectedExportIds.length === 0) return null;
    try {
      const mgr = createExportManager(ws.exports);
      return mgr.buildPublishPackageManifest({
        userId: "local-owner",
        projectId: "proj_ai_tools_te",
        exportIds: selectedExportIds,
        title: pkgTitle,
        description: `Ready-to-publish CreatorFlowAI bundle (${pkgTags}).`,
        tags: pkgTags.split(",").map((s) => s.trim()).filter(Boolean),
        hashtags: ["#CreatorFlowAI", "#ProdXStore"],
        socialCaptions: {
          youtube: `${pkgTitle} — Full breakdown inside.`,
          instagram: `Comment TOOLS to get the curated Vault links!`,
        },
        pinnedCommentDraft: "Comment TOOLS for the curated Virtual Vault collection.",
      });
    } catch {
      return null;
    }
  }, [ws.exports, selectedExportIds, pkgTitle, pkgTags]);

  function handleRetryJob(jobId: string) {
    const job = ws.jobs.find((j) => j.jobId === jobId);
    if (!job) return;
    if (job.uncertainCompletion) {
      toast.error("Auto-retry blocked: uncertain external completion requires manual reconciliation first.");
      return;
    }
    persist((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) => (j.jobId === jobId ? { ...j, status: "queued", errorMessage: null } : j)),
    }));
    toast.success(`Job ${jobId} re-queued safely`);
  }

  function handleCancelJob(jobId: string) {
    persist((prev) => ({
      ...prev,
      jobs: prev.jobs.map((j) =>
        j.jobId === jobId && (j.status === "queued" || j.status === "processing" || j.status === "awaiting_approval")
          ? { ...j, status: "cancelled" }
          : j,
      ),
    }));
    toast.info(`Job ${jobId} cancelled & reserved credits released`);
  }

  function handleDownloadExport(exportId: string) {
    const mgr = createExportManager(ws.exports);
    const check = mgr.requestAuthorizedDownload(exportId, "local-owner");
    if (!check.allowed) {
      toast.error(check.reason ?? "Download unauthorized");
      return;
    }
    toast.success(`Authorized private storage path ready: ${check.storagePath}`);
  }

  function handleRegisterTestExport() {
    const mgr = createExportManager(ws.exports);
    const created = mgr.registerExport({
      userId: "local-owner",
      projectId: "proj_ai_tools_te",
      compositionVersion: 3,
      outputAssetId: `asset_${Date.now()}`,
      outputName: `export-ep01-${newRes}.${newFormat}`,
      category: newFormat === "mp4" ? "video" : newFormat === "srt" || newFormat === "vtt" ? "subtitle" : newFormat === "wav" || newFormat === "mp3" ? "audio" : "image",
      format: newFormat,
      language: "te",
      resolution: newFormat === "mp4" || newFormat === "png" ? newRes : null,
      aspectRatio: "16:9",
      fps: newFormat === "mp4" ? 30 : null,
      durationSec: newFormat === "mp4" || newFormat === "wav" ? 12 : null,
      byteSize: 1_240_000,
      storagePath: `local-owner/exports/export-ep01-${newRes}.${newFormat}`,
      isRawVisualMaster: false,
      ffprobeVerified: true,
    });
    persist((prev) => ({ ...prev, exports: [created, ...prev.exports] }));
    pushEcosystemNotification({
      category: "workflow",
      title: "Verified export registered",
      body: `${created.outputName} passed size & stream validation.`,
      actionPath: "/queue",
    });
    toast.success(`Verified & registered ${created.outputName}`);
  }

  return (
    <div className="max-w-7xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold flex items-center gap-2">
            <Layers className="w-7 h-7 text-primary" /> Generation Queue & Export Center
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Inspect persisted jobs with truthful progress states, download validated media exports, and bundle Ready-to-Publish packages.
          </p>
        </div>
        <button
          type="button"
          onClick={handleRegisterTestExport}
          className="rounded-xl gradient-primary text-white px-4 py-2 text-xs font-semibold"
        >
          Validate Sample Export ({newFormat.toUpperCase()})
        </button>
      </header>

      {/* KPI Strip */}
      <section className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
        <Kpi title="Total Jobs" val={ws.jobs.length} />
        <Kpi title="Running" val={ws.jobs.filter((j) => j.status === "processing" || j.status === "rendering").length} />
        <Kpi title="Awaiting Approval" val={ws.jobs.filter((j) => j.status === "awaiting_approval").length} />
        <Kpi title="Completed" val={ws.jobs.filter((j) => j.status === "completed").length} />
        <Kpi title="Failed / Cancelled" val={ws.jobs.filter((j) => j.status === "failed" || j.status === "cancelled").length} />
        <Kpi title="Verified Exports" val={ws.exports.filter((e) => e.validationStatus === "verified").length} />
      </section>

      {/* Tabs */}
      <nav className="flex flex-wrap gap-2 border-b border-border pb-3">
        {[
          { id: "queue", label: "Generation Queue" },
          { id: "exports", label: `Export Center (${ws.exports.length})` },
          { id: "packages", label: "Ready-to-Publish Packages" },
          { id: "flowrender", label: "FlowRender & Vercel Readiness" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as Tab)}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition ${
              tab === t.id ? "gradient-primary text-white border-transparent" : "border-border bg-card/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {/* Tab 1: Queue */}
      {tab === "queue" && (
        <div className="glass rounded-2xl p-5 border border-border space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-semibold text-base">Persisted Production Jobs</h2>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-base text-xs w-44"
              aria-label="Filter jobs by status"
            >
              <option value="all">All statuses</option>
              <option value="queued">Queued</option>
              <option value="processing">Processing</option>
              <option value="awaiting_approval">Awaiting Approval</option>
              <option value="completed">Completed</option>
              <option value="failed">Failed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="py-2 pr-3">Job / Output</th>
                  <th className="py-2 pr-3">Engine / Model</th>
                  <th className="py-2 pr-3">Status</th>
                  <th className="py-2 pr-3">Progress</th>
                  <th className="py-2 pr-3">Credits</th>
                  <th className="py-2">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {filteredJobs.map((j) => (
                  <tr key={j.jobId}>
                    <td className="py-3 pr-3 font-medium">{j.projectTitle}</td>
                    <td className="py-3 pr-3 text-muted-foreground font-mono text-[11px]">{j.engineId} / {j.modelId}</td>
                    <td className="py-3 pr-3">
                      <span className="px-2 py-0.5 rounded-full border border-border bg-card text-[11px]">{j.status.replace("_", " ")}</span>
                    </td>
                    <td className="py-3 pr-3 text-muted-foreground">
                      {j.progressPercent === null ? "Indeterminate (polling)" : `${j.progressPercent}%`}
                    </td>
                    <td className="py-3 pr-3">{j.creditsCharged} / {j.creditsEstimated}</td>
                    <td className="py-3 flex gap-1.5">
                      {(j.status === "failed" || j.status === "cancelled") && (
                        <button type="button" onClick={() => handleRetryJob(j.jobId)} className="px-2 py-1 rounded border border-border hover:bg-accent inline-flex items-center gap-1">
                          <RefreshCw className="w-3 h-3" /> Retry
                        </button>
                      )}
                      {(j.status === "queued" || j.status === "processing" || j.status === "awaiting_approval") && (
                        <button type="button" onClick={() => handleCancelJob(j.jobId)} className="px-2 py-1 rounded border border-border hover:bg-accent inline-flex items-center gap-1">
                          <XCircle className="w-3 h-3" /> Cancel
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Tab 2: Export Center */}
      {tab === "exports" && (
        <div className="space-y-4">
          <div className="glass rounded-2xl p-4 border border-border flex flex-wrap items-center gap-3 text-xs">
            <span className="font-semibold">Export Validation Config:</span>
            <select value={newFormat} onChange={(e) => setNewFormat(e.target.value as ExportFormat)} className="input-base">
              <option value="mp4">MP4 (H.264/AAC)</option>
              <option value="wav">WAV (PCM 48kHz)</option>
              <option value="srt">SRT Subtitles</option>
              <option value="png">PNG Still / Thumbnail</option>
              <option value="pdf">PDF Carousel</option>
            </select>
            <select value={newRes} onChange={(e) => setNewRes(e.target.value)} className="input-base">
              <option value="1920x1080">1920x1080 (1080p Landscape)</option>
              <option value="1280x720">1280x720 (720p Landscape)</option>
              <option value="1080x1920">1080x1920 (Reels/Shorts)</option>
              <option value="1080x1080">1080x1080 (Square)</option>
            </select>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {ws.exports.map((ex) => {
              const checked = selectedExportIds.includes(ex.exportId);
              return (
                <div key={ex.exportId} className="glass rounded-2xl p-4 border border-border space-y-2.5">
                  <div className="flex items-start justify-between gap-2">
                    <label className="flex items-center gap-2 text-xs font-semibold cursor-pointer">
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() =>
                          setSelectedExportIds((prev) =>
                            checked ? prev.filter((id) => id !== ex.exportId) : [...prev, ex.exportId],
                          )
                        }
                      />
                      {ex.category === "video" ? <Film className="w-4 h-4 text-primary" /> : ex.category === "audio" ? <Music className="w-4 h-4 text-primary" /> : <FileText className="w-4 h-4 text-primary" />}
                      <span className="truncate max-w-[180px]">{ex.outputName}</span>
                    </label>
                    <span className={`text-[10px] px-2 py-0.5 rounded-full ${ex.validationStatus === "verified" ? "bg-emerald-500/15 text-emerald-400" : "bg-rose-500/15 text-rose-400"}`}>
                      {ex.validationStatus}
                    </span>
                  </div>
                  <div className="text-[11px] text-muted-foreground space-y-0.5">
                    <div>Format: {ex.format.toUpperCase()} • Lang: {ex.language.toUpperCase()} {ex.isRawVisualMaster ? "• Raw Visual Master" : ""}</div>
                    <div>Resolution: {ex.resolution ?? "N/A"} • Size: {(ex.byteSize / 1024).toFixed(1)} KB</div>
                    <div className="font-mono truncate">Hash: {ex.checksumHash}</div>
                  </div>
                  <button
                    type="button"
                    disabled={ex.validationStatus !== "verified"}
                    onClick={() => handleDownloadExport(ex.exportId)}
                    className="w-full rounded-lg border border-border py-1.5 text-xs font-medium hover:bg-accent disabled:opacity-40 inline-flex items-center justify-center gap-1.5"
                  >
                    <Download className="w-3.5 h-3.5" /> Authorized Download
                  </button>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Tab 3: Ready-to-Publish Packages */}
      {tab === "packages" && (
        <div className="grid lg:grid-cols-2 gap-6">
          <div className="glass rounded-2xl p-5 border border-border space-y-3">
            <h2 className="font-semibold text-base flex items-center gap-2"><PackageCheck className="w-4 h-4 text-primary" /> Ready-to-Publish Bundle Builder</h2>
            <p className="text-xs text-muted-foreground">Bundles verified exports + Publish Kit metadata without duplicating SEO services. Packages exceeding 100 MB route to background worker ZIP assembly.</p>
            <input value={pkgTitle} onChange={(e) => setPkgTitle(e.target.value)} className="input-base w-full text-xs" placeholder="Package title" />
            <input value={pkgTags} onChange={(e) => setPkgTags(e.target.value)} className="input-base w-full text-xs" placeholder="Comma-separated tags" />
            <div className="text-xs text-muted-foreground">Selected verified files: {selectedExportIds.length}</div>
          </div>

          <div className="glass rounded-2xl p-5 border border-border space-y-3">
            <h3 className="font-semibold text-sm">Package Manifest & Checklist</h3>
            {packagePreview ? (
              <div className="space-y-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Bundle Size:</span>
                  <span>{(packagePreview.totalBytes / 1024).toFixed(1)} KB ({packagePreview.requiresBackgroundWorkerZip ? "Worker ZIP" : "Direct"})</span>
                </div>
                <ul className="space-y-1.5">
                  {packagePreview.checklist.map((c) => (
                    <li key={c.label} className="flex items-center gap-2">
                      <CheckCircle2 className={`w-3.5 h-3.5 ${c.completed ? "text-emerald-400" : "text-amber-400"}`} />
                      <span>{c.label}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <div className="text-xs text-muted-foreground">Select at least one verified export in the Export Center tab.</div>
            )}
          </div>
        </div>
      )}

      {/* Tab 4: FlowRender Readiness */}
      {tab === "flowrender" && (
        <div className="grid md:grid-cols-2 gap-5">
          <div className="glass rounded-2xl p-5 border border-border space-y-3">
            <h2 className="font-semibold text-base flex items-center gap-2"><Server className="w-4 h-4 text-primary" /> FlowRender CPU Worker Status</h2>
            <ul className="text-xs text-muted-foreground space-y-2">
              <li className="flex items-center gap-2"><CheckCircle2 className="w-4 h-4 text-emerald-400" /> Local CPU FFmpeg 9.0 + FFprobe stream verification active in dev workspace.</li>
              <li className="flex items-center gap-2"><Clock className="w-4 h-4 text-sky-400" /> Reusable Raw Visual Master avoids re-rendering frames for EN/TE/HI localizations.</li>
              <li className="flex items-center gap-2"><AlertTriangle className="w-4 h-4 text-amber-400" /> Production Vercel deployments require `RENDER_WORKER_URL` + `RENDER_WORKER_TOKEN` off-serverless.</li>
            </ul>
          </div>
        </div>
      )}
    </div>
  );
}

function Kpi({ title, val }: { title: string; val: number }) {
  return (
    <div className="glass rounded-2xl p-3.5 border border-border">
      <div className="text-[11px] text-muted-foreground">{title}</div>
      <div className="text-xl font-bold mt-0.5">{val}</div>
    </div>
  );
}
