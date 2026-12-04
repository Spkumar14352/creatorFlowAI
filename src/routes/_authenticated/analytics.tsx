import { createFileRoute } from "@tanstack/react-router";
import { creditsLabel } from "@/lib/credits-label";
import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getDashboardStatsFn } from "@/lib/analytics.functions";
import { AnalyticsStatCard } from "@/components/analytics-stat-card";
import {
  Zap,
  FolderKanban,
  Film,
  Image as ImageIcon,
  FileText,
  Send,
  Eye,
  Download,
  TrendingUp,
  BarChart3,
  Sparkles,
  RefreshCw,
  AlertTriangle,
} from "lucide-react";
import {
  buildAnalyticsSnapshot,
  readPhase08Workspace,
  savePhase08Workspace,
  type AnalyticsDateRange,
  type SocialPlatformId,
} from "@/lib/production";
import { toast } from "sonner";
import { TeamAnalyticsPanel } from "@/components/enterprise/TeamAnalyticsPanel";

export const Route = createFileRoute("/_authenticated/analytics")({
  head: () => ({
    meta: [
      { title: "Analytics Dashboard — CreatorFlow AI" },
      { name: "description", content: "Track content performance, production costs, credit usage, and advisory AI recommendations." },
    ],
  }),
  component: AnalyticsPage,
});

type AnalyticsTab = "overview" | "content" | "platforms" | "finops" | "insights";

function AnalyticsPage() {
  const get = useServerFn(getDashboardStatsFn);
  const { data: s, isLoading } = useQuery({ queryKey: ["analytics"], queryFn: () => get(), retry: false });

  const [ws, setWs] = useState(() => readPhase08Workspace());
  const [tab, setTab] = useState<AnalyticsTab>("overview");
  const [period, setPeriod] = useState<AnalyticsDateRange>("30d");
  const [platformFilter, setPlatformFilter] = useState<SocialPlatformId | "all">("all");

  const snapshot = useMemo(
    () =>
      buildAnalyticsSnapshot({
        period,
        platformFilter,
        useSampleSocialFixtures: ws.useSampleAnalyticsFixtures,
        internalCounts: {
          projectsCreated: s?.projectsTotal ?? 3,
          projectsCompleted: s?.videosTotal ?? Math.max(1, ws.exports.filter((e) => e.category === "video").length),
          totalJobs: ws.jobs.length,
          completedJobs: ws.jobs.filter((j) => j.status === "completed").length,
          failedJobs: ws.jobs.filter((j) => j.status === "failed").length,
          retriedJobs: 0,
          creditsConsumed: s?.creditsUsed30d ?? ws.jobs.reduce((acc, j) => acc + j.creditsCharged, 0),
          visualMastersReusedCount: ws.exports.filter((e) => e.isRawVisualMaster).length,
          nativeZeroCostOperationsCount: ws.jobs.filter((j) => j.creditsCharged === 0).length,
        },
      }),
    [period, platformFilter, ws, s],
  );

  function toggleFixtures() {
    const next = { ...ws, useSampleAnalyticsFixtures: !ws.useSampleAnalyticsFixtures };
    savePhase08Workspace(next);
    setWs(next);
    toast.info(next.useSampleAnalyticsFixtures ? "Showing clearly labeled Sample Social Fixtures" : "Strict live-only mode (unconnected channels shown as Unavailable)");
  }

  const maxCredit = Math.max(1, ...(s?.creditsSeries.map((p) => p.credits) ?? [1]));

  return (
    <div className="max-w-7xl space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-3xl md:text-4xl font-bold flex items-center gap-2">
            <BarChart3 className="w-7 h-7 text-primary" /> Analytics & Performance Studio
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Monitor internal generation usage, credits, and platform metrics with strict provenance labels.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select value={period} onChange={(e) => setPeriod(e.target.value as AnalyticsDateRange)} className="input-base">
            <option value="7d">Last 7 Days</option>
            <option value="28d">Last 28 Days</option>
            <option value="30d">Last 30 Days</option>
            <option value="90d">Last 90 Days</option>
          </select>
          <select value={platformFilter} onChange={(e) => setPlatformFilter(e.target.value as SocialPlatformId | "all")} className="input-base">
            <option value="all">All Platforms</option>
            <option value="youtube">YouTube</option>
            <option value="instagram">Instagram</option>
            <option value="facebook">Facebook</option>
            <option value="linkedin">LinkedIn</option>
          </select>
          <button type="button" onClick={toggleFixtures} className="rounded-xl border border-border px-3 py-2 hover:bg-accent inline-flex items-center gap-1.5">
            <RefreshCw className="w-3.5 h-3.5" /> {ws.useSampleAnalyticsFixtures ? "Sample Data: ON" : "Sample Data: OFF"}
          </button>
        </div>
      </header>

      {/* Honest Data Provenance Banner */}
      <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-2.5 text-xs text-amber-200 flex items-center gap-2">
        <AlertTriangle className="w-4 h-4 shrink-0 text-amber-400" />
        <span>{snapshot.dataSourceBanner}</span>
      </div>

      {/* Tabs */}
      <nav className="flex flex-wrap gap-2 border-b border-border pb-3">
        {[
          { id: "overview", label: "Overview" },
          { id: "content", label: "Content & Series Performance" },
          { id: "platforms", label: "Platform Comparison" },
          { id: "finops", label: "Production & FinOps" },
          { id: "insights", label: "AI Recommendations" },
        ].map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id as AnalyticsTab)}
            className={`px-3.5 py-2 rounded-xl text-xs font-medium border transition ${
              tab === t.id ? "gradient-primary text-white border-transparent" : "border-border bg-card/60 text-muted-foreground hover:text-foreground"
            }`}
          >
            {t.label}
          </button>
        ))}
      </nav>

      {/* Tab 1: Overview */}
      {tab === "overview" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
            {snapshot.overviewMetrics.map((m) => (
              <div key={m.label} className="glass rounded-2xl p-4 border border-border space-y-1">
                <div className="flex items-center justify-between text-[10px]">
                  <span className="text-muted-foreground truncate">{m.label}</span>
                  <span className="px-1.5 py-0.5 rounded bg-muted text-muted-foreground">{m.provenance === "internal_production" ? "Actual" : m.provenance === "sample_fixture_demo" ? "Sample" : "N/A"}</span>
                </div>
                <div className="text-xl font-bold">{m.value === null ? "Unavailable" : m.value.toLocaleString()}</div>
                <div className="text-[10px] text-muted-foreground">{m.deltaLabel}</div>
              </div>
            ))}
          </div>

          {!isLoading && s && (
            <>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <AnalyticsStatCard icon={Film} label="Videos" value={s.videosTotal} />
                <AnalyticsStatCard icon={ImageIcon} label="Images" value={s.imagesTotal} />
                <AnalyticsStatCard icon={Send} label="Published assets" value={s.publishesTotal} />
                <AnalyticsStatCard icon={Download} label="Downloads (30d)" value={s.downloads30d} />
                <AnalyticsStatCard icon={FileText} label="Captions, SEO & posts" value={s.textTotal} />
                <AnalyticsStatCard icon={Zap} label="Credits used (30d)" value={s.creditsUsed30d} delta={s.growth.creditsDelta} />
                <AnalyticsStatCard icon={Eye} label="Platform CTR" value="—" hint="Sync live analytics once OAuth connected" />
              </div>

              <section className="glass rounded-2xl p-6 border border-border">
                <div className="flex items-center justify-between mb-4">
                  <h3 className="font-semibold flex items-center gap-2"><Zap className="w-4 h-4 text-primary" /> Credit Usage (30 days)</h3>
                  <div className="text-xs text-muted-foreground">Total: {creditsLabel(s.creditsUsed30d)}</div>
                </div>
                <div className="flex items-end gap-1 h-28">
                  {s.creditsSeries.map((p) => (
                    <div key={p.date} className="flex-1 flex flex-col justify-end" title={`${p.date}: ${p.credits}`}>
                      <div className="w-full rounded-t bg-gradient-to-t from-primary/40 to-primary" style={{ height: `${(p.credits / maxCredit) * 100}%`, minHeight: p.credits > 0 ? 2 : 0 }} />
                    </div>
                  ))}
                </div>
              </section>
            </>
          )}
        </div>
      )}

      {/* Tab 2: Content & Series */}
      {tab === "content" && (
        <div className="glass rounded-2xl p-5 border border-border overflow-x-auto">
          <h2 className="font-semibold text-base mb-3 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-primary" /> Content & Series Performance</h2>
          {snapshot.contentRows.length === 0 ? (
            <div className="text-xs text-muted-foreground py-6 text-center">No social performance rows available for this filter/mode.</div>
          ) : (
            <table className="w-full text-xs">
              <thead>
                <tr className="border-b border-border text-left text-muted-foreground">
                  <th className="py-2 pr-3">Content</th>
                  <th className="py-2 pr-3">Platform</th>
                  <th className="py-2 pr-3">Lang</th>
                  <th className="py-2 pr-3">Views</th>
                  <th className="py-2 pr-3">Engagement</th>
                  <th className="py-2">Provenance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/60">
                {snapshot.contentRows.map((r) => (
                  <tr key={r.contentId}>
                    <td className="py-2.5 pr-3 font-medium">{r.title}</td>
                    <td className="py-2.5 pr-3 uppercase">{r.platform}</td>
                    <td className="py-2.5 pr-3 uppercase">{r.language}</td>
                    <td className="py-2.5 pr-3">{r.views === null ? "Unavailable" : r.views.toLocaleString()}</td>
                    <td className="py-2.5 pr-3">{r.engagementRatePercent === null ? "Unavailable" : `${r.engagementRatePercent}%`}</td>
                    <td className="py-2.5 text-muted-foreground">{r.provenance.replace(/_/g, " ")}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      {/* Tab 3: Platform Breakdown */}
      {tab === "platforms" && (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {snapshot.platformBreakdown.map((p) => (
            <div key={p.platform} className="glass rounded-2xl p-4 border border-border space-y-1.5 text-xs">
              <div className="flex items-center justify-between font-semibold">
                <span className="uppercase">{p.platform}</span>
                <span className="px-2 py-0.5 rounded bg-muted text-muted-foreground">{p.provenance === "unavailable" ? "Unavailable" : "Sample Fixture"}</span>
              </div>
              <div className="text-xl font-bold">{p.views === null ? "Unavailable" : `${p.views.toLocaleString()} views`}</div>
              <p className="text-muted-foreground">{p.statusNote}</p>
            </div>
          ))}
        </div>
      )}

      {/* Tab 4: Production & FinOps */}
      {tab === "finops" && (
        <div className="glass rounded-2xl p-5 border border-border space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-base flex items-center gap-2"><FolderKanban className="w-4 h-4 text-primary" /> Production Operations & Cost Breakdown</h2>
            <span className="text-xs text-emerald-400">Actual Provider Spend: ${snapshot.productionFinOps.actualExternalProviderUsd.toFixed(2)}</span>
          </div>
          <div className="grid sm:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl border border-border p-3"><div className="text-muted-foreground">Completed / Total Jobs</div><div className="text-lg font-bold">{snapshot.productionFinOps.completedJobs} / {snapshot.productionFinOps.totalJobs}</div></div>
            <div className="rounded-xl border border-border p-3"><div className="text-muted-foreground">Visual Masters Reused</div><div className="text-lg font-bold">{snapshot.productionFinOps.visualMastersReusedCount}</div></div>
            <div className="rounded-xl border border-border p-3"><div className="text-muted-foreground">Zero-Cost Native Ops</div><div className="text-lg font-bold">{snapshot.productionFinOps.nativeZeroCostOperationsCount}</div></div>
            <div className="rounded-xl border border-border p-3"><div className="text-muted-foreground">Credits Consumed</div><div className="text-lg font-bold">{snapshot.productionFinOps.creditsConsumed}</div></div>
          </div>
          <p className="text-xs text-muted-foreground">{snapshot.productionFinOps.financialDisclaimer}</p>
        </div>
      )}

      {/* Tab 5: AI Recommendations */}
      {tab === "insights" && (
        <div className="space-y-3">
          {snapshot.recommendations.map((rec) => (
            <div key={rec.recId} className="glass rounded-2xl p-4 border border-border space-y-1.5 text-xs">
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm flex items-center gap-1.5"><Sparkles className="w-4 h-4 text-primary" /> {rec.title}</span>
                <span className="px-2 py-0.5 rounded-full bg-primary/15 text-primary">{rec.provenance}</span>
              </div>
              <p className="text-muted-foreground">{rec.rationale}</p>
              <div className="text-[10px] text-amber-300/90">{rec.disclaimer}</div>
            </div>
          ))}
        </div>
      )}

      <TeamAnalyticsPanel />
    </div>
  );
}
