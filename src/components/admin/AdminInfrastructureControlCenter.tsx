/**
 * Phase 18 — Screen 25 Admin Infrastructure, Scaling, High Availability & FinOps Control Center (§33).
 *
 * Confidential Admin-Only Component (`access?.isAdmin` gated in `admin.index.tsx`).
 * Displays:
 *  - Baseline Architecture Audit & 7-Stage Scaling Roadmap
 *  - Distributed Worker Health, Fair Queue Controls & Dry-Run Autoscaler (`activatesPaidProvisioning: false`)
 *  - Provider Capacity Register & Interactive Emergency Operational Switches (non-destructive, audited)
 *  - Media Storage Lifecycle Policies, Delivery Matrix & Dry-Run Cleanup Analyzer
 *  - 100 / 1,000 / 10,000 Capacity Planner, SLO Targets & Hypothetical Infra FinOps Simulator
 */
import { useMemo, useState } from "react";
import {
  Activity,
  AlertOctagon,
  Calculator,
  Database,
  HardDrive,
  Layers,
  Server,
  ShieldAlert,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  CURRENT_INFRASTRUCTURE_BASELINE,
  HA_FAILURE_RECOVERY_MATRIX,
  INFRA_SCALING_ROADMAP_7_STAGES,
  MEDIA_DELIVERY_MATRIX,
  PLATFORM_SLO_DEFINITIONS,
  PROVIDER_CAPACITY_REGISTER,
  SCALE_TIERS_100_1K_10K,
  STORAGE_LIFECYCLE_POLICIES,
  createEmergencyOperationsController,
  evaluateStorageLifecycleDryRun,
  evaluateWorkerScalingStrategy,
  simulateCapacityGrowth,
  simulateInfrastructureFinancials,
  type StoredMediaAssetCandidate,
} from "@/lib/production";

type InfraTab = "baseline" | "workers_scaling" | "ha_emergency" | "storage" | "capacity_finops";

const SAMPLE_DRY_RUN_ASSETS: StoredMediaAssetCandidate[] = [
  {
    assetId: "asset_brand_logo_01",
    assetClass: "customer_upload",
    sizeBytes: 2_400_000,
    ageDays: 240,
    isPinned: false,
    referencedByActiveProject: false,
    referencedByHistoricalExport: false,
    contentSha256: "sha_brand_logo_01",
  },
  {
    assetId: "asset_final_export_te",
    assetClass: "final_output",
    sizeBytes: 18_500_000,
    ageDays: 120,
    isPinned: true,
    referencedByActiveProject: false,
    referencedByHistoricalExport: true,
    contentSha256: "sha_final_te",
  },
  {
    assetId: "asset_orphan_temp_chunk",
    assetClass: "failed_temp",
    sizeBytes: 9_200_000,
    ageDays: 5,
    isPinned: false,
    referencedByActiveProject: false,
    referencedByHistoricalExport: false,
    contentSha256: "sha_orphan_01",
  },
  {
    assetId: "asset_old_intermediate_dup",
    assetClass: "intermediate_render",
    sizeBytes: 6_400_000,
    ageDays: 14,
    isPinned: false,
    referencedByActiveProject: false,
    referencedByHistoricalExport: false,
    contentSha256: "sha_final_te",
  },
];

export function AdminInfrastructureControlCenter() {
  const [tab, setTab] = useState<InfraTab>("baseline");

  // Dry-run worker scaling simulator controls
  const [queuedJobs, setQueuedJobs] = useState(28);
  const [currentWorkers, setCurrentWorkers] = useState(2);
  const [cpuPct, setCpuPct] = useState(74);
  const [providerHeadroomPct, setProviderHeadroomPct] = useState(65);
  const [workerBudgetUsd, setWorkerBudgetUsd] = useState(140);

  // Interactive Emergency Operational Controls (in-session admin preview; persisted table in 000900 draft)
  const emergencyController = useMemo(() => createEmergencyOperationsController(), []);
  const [emergencyState, setEmergencyState] = useState(() => emergencyController.getState());
  const [emergencyLog, setEmergencyLog] = useState(() => emergencyController.getAuditLog());
  const [emergencyReason, setEmergencyReason] = useState(
    "Scheduled provider spike mitigation check",
  );

  // Capacity & FinOps Simulator controls
  const [simUsers, setSimUsers] = useState(1000);
  const [simArpuInr, setSimArpuInr] = useState(499);
  const [simAiCostUsd, setSimAiCostUsd] = useState(0.95);
  const [enableGpuWorkers, setEnableGpuWorkers] = useState(false);

  const scalingPreview = useMemo(
    () =>
      evaluateWorkerScalingStrategy({
        workerPoolName: "ffmpeg-cpu-pool",
        currentWorkers,
        minWorkers: 1,
        maxWorkers: 10,
        queuedJobs,
        oldestQueuedAgeSec: queuedJobs >= 20 ? 105 : 22,
        arrivalRatePerMin: Math.max(1, Math.round(queuedJobs * 0.45)),
        completionRatePerWorkerPerMin: 5,
        avgWorkerCpuPct: cpuPct,
        avgWorkerRamPct: Math.min(95, Math.round(cpuPct * 0.85)),
        providerRateLimitHeadroomPct: providerHeadroomPct,
        cooldownRemainingSec: 0,
        costPerWorkerMonthlyUsd: 28,
        monthlyWorkerBudgetCeilingUsd: workerBudgetUsd,
      }),
    [queuedJobs, currentWorkers, cpuPct, providerHeadroomPct, workerBudgetUsd],
  );

  const storageDryRun = useMemo(() => evaluateStorageLifecycleDryRun(SAMPLE_DRY_RUN_ASSETS), []);
  const customCapacity = useMemo(
    () =>
      simulateCapacityGrowth({ activeUsers: simUsers, enableOptionalGpuWorkers: enableGpuWorkers }),
    [simUsers, enableGpuWorkers],
  );
  const finOpsSim = useMemo(
    () =>
      simulateInfrastructureFinancials({
        activePayingSubscribers: Math.round(simUsers * 0.35),
        arpuInr: simArpuInr,
        avgAiCostPerSubscriberUsd: simAiCostUsd,
        fixedInfraUsd: customCapacity.estimatedFixedInfraUsdPerMonth,
      }),
    [simUsers, simArpuInr, simAiCostUsd, customCapacity.estimatedFixedInfraUsdPerMonth],
  );

  function toggleEmergencyFlag(
    key:
      | "pauseNewChargeableGenerations"
      | "pauseAutomatedWorkflows"
      | "pauseHeavyVideoRenders"
      | "pauseExternalPublishing",
  ) {
    const res = emergencyController.updateControls({
      actorUserId: "admin_operator",
      isAdmin: true,
      reason: emergencyReason || "Admin toggle",
      patch: { [key]: !emergencyState[key] },
    });
    if (res.ok) {
      setEmergencyState(res.state);
      setEmergencyLog(emergencyController.getAuditLog());
    }
  }

  return (
    <Card className="p-6 space-y-5 border-primary/20">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <Server className="h-5 w-5 text-primary" />
            <h2 className="text-lg font-semibold">
              Infrastructure Scaling, High Availability &amp; Capacity Control Center
            </h2>
            <Badge variant="outline" className="text-[10px]">
              Phase 18 · Zero Paid Auto-Provisioning
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            Monitor distributed worker contracts, fair multi-tenant scheduling, dry-run autoscaling,
            storage safety policies, emergency kill switches, and hypothetical 100 / 1,000 / 10,000
            user capacity models.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ["baseline", "Baseline & Roadmap", Layers],
              ["workers_scaling", "Workers & Fair Scaling", Activity],
              ["ha_emergency", "Providers & Emergency", ShieldAlert],
              ["storage", "Storage Lifecycle", HardDrive],
              ["capacity_finops", "Capacity & Infra FinOps", Calculator],
            ] as const
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 border transition ${
                tab === id
                  ? "bg-primary/15 border-primary text-primary"
                  : "border-border/60 text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="h-3.5 w-3.5" />
              {label}
            </button>
          ))}
        </div>
      </div>

      {tab === "baseline" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {CURRENT_INFRASTRUCTURE_BASELINE.map((b) => (
              <div
                key={b.layer}
                className="rounded-xl border border-border/60 bg-background/40 p-3.5 space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold">{b.layer}</span>
                  <Badge variant="secondary" className="text-[10px]">
                    {b.implementationState}
                  </Badge>
                </div>
                <div className="text-[11px] text-muted-foreground">{b.currentProvider}</div>
                <div className="text-[11px] text-amber-400/90">
                  Bottleneck: {b.criticalBottleneck}
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-border/60 p-4 space-y-2.5">
            <div className="text-xs font-semibold flex items-center gap-1.5">
              <Database className="h-4 w-4 text-primary" />
              Seven-Stage Progressive Scaling Roadmap (Cost-Protected)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {INFRA_SCALING_ROADMAP_7_STAGES.map((st) => (
                <div
                  key={st.stage}
                  className="rounded-lg bg-background/50 border border-border/40 p-2.5 text-xs space-y-1"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-medium">
                      Stage {st.stage}: {st.name}
                    </span>
                    <Badge variant={st.stage === 1 ? "default" : "outline"} className="text-[10px]">
                      {st.status}
                    </Badge>
                  </div>
                  <div className="text-[11px] text-muted-foreground">
                    Trigger: {st.triggerThreshold}
                  </div>
                  <div className="text-[11px] text-muted-foreground">{st.scope}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === "workers_scaling" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-5 gap-3">
            <label className="text-xs space-y-1">
              <span className="text-muted-foreground">Queued Jobs</span>
              <input
                type="number"
                min={0}
                max={200}
                value={queuedJobs}
                onChange={(e) => setQueuedJobs(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs"
              />
            </label>
            <label className="text-xs space-y-1">
              <span className="text-muted-foreground">Current Workers</span>
              <input
                type="number"
                min={1}
                max={10}
                value={currentWorkers}
                onChange={(e) => setCurrentWorkers(Number(e.target.value) || 1)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs"
              />
            </label>
            <label className="text-xs space-y-1">
              <span className="text-muted-foreground">Avg CPU %</span>
              <input
                type="number"
                min={0}
                max={100}
                value={cpuPct}
                onChange={(e) => setCpuPct(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs"
              />
            </label>
            <label className="text-xs space-y-1">
              <span className="text-muted-foreground">Provider Quota %</span>
              <input
                type="number"
                min={0}
                max={100}
                value={providerHeadroomPct}
                onChange={(e) => setProviderHeadroomPct(Number(e.target.value) || 0)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs"
              />
            </label>
            <label className="text-xs space-y-1">
              <span className="text-muted-foreground">Worker Budget Ceiling ($)</span>
              <input
                type="number"
                min={28}
                max={1000}
                value={workerBudgetUsd}
                onChange={(e) => setWorkerBudgetUsd(Number(e.target.value) || 28)}
                className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs"
              />
            </label>
          </div>

          <div className="rounded-xl border border-primary/30 bg-primary/5 p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-xs font-semibold">
                Dry-Run Decision:{" "}
                <span className="text-primary font-mono">{scalingPreview.decision}</span>
              </div>
              <div className="text-xs text-muted-foreground">
                {scalingPreview.reasoning.join(" ")}
              </div>
            </div>
            <div className="flex items-center gap-4 text-xs">
              <div>
                <div className="text-muted-foreground">Recommended Workers</div>
                <div className="text-base font-bold">{scalingPreview.recommendedWorkers}</div>
              </div>
              <div>
                <div className="text-muted-foreground">Projected Worker Cost</div>
                <div className="text-base font-bold">
                  ${scalingPreview.projectedMonthlyWorkerCostUsd}/mo
                </div>
              </div>
              <Badge variant="outline">
                autoProvisioned: {String(scalingPreview.autoProvisioned)}
              </Badge>
            </div>
          </div>
        </div>
      )}

      {tab === "ha_emergency" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-red-500/30 bg-red-500/5 p-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <AlertOctagon className="h-4 w-4 text-red-400" />
                <span className="text-xs font-semibold">
                  Emergency Operational Controls (Non-Destructive)
                </span>
              </div>
              <span className="text-[11px] text-muted-foreground">
                Pauses NEW requests only; preserves in-flight settlement &amp; never alters
                balances.
              </span>
            </div>

            <input
              type="text"
              value={emergencyReason}
              onChange={(e) => setEmergencyReason(e.target.value)}
              placeholder="Mandatory audit reason..."
              className="w-full rounded-lg border border-border bg-background px-3 py-1.5 text-xs"
            />

            <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-2">
              {(
                [
                  ["pauseNewChargeableGenerations", "Pause Chargeable Gen"],
                  ["pauseAutomatedWorkflows", "Pause Workflows"],
                  ["pauseHeavyVideoRenders", "Pause Heavy Renders"],
                  ["pauseExternalPublishing", "Pause Publishing"],
                ] as const
              ).map(([field, label]) => {
                const active = emergencyState[field];
                return (
                  <button
                    key={field}
                    type="button"
                    onClick={() => toggleEmergencyFlag(field)}
                    className={`p-2.5 rounded-lg border text-left text-xs transition ${
                      active
                        ? "border-red-500 bg-red-500/15 text-red-300"
                        : "border-border bg-background/60 text-foreground hover:border-primary/40"
                    }`}
                  >
                    <div className="font-medium">{label}</div>
                    <div className="text-[10px] opacity-80 mt-0.5">
                      {active ? "PAUSED (Active)" : "Normal Operation"}
                    </div>
                  </button>
                );
              })}
            </div>

            {emergencyLog.length > 0 && (
              <div className="text-[11px] text-muted-foreground">
                Latest Audit: {emergencyLog[0].eventId} · {emergencyLog[0].reason} (
                {emergencyLog[0].timestampIso})
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {PROVIDER_CAPACITY_REGISTER.map((p) => (
              <div
                key={p.providerId}
                className="rounded-xl border border-border/60 p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{p.displayName}</span>
                  <Badge
                    variant={p.circuitState === "closed" ? "secondary" : "destructive"}
                    className="text-[10px]"
                  >
                    circuit: {p.circuitState}
                  </Badge>
                </div>
                <div className="text-[11px] text-muted-foreground">{p.rateLimitNote}</div>
                <div className="text-[11px] text-emerald-400/90">Fallback: {p.fallbackPolicy}</div>
              </div>
            ))}
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold">High Availability Failure Matrix</div>
            {HA_FAILURE_RECOVERY_MATRIX.map((ha) => (
              <div
                key={ha.scenarioId}
                className="rounded-lg border border-border/50 p-2.5 text-[11px] space-y-0.5"
              >
                <div className="font-medium">
                  {ha.scenarioId}: {ha.failureCondition}
                </div>
                <div className="text-muted-foreground">Protection: {ha.automatedProtection}</div>
                <div className="text-emerald-400/90">Invariant: {ha.dataAndWalletInvariant}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "storage" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/5 p-3.5 text-xs flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="font-semibold">
                Dry-Run Cleanup Analyzer (`dryRunOnly: {String(storageDryRun.dryRunOnly)}`)
              </div>
              <div className="text-muted-foreground text-[11px]">
                Protected {storageDryRun.protectedCount} / {storageDryRun.totalAssetsScanned} assets
                · Customer uploads &amp; historical exports never marked for deletion · Reclaimable
                orphan bytes: {(storageDryRun.reclaimableBytes / (1024 * 1024)).toFixed(2)} MB
              </div>
            </div>
            <Badge variant="outline">
              Dedupe Savings Detectable:{" "}
              {(storageDryRun.duplicateBytesAcrossAssets / (1024 * 1024)).toFixed(2)} MB
            </Badge>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {STORAGE_LIFECYCLE_POLICIES.map((pol) => (
              <div
                key={pol.assetClass}
                className="rounded-lg border border-border/60 p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono font-semibold">{pol.assetClass}</span>
                  <Badge
                    variant={pol.neverAutoDelete ? "default" : "outline"}
                    className="text-[10px]"
                  >
                    {pol.neverAutoDelete ? "Protected Forever" : `${pol.retentionDays}d TTL`}
                  </Badge>
                </div>
                <div className="text-[11px] text-muted-foreground">Tier: {pol.storageTier}</div>
                <div className="text-[11px] text-muted-foreground">{pol.notes}</div>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {MEDIA_DELIVERY_MATRIX.map((d) => (
              <div
                key={d.stage}
                className="rounded-lg border border-border/50 p-3 text-xs space-y-1"
              >
                <div className="flex items-center justify-between">
                  <span className="font-semibold">{d.stage}</span>
                  <Badge variant="secondary" className="text-[10px]">
                    {d.status}
                  </Badge>
                </div>
                <div className="text-[11px] text-muted-foreground">
                  {d.origin} → {d.cdnEdge}
                </div>
                <div className="text-[11px] text-muted-foreground">{d.monthlyEgressNote}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "capacity_finops" && (
        <div className="space-y-4">
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-[11px] text-amber-200">
            Hypothetical Simulation Model Only — projections across 100 / 1,000 / 10,000 users are
            capacity planning formulas, not live production telemetry.
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {SCALE_TIERS_100_1K_10K.map((tier) => (
              <div
                key={tier.scenarioLabel}
                className="rounded-xl border border-border/60 p-3.5 text-xs space-y-1.5"
              >
                <div className="font-semibold text-sm">{tier.scenarioLabel}</div>
                <div className="text-[11px] text-muted-foreground">
                  Renders/mo: <strong>{tier.monthlyMediaRenders.toLocaleString("en-US")}</strong> ·
                  Storage/mo: <strong>{tier.monthlyStorageGrowthGb} GB</strong>
                </div>
                <div className="text-[11px] text-muted-foreground">
                  DB rows/mo: {tier.monthlyDbRowsAdded.toLocaleString("en-US")} · CPU Workers:{" "}
                  {tier.recommendedCpuRenderWorkers}
                </div>
                <div className="text-xs font-semibold text-primary">
                  Est. Fixed Infra: ${tier.estimatedFixedInfraUsdPerMonth}/mo
                </div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-border/60 p-4 space-y-3">
            <div className="text-xs font-semibold">
              Interactive Infrastructure Financial &amp; Scaling Simulator
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <label className="text-xs space-y-1">
                <span className="text-muted-foreground">Total Active Users</span>
                <input
                  type="number"
                  min={10}
                  max={50000}
                  value={simUsers}
                  onChange={(e) => setSimUsers(Number(e.target.value) || 100)}
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs"
                />
              </label>
              <label className="text-xs space-y-1">
                <span className="text-muted-foreground">Paying ARPU (INR)</span>
                <input
                  type="number"
                  min={99}
                  max={9999}
                  value={simArpuInr}
                  onChange={(e) => setSimArpuInr(Number(e.target.value) || 499)}
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs"
                />
              </label>
              <label className="text-xs space-y-1">
                <span className="text-muted-foreground">AI API Cost / Sub (USD)</span>
                <input
                  type="number"
                  step="0.05"
                  min={0}
                  max={25}
                  value={simAiCostUsd}
                  onChange={(e) => setSimAiCostUsd(Number(e.target.value) || 0)}
                  className="w-full rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs"
                />
              </label>
              <label className="text-xs flex items-center gap-2 pt-4">
                <input
                  type="checkbox"
                  checked={enableGpuWorkers}
                  onChange={(e) => setEnableGpuWorkers(e.target.checked)}
                />
                <span>Include Deferred GPU Nodes</span>
              </label>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs pt-1">
              <div className="rounded-lg bg-background/50 p-2.5 border border-border/40">
                <div className="text-muted-foreground text-[11px]">Est. Paying Subs (35%)</div>
                <div className="font-bold">
                  {finOpsSim.activePayingSubscribers.toLocaleString("en-IN")}
                </div>
              </div>
              <div className="rounded-lg bg-background/50 p-2.5 border border-border/40">
                <div className="text-muted-foreground text-[11px]">Gross Revenue</div>
                <div className="font-bold">
                  ₹{finOpsSim.grossMonthlyRevenueInr.toLocaleString("en-IN")}/mo
                </div>
              </div>
              <div className="rounded-lg bg-background/50 p-2.5 border border-border/40">
                <div className="text-muted-foreground text-[11px]">Infra + AI API Cost</div>
                <div className="font-bold">
                  ₹
                  {(
                    finOpsSim.fixedInfrastructureCostInr + finOpsSim.externalAiApiCostInr
                  ).toLocaleString("en-IN")}
                  /mo
                </div>
              </div>
              <div className="rounded-lg bg-background/50 p-2.5 border border-border/40">
                <div className="text-muted-foreground text-[11px]">Operating Margin</div>
                <div className="font-bold text-emerald-400">
                  {finOpsSim.grossMarginPct}% ({finOpsSim.profitabilityStatus})
                </div>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <div className="text-xs font-semibold">
              Platform Service Reliability Objectives (SLOs)
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
              {PLATFORM_SLO_DEFINITIONS.map((s) => (
                <div
                  key={s.sloId}
                  className="rounded-lg border border-border/50 p-2.5 text-[11px] space-y-0.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-semibold">
                      {s.sloId} · {s.serviceArea}
                    </span>
                    <Badge
                      variant={s.severityOnBreach === "critical" ? "destructive" : "secondary"}
                      className="text-[10px]"
                    >
                      {s.severityOnBreach}
                    </Badge>
                  </div>
                  <div className="text-muted-foreground">Target: {s.target}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </Card>
  );
}
