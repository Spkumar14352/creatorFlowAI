/**
 * Phase 16 — Screen 25 Admin AI Cost Intelligence & Benchmarking Control Center (§30).
 *
 * Confidential Admin-Only Component (`access?.isAdmin` gated in `admin.index.tsx`).
 * Displays:
 *  - Pricing Discrepancies (`DISC-01` MiniMax 3.5s -> 5.6s floor finding)
 *  - Model Intelligence Registry with strict truthful lifecycle statuses
 *  - 60-Second Video Strategy Comparison (`Economy` vs `Smart Hybrid` vs `Cinematic`)
 *  - Controlled Live Benchmark Spending Proposal (`<= $0.45 / ₹38.25`, awaiting approval)
 *  - Read-Only Hypothetical Native AI Migration Financial Simulator
 *  - 6-Stage Selective Native Migration Roadmap (all heavy weights Deferred)
 */
import { useMemo, useState } from "react";
import { Cpu, AlertTriangle, BarChart2, Layers, Calculator, ShieldCheck, FlaskConical } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  PROVIDER_PRICING_DISCREPANCY_REGISTER,
  SELECTIVE_NATIVE_MIGRATION_ROADMAP,
  CONTROLLED_LIVE_BENCHMARK_PROPOSAL,
  buildAiModelIntelligenceRegistry,
  compare60sVideoStrategyCosts,
  simulateNativeMigrationEconomics,
} from "@/lib/production";

type CostTab =
  | "discrepancies"
  | "models"
  | "strategies_60s"
  | "benchmark_plan"
  | "migration_sim"
  | "roadmap";

export function AdminAiCostIntelligenceSuite() {
  const [tab, setTab] = useState<CostTab>("discrepancies");
  const [monthlyVol, setMonthlyVol] = useState(1500);
  const [apiCostUsd, setApiCostUsd] = useState(0.08);
  const [replaceablePct, setReplaceablePct] = useState(60);
  const [workerFixedUsd, setWorkerFixedUsd] = useState(45);
  const [workerVarUsd, setWorkerVarUsd] = useState(0.012);

  const registry = useMemo(() => buildAiModelIntelligenceRegistry(), []);
  const strategies60s = useMemo(() => compare60sVideoStrategyCosts({ durationSec: 60, scenesCount: 12 }), []);
  const sim = simulateNativeMigrationEconomics({
    monthlyGenerations: monthlyVol,
    avgApiCostPerTaskUsd: apiCostUsd,
    replaceableSharePct: replaceablePct,
    nativeFixedWorkerMonthlyUsd: workerFixedUsd,
    nativeVariablePerTaskUsd: workerVarUsd,
    storageAndBandwidthMonthlyUsd: 8,
    maintenanceMonthlyUsd: 10,
    retryWastePct: 4,
  });

  return (
    <section className="glass rounded-2xl p-6 border border-[color:var(--neon-purple)]/40 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <Cpu className="w-3.5 h-3.5 text-primary" /> Phase 16 · Admin-Only Model Intelligence, Pricing Audit &amp; FinOps Simulator
          </div>
          <h2 className="text-xl font-bold mt-0.5">AI Cost Control Center &amp; Native Migration Economics</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            Confidential FinOps diagnostics. Native AI weights stay deferred (`INR 0`); live benchmarks await owner approval; customer pricing unchanged.
          </p>
        </div>
        <Badge variant="outline" className="border-amber-500/40 text-amber-300">
          Live Benchmark Cap Proposed: ${CONTROLLED_LIVE_BENCHMARK_PROPOSAL.maxTotalAuthorizedUsd} (~₹{CONTROLLED_LIVE_BENCHMARK_PROPOSAL.maxTotalAuthorizedInr})
        </Badge>
      </div>

      <div className="flex flex-wrap gap-1.5 text-xs">
        {[
          ["discrepancies", "Pricing Discrepancy Audit", AlertTriangle],
          ["models", `Model Intelligence (${registry.length})`, Layers],
          ["strategies_60s", "60s Strategy Cost Matrix", BarChart2],
          ["benchmark_plan", "Controlled Benchmark Plan", FlaskConical],
          ["migration_sim", "Native Migration Simulator", Calculator],
          ["roadmap", "6-Stage Native Roadmap", ShieldCheck],
        ].map(([id, label, Icon]) => {
          const IconComp = Icon as typeof Cpu;
          return (
            <button
              key={id as string}
              type="button"
              onClick={() => setTab(id as CostTab)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 border transition ${
                tab === id
                  ? "bg-primary text-primary-foreground border-primary"
                  : "border-border/60 text-muted-foreground hover:text-foreground"
              }`}
            >
              <IconComp className="w-3.5 h-3.5" /> {label as string}
            </button>
          );
        })}
      </div>

      {tab === "discrepancies" && (
        <div className="space-y-3 text-xs">
          {PROVIDER_PRICING_DISCREPANCY_REGISTER.map((d) => (
            <Card key={d.id} className="p-4 bg-white/5 border-border/50 space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="font-semibold text-foreground">{d.id}: {d.modelId} ({d.provider})</span>
                <Badge variant="outline" className={d.financialRisk === "high" ? "text-rose-300 border-rose-500/40" : "text-amber-300"}>
                  Risk: {d.financialRisk.toUpperCase()}
                </Badge>
              </div>
              <div className="text-muted-foreground"><strong>Legacy Assumption:</strong> {d.legacyAssumption}</div>
              <div className="text-amber-200"><strong>Verified Reality:</strong> {d.verifiedBillingReality}</div>
              <div className="text-emerald-300"><strong>Remediation Rule:</strong> {d.remediationRule}</div>
            </Card>
          ))}
        </div>
      )}

      {tab === "models" && (
        <div className="max-h-72 overflow-y-auto rounded-xl border border-border/60 divide-y divide-border/40 text-xs">
          {registry.map((m) => (
            <div key={`${m.modelId}-${m.modelVersion}`} className="p-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="font-semibold text-foreground">{m.displayName}</div>
                <div className="text-muted-foreground">{m.provider} · Unit: {m.billingUnit} · Creds/Unit: {m.estimatedCustomerCreditsPerUnit ?? "Unavailable"}</div>
              </div>
              <Badge variant="outline">{m.lifecycleStatus}</Badge>
            </div>
          ))}
        </div>
      )}

      {tab === "strategies_60s" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          {strategies60s.map((s) => (
            <Card key={s.strategy} className="p-4 bg-white/5 border-border/50 space-y-1.5">
              <div className="font-semibold text-foreground">{s.label}</div>
              <div className="text-muted-foreground">AI Motion: {s.aiMotionSec}s ({s.generatedMotionClipsCount} clips) · Stills: {s.generatedImagesCount}</div>
              <div className="text-sm font-bold text-primary">
                Est. Provider: ${(s.estimatedProviderMicroUsd / 1_000_000).toFixed(3)} · {s.estimatedCustomerCredits} Credits
              </div>
              <div className="text-[11px] text-muted-foreground">{s.limitations}</div>
            </Card>
          ))}
        </div>
      )}

      {tab === "benchmark_plan" && (
        <div className="space-y-3 text-xs">
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 px-3 py-2 text-amber-200">
            Status: <strong>{CONTROLLED_LIVE_BENCHMARK_PROPOSAL.status}</strong> — Zero billable calls executed until owner sign-off.
          </div>
          <div className="space-y-2">
            {CONTROLLED_LIVE_BENCHMARK_PROPOSAL.cases.map((c) => (
              <div key={c.model} className="rounded-xl border border-border/60 bg-white/5 p-3 flex flex-wrap justify-between gap-2">
                <div>
                  <span className="font-semibold">{c.provider} · {c.model}</span>
                  <div className="text-muted-foreground">{c.operation} ({c.inputLimit})</div>
                </div>
                <div className="font-mono text-emerald-300">${c.estUsd.toFixed(3)} (₹{c.estInr})</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "migration_sim" && (
        <div className="space-y-4 text-xs">
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-amber-200 font-medium">
            HYPOTHETICAL INFRASTRUCTURE SIMULATOR — Does not rent GPUs, install local weights, or change live customer rates.
          </div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2">
            <label className="space-y-1">
              <span className="text-muted-foreground">Monthly Runs</span>
              <input type="number" value={monthlyVol} onChange={(e) => setMonthlyVol(Number(e.target.value) || 0)} className="w-full rounded border border-border bg-secondary px-2 py-1" />
            </label>
            <label className="space-y-1">
              <span className="text-muted-foreground">Avg API $/Run</span>
              <input type="number" step="0.01" value={apiCostUsd} onChange={(e) => setApiCostUsd(Number(e.target.value) || 0)} className="w-full rounded border border-border bg-secondary px-2 py-1" />
            </label>
            <label className="space-y-1">
              <span className="text-muted-foreground">Replaceable %</span>
              <input type="number" value={replaceablePct} onChange={(e) => setReplaceablePct(Number(e.target.value) || 0)} className="w-full rounded border border-border bg-secondary px-2 py-1" />
            </label>
            <label className="space-y-1">
              <span className="text-muted-foreground">Worker Fixed $/mo</span>
              <input type="number" value={workerFixedUsd} onChange={(e) => setWorkerFixedUsd(Number(e.target.value) || 0)} className="w-full rounded border border-border bg-secondary px-2 py-1" />
            </label>
            <label className="space-y-1">
              <span className="text-muted-foreground">Native Var $/Run</span>
              <input type="number" step="0.001" value={workerVarUsd} onChange={(e) => setWorkerVarUsd(Number(e.target.value) || 0)} className="w-full rounded border border-border bg-secondary px-2 py-1" />
            </label>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Card className="p-3 bg-white/5 border-border/50">
              <div className="text-muted-foreground">API-Only Monthly</div>
              <div className="text-lg font-bold">${sim.currentApiOnlyUsd}</div>
            </Card>
            <Card className="p-3 bg-white/5 border-border/50">
              <div className="text-muted-foreground">Hybrid Monthly</div>
              <div className="text-lg font-bold">${sim.proposedHybridUsd}</div>
            </Card>
            <Card className="p-3 bg-white/5 border-border/50">
              <div className="text-muted-foreground">Hypothetical Delta</div>
              <div className={`text-lg font-bold ${sim.estimatedMonthlySavingsUsd >= 0 ? "text-emerald-400" : "text-rose-400"}`}>
                {sim.estimatedMonthlySavingsUsd >= 0 ? `+$${sim.estimatedMonthlySavingsUsd}` : `-$${Math.abs(sim.estimatedMonthlySavingsUsd)}`}
              </div>
            </Card>
            <Card className="p-3 bg-white/5 border-border/50">
              <div className="text-muted-foreground">Break-Even Runs/mo</div>
              <div className="text-lg font-bold">{sim.breakEvenMonthlyRuns ?? "Not viable"}</div>
            </Card>
          </div>
        </div>
      )}

      {tab === "roadmap" && (
        <div className="space-y-2 text-xs">
          {SELECTIVE_NATIVE_MIGRATION_ROADMAP.map((st) => (
            <div key={st.stage} className="rounded-xl border border-border/60 bg-white/5 p-3 flex flex-wrap items-center justify-between gap-2">
              <div>
                <span className="font-semibold">Stage {st.stage}:</span> {st.focus}
              </div>
              <Badge variant="outline">{st.status}</Badge>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
