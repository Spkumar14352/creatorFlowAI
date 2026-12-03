import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  ShieldCheck,
  Calculator,
  TrendingUp,
  Lock,
  AlertTriangle,
  CheckCircle2,
  Coins,
  ReceiptText,
  Sliders,
  KeyRound,
  FilePlus2,
  ExternalLink,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import {
  computeUnitEconomics,
  runReadOnlyFinancialSimulation,
  createAdminGovernanceService,
  checkSpendCircuitBreaker,
  readPhase09Workspace,
  savePhase09Workspace,
  type AdminRole,
  type Phase09WorkspaceState,
} from "@/lib/production";
import { PLANS } from "@/lib/constants";
import { CREDIT_FLOOR_USD as CATALOG_CREDIT_FLOOR_USD, MARKUP as CATALOG_MARKUP } from "@/lib/model-catalog";
const CATALOG_PLANS = PLANS;

type TabId = "overview" | "simulator" | "proposals" | "limits" | "rbac";

const ADMIN_ROLE_LIST: { role: AdminRole; scope: string; restricted: string }[] = [
  {
    role: "owner_super_admin",
    scope: "All commercial, pricing approvals, refunds, role assignments, limits, & audit inspection.",
    restricted: "Cannot modify own admin role (anti-self-escalation).",
  },
  {
    role: "finance_admin",
    scope: "Business overview, FinOps simulator, propose pricing changes, coupons, refunds & audit view.",
    restricted: "Cannot unilaterally activate pricing changes or assign admin roles.",
  },
  {
    role: "operations_admin",
    scope: "Provider limits, spending circuit breakers, failed render/job recovery & runtime flags.",
    restricted: "Cannot process customer refunds, coupons, or approve pricing.",
  },
  {
    role: "support_admin",
    scope: "View support tickets, customer subscription metadata & read-only commercial overview.",
    restricted: "Denied manual credit refunds, pricing proposals & provider cap mutations.",
  },
  {
    role: "platform_admin",
    scope: "Feature flags, support visibility & readiness verification.",
    restricted: "Denied financial ledger writes, coupons & RBAC role assignment.",
  },
];

export function AdminCommercialControlSuite({
  liveSubscribers,
  liveProjects,
}: {
  liveSubscribers: number;
  liveProjects: number;
}) {
  const [tab, setTab] = useState<TabId>("overview");
  const [workspace, setWorkspace] = useState<Phase09WorkspaceState>(() => readPhase09Workspace());

  // Simulator controls (Read-Only / Hypothetical Only)
  const [simPriceUsd, setSimPriceUsd] = useState(19);
  const [simCredits, setSimCredits] = useState(1000);
  const [simUtilPct, setSimUtilPct] = useState(68);
  const [simCostPerCredit, setSimCostPerCredit] = useState(CATALOG_CREDIT_FLOOR_USD);
  const [simSubs, setSimSubs] = useState(Math.max(10, liveSubscribers || 25));

  // Draft proposal inputs (never mutates active PLANS)
  const [propPlanCode, setPropPlanCode] = useState("creator");
  const [propMonthlyUsd, setPropMonthlyUsd] = useState(19);
  const [propCredits, setPropCredits] = useState(1000);
  const [propRationale, setPropRationale] = useState("Annual creator usage alignment review (Draft)");

  // Spending limit form
  const [maxPerGenUsd, setMaxPerGenUsd] = useState(workspace.spendGuard.maxMicroUsdPerGeneration / 1_000_000);
  const [maxDailyUsd, setMaxDailyUsd] = useState(workspace.spendGuard.maxDailyMicroUsd / 1_000_000);
  const [maxMonthlyUsd, setMaxMonthlyUsd] = useState(workspace.spendGuard.maxMonthlyMicroUsd / 1_000_000);
  const [testRole, setTestRole] = useState<AdminRole>("support_admin");

  const unitEcon = computeUnitEconomics({
    collectedCashUsdCents: 0,
    recognizedRevenueUsdCents: 0,
    refundedUsdCents: 0,
    usageEntries: workspace.usageMeterSamples,
    extraRenderStorageMicroUsd: 0,
  });

  const simResult = runReadOnlyFinancialSimulation({
    proposedPlanPriceUsd: simPriceUsd,
    includedCredits: simCredits,
    expectedCreditUtilizationPct: simUtilPct,
    avgProviderCostPerCreditUsd: simCostPerCredit,
    estimatedRenderCostPerSubUsd: 0.35,
    storageCostPerSubUsd: 0.15,
    gatewayFeePct: 2.0,
    refundRatePct: 2.0,
    activeSubscribers: simSubs,
  });

  const breakerProbe = checkSpendCircuitBreaker(workspace.spendGuard, 100_000);

  const handleSaveLimits = () => {
    const gov = createAdminGovernanceService(workspace.auditLogs);
    const res = gov.executeAuthorizedAction({
      actorUserId: "current-admin",
      actorRole: "owner_super_admin",
      action: "manage_provider_or_limit",
      targetTable: "provider_spending_limits",
      targetId: "global_default",
      reason: `Updated spending ceilings: $${maxPerGenUsd}/gen, $${maxDailyUsd}/day, $${maxMonthlyUsd}/mo`,
      previousSummary: `daily=$${(workspace.spendGuard.maxDailyMicroUsd / 1_000_000).toFixed(2)}`,
      newSummary: `daily=$${maxDailyUsd.toFixed(2)}`,
    });
    if (!res.allowed) {
      toast.error(res.message);
      return;
    }
    const next: Phase09WorkspaceState = {
      ...workspace,
      spendGuard: {
        ...workspace.spendGuard,
        maxMicroUsdPerGeneration: Math.max(50_000, Math.round(maxPerGenUsd * 1_000_000)),
        maxDailyMicroUsd: Math.max(1_000_000, Math.round(maxDailyUsd * 1_000_000)),
        maxMonthlyMicroUsd: Math.max(5_000_000, Math.round(maxMonthlyUsd * 1_000_000)),
      },
      auditLogs: gov.listAuditLogs().slice(0, 40),
    };
    savePhase09Workspace(next);
    setWorkspace(next);
    toast.success("Cost ceilings updated and appended to audit log.");
  };

  const handleToggleCircuitBreaker = () => {
    const nextBreaker = !workspace.spendGuard.circuitBreakerOpen;
    const gov = createAdminGovernanceService(workspace.auditLogs);
    const res = gov.executeAuthorizedAction({
      actorUserId: "current-admin",
      actorRole: "operations_admin",
      action: "manage_provider_or_limit",
      targetTable: "provider_spending_limits",
      targetId: "circuit_breaker",
      reason: `Circuit breaker toggled to ${nextBreaker ? "OPEN (HALT PAID CALLS)" : "CLOSED"}`,
      previousSummary: String(workspace.spendGuard.circuitBreakerOpen),
      newSummary: String(nextBreaker),
    });
    if (!res.allowed) return;
    const next: Phase09WorkspaceState = {
      ...workspace,
      spendGuard: { ...workspace.spendGuard, circuitBreakerOpen: nextBreaker },
      auditLogs: gov.listAuditLogs().slice(0, 40),
    };
    savePhase09Workspace(next);
    setWorkspace(next);
    toast.warning(nextBreaker ? "Provider Circuit Breaker OPENED — billable AI calls paused." : "Provider Circuit Breaker CLOSED.");
  };

  const handleCreateDraftProposal = () => {
    const gov = createAdminGovernanceService(workspace.auditLogs);
    const res = gov.executeAuthorizedAction({
      actorUserId: "finance-reviewer",
      actorRole: "finance_admin",
      action: "propose_pricing_change",
      targetTable: "pricing_plan_proposals",
      targetId: propPlanCode,
      reason: propRationale.trim() || "Pricing review proposal",
      previousSummary: "Live catalog unchanged",
      newSummary: `Draft $${propMonthlyUsd}/mo · ${propCredits} credits`,
    });
    const next: Phase09WorkspaceState = {
      ...workspace,
      pricingProposals: [
        {
          proposalId: `prop_${Date.now()}`,
          targetPlanCode: propPlanCode,
          proposedMonthlyUsd: propMonthlyUsd,
          proposedCredits: propCredits,
          rationale: propRationale.trim() || "Pricing review proposal",
          status: "pending_owner_approval",
          createdAtIso: new Date().toISOString(),
        },
        ...workspace.pricingProposals,
      ],
      auditLogs: gov.listAuditLogs().slice(0, 40),
    };
    savePhase09Workspace(next);
    setWorkspace(next);
    toast.success(res.allowed ? "Draft pricing proposal saved (active customer pricing unchanged)." : res.message);
  };

  const handleRbacDryRun = (action: "issue_refund_or_credit_adjust" | "assign_admin_role") => {
    const gov = createAdminGovernanceService(workspace.auditLogs);
    const res = gov.executeAuthorizedAction({
      actorUserId: "rbac-tester",
      actorRole: testRole,
      action,
      targetTable: action === "assign_admin_role" ? "user_roles" : "credit_ledger",
      targetId: action === "assign_admin_role" ? "rbac-tester" : "tx_refund_test",
      targetUserId: action === "assign_admin_role" ? "rbac-tester" : "cust_demo_01",
      reason: `RBAC Policy Verification (${testRole} -> ${action}) with sk-secret1234567890 redacted`,
    });
    const next: Phase09WorkspaceState = {
      ...workspace,
      auditLogs: gov.listAuditLogs().slice(0, 40),
    };
    savePhase09Workspace(next);
    setWorkspace(next);
    if (res.allowed) toast.success(res.message);
    else toast.error(res.message);
  };

  return (
    <Card className="p-5 space-y-5 border-border/60">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-primary" />
            <h2 className="text-base font-semibold">Screen 25 — Commercial, FinOps, RBAC & Operations Portal</h2>
            <Badge variant="outline" className="text-[10px]">
              API-First · Cost-Controlled
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground mt-0.5">
            Live baseline: {liveSubscribers} paying subscribers · {liveProjects} projects · Credit floor ${CATALOG_CREDIT_FLOOR_USD}/cr ({CATALOG_MARKUP}x floor)
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {[
            { to: "/admin/payments", label: "Razorpay" },
            { to: "/admin/offers", label: "Coupons" },
            { to: "/admin/plan-access", label: "Plan Access" },
            { to: "/admin/agents", label: "Agents" },
            { to: "/admin/readiness", label: "Readiness" },
          ].map((nav) => (
            <Link
              key={nav.to}
              to={nav.to}
              className="inline-flex items-center gap-1 rounded-lg border border-border/60 px-2.5 py-1 text-[11px] font-medium hover:bg-muted/60"
            >
              {nav.label}
              <ExternalLink className="w-3 h-3 opacity-60" />
            </Link>
          ))}
        </div>
      </div>

      {/* Sub-navigation */}
      <div className="flex flex-wrap gap-1.5 border-b border-border/50 pb-3">
        {(
          [
            { id: "overview", label: "FinOps & Unit Economics", icon: TrendingUp },
            { id: "simulator", label: "Read-Only Simulator", icon: Calculator },
            { id: "proposals", label: `Pricing Proposals (${workspace.pricingProposals.length})`, icon: FilePlus2 },
            { id: "limits", label: "Spend Limits & Circuit Breaker", icon: Sliders },
            { id: "rbac", label: `RBAC & Audit (${workspace.auditLogs.length})`, icon: KeyRound },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTab(t.id)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                active ? "bg-primary text-primary-foreground" : "border border-border/60 text-muted-foreground hover:text-foreground"
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              {t.label}
            </button>
          );
        })}
      </div>

      {tab === "overview" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            <div className="rounded-xl border border-border/60 p-3.5 bg-muted/20">
              <div className="text-[11px] text-muted-foreground">Data Completeness (Sample Fixture)</div>
              <div className="text-base font-bold mt-0.5 capitalize">{unitEcon.dataCompleteness}</div>
              <div className="text-[11px] text-muted-foreground">Missing entries: {unitEcon.missingCostEntriesCount}</div>
            </div>
            <div className="rounded-xl border border-border/60 p-3.5 bg-muted/20">
              <div className="text-[11px] text-muted-foreground">Metered Direct AI Cost</div>
              <div className="text-base font-bold mt-0.5">
                ${(unitEcon.directProviderCostMicroUsd / 1_000_000).toFixed(4)}
              </div>
              <div className="text-[11px] text-muted-foreground">Integer micro-USD ledger</div>
            </div>
            <div className="rounded-xl border border-border/60 p-3.5 bg-muted/20">
              <div className="text-[11px] text-muted-foreground">Effective Cost / Credit</div>
              <div className="text-base font-bold mt-0.5">
                {unitEcon.effectiveCostPerCreditMicroUsd !== null
                  ? `$${(unitEcon.effectiveCostPerCreditMicroUsd / 1_000_000).toFixed(5)}`
                  : "Unavailable"}
              </div>
              <div className="text-[11px] text-muted-foreground">Target floor: ${CATALOG_CREDIT_FLOOR_USD}</div>
            </div>
            <div className="rounded-xl border border-border/60 p-3.5 bg-muted/20">
              <div className="text-[11px] text-muted-foreground">Catalog Integrity</div>
              <div className="text-base font-bold mt-0.5 flex items-center gap-1.5 text-emerald-500">
                <CheckCircle2 className="w-4 h-4" /> Locked ({CATALOG_PLANS.length} Plans)
              </div>
              <div className="text-[11px] text-muted-foreground">Existing prices untouched</div>
            </div>
          </div>

          <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 px-3.5 py-2.5 text-[11px] text-muted-foreground flex items-start gap-2">
            <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <span>{unitEcon.disclaimer} Sample meter fixtures (`um_sample_01`, `um_sample_02`) reflect Estimated/Confirmed local telemetry (`INR 0` additional external spend).</span>
          </div>
        </div>
      )}

      {tab === "simulator" && (
        <div className="space-y-4">
          <div className="rounded-xl border border-primary/30 bg-primary/5 px-3.5 py-2 text-xs font-medium flex items-center justify-between">
            <span>Hypothetical Only — Read-Only Financial & Margin Simulator (does NOT mutate live pricing)</span>
            <Badge variant="outline" className="text-[10px]">mutatesLivePricing: false</Badge>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
            <div>
              <label className="text-[11px] text-muted-foreground">Plan Price (USD)</label>
              <Input type="number" value={simPriceUsd} onChange={(e) => setSimPriceUsd(Number(e.target.value) || 0)} className="h-8 mt-1" />
            </div>
            <div>
              <label className="text-[11px] text-muted-foreground">Included Credits</label>
              <Input type="number" value={simCredits} onChange={(e) => setSimCredits(Number(e.target.value) || 0)} className="h-8 mt-1" />
            </div>
            <div>
              <label className="text-[11px] text-muted-foreground">Utilization (%)</label>
              <Input type="number" value={simUtilPct} onChange={(e) => setSimUtilPct(Number(e.target.value) || 0)} className="h-8 mt-1" />
            </div>
            <div>
              <label className="text-[11px] text-muted-foreground">Provider Cost / Cr ($)</label>
              <Input
                type="number"
                step="0.0005"
                value={simCostPerCredit}
                onChange={(e) => setSimCostPerCredit(Number(e.target.value) || 0)}
                className="h-8 mt-1"
              />
            </div>
            <div>
              <label className="text-[11px] text-muted-foreground">Subscribers</label>
              <Input type="number" value={simSubs} onChange={(e) => setSimSubs(Number(e.target.value) || 1)} className="h-8 mt-1" />
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
            <div className="rounded-xl border border-border/60 p-3">
              <div className="text-muted-foreground">Net Recognized Revenue</div>
              <div className="text-base font-bold mt-0.5">${simResult.netRecognizedRevenueUsd.toFixed(2)}</div>
            </div>
            <div className="rounded-xl border border-border/60 p-3">
              <div className="text-muted-foreground">Direct AI + Infra Cost</div>
              <div className="text-base font-bold mt-0.5">${simResult.directAiAndInfraCostUsd.toFixed(2)}</div>
            </div>
            <div className="rounded-xl border border-border/60 p-3">
              <div className="text-muted-foreground">Est. Gross Margin</div>
              <div className={`text-base font-bold mt-0.5 ${simResult.estimatedGrossMarginPct >= 40 ? "text-emerald-500" : "text-amber-500"}`}>
                {simResult.estimatedGrossMarginPct}% (${simResult.estimatedGrossProfitUsd.toFixed(2)})
              </div>
            </div>
            <div className="rounded-xl border border-border/60 p-3">
              <div className="text-muted-foreground">100% Usage Loss Exposure</div>
              <div className="text-base font-bold mt-0.5">
                ${simResult.potentialLossUnder100PctUsageUsd.toFixed(2)}
                {simResult.maxSustainableCreditsAtZeroMargin !== null && (
                  <span className="block text-[10px] font-normal text-muted-foreground">
                    Zero-margin cap: {simResult.maxSustainableCreditsAtZeroMargin} cr/sub
                  </span>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {tab === "proposals" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-end">
            <div>
              <label className="text-[11px] text-muted-foreground">Target Plan</label>
              <select
                value={propPlanCode}
                onChange={(e) => setPropPlanCode(e.target.value)}
                className="mt-1 h-9 w-full rounded-md border border-border/60 bg-background px-2 text-xs"
              >
                {PLANS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} (Active: {p.price}/mo)
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-[11px] text-muted-foreground">Draft USD / mo</label>
              <Input type="number" value={propMonthlyUsd} onChange={(e) => setPropMonthlyUsd(Number(e.target.value) || 0)} className="h-9 mt-1" />
            </div>
            <div>
              <label className="text-[11px] text-muted-foreground">Draft Credits</label>
              <Input type="number" value={propCredits} onChange={(e) => setPropCredits(Number(e.target.value) || 0)} className="h-9 mt-1" />
            </div>
            <Button size="sm" onClick={handleCreateDraftProposal} className="h-9">
              Save Draft Proposal (Requires Approval)
            </Button>
          </div>
          <Input
            value={propRationale}
            onChange={(e) => setPropRationale(e.target.value)}
            placeholder="Proposal rationale (never touches active production catalog)"
            className="text-xs"
          />

          <div className="space-y-2">
            {workspace.pricingProposals.length === 0 ? (
              <div className="text-xs text-muted-foreground py-3">No draft pricing proposals recorded yet. Live pricing remains untouched.</div>
            ) : (
              workspace.pricingProposals.map((p) => (
                <div key={p.proposalId} className="rounded-lg border border-border/60 px-3 py-2 flex items-center justify-between text-xs">
                  <div>
                    <span className="font-semibold uppercase">{p.targetPlanCode}</span> · Draft ${p.proposedMonthlyUsd}/mo · {p.proposedCredits} credits —{" "}
                    <span className="text-muted-foreground">{p.rationale}</span>
                  </div>
                  <Badge variant="outline" className="text-[10px]">
                    {p.status}
                  </Badge>
                </div>
              ))
            )}
          </div>
        </div>
      )}

      {tab === "limits" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-[11px] text-muted-foreground">Max Cost / Generation (USD)</label>
              <Input type="number" step="0.05" value={maxPerGenUsd} onChange={(e) => setMaxPerGenUsd(Number(e.target.value) || 0.05)} className="h-9 mt-1" />
            </div>
            <div>
              <label className="text-[11px] text-muted-foreground">Daily Global Limit (USD)</label>
              <Input type="number" value={maxDailyUsd} onChange={(e) => setMaxDailyUsd(Number(e.target.value) || 1)} className="h-9 mt-1" />
            </div>
            <div>
              <label className="text-[11px] text-muted-foreground">Monthly Global Limit (USD)</label>
              <Input type="number" value={maxMonthlyUsd} onChange={(e) => setMaxMonthlyUsd(Number(e.target.value) || 5)} className="h-9 mt-1" />
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-border/60 p-3.5">
            <div className="text-xs">
              <div className="font-semibold flex items-center gap-1.5">
                <Lock className="w-3.5 h-3.5 text-primary" />
                Circuit Breaker Status: {workspace.spendGuard.circuitBreakerOpen ? "OPEN (Billable Calls Halted)" : "CLOSED (Guarded)"}
              </div>
              <div className="text-muted-foreground mt-0.5">
                Probe ($0.10 request): {breakerProbe.allowed ? "Allowed within ceiling" : breakerProbe.reason}
              </div>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={handleToggleCircuitBreaker}>
                {workspace.spendGuard.circuitBreakerOpen ? "Close Circuit Breaker" : "Trip Circuit Breaker"}
              </Button>
              <Button size="sm" onClick={handleSaveLimits}>
                Save Ceilings
              </Button>
            </div>
          </div>
        </div>
      )}

      {tab === "rbac" && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
            {ADMIN_ROLE_LIST.map((r) => (
              <div key={r.role} className="rounded-xl border border-border/60 p-3 text-xs space-y-1">
                <div className="font-semibold flex items-center justify-between">
                  <span className="font-mono text-primary">{r.role}</span>
                  <Coins className="w-3.5 h-3.5 text-muted-foreground" />
                </div>
                <div className="text-muted-foreground">{r.scope}</div>
                <div className="text-[11px] text-amber-500/90">{r.restricted}</div>
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-border/60 p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2">
              <ReceiptText className="w-4 h-4 text-primary" />
              <span>Test Least-Privilege Policy as:</span>
              <select
                value={testRole}
                onChange={(e) => setTestRole(e.target.value as AdminRole)}
                className="rounded border border-border/60 bg-background px-2 py-1 text-xs"
              >
                {ADMIN_ROLE_LIST.map((r) => (
                  <option key={r.role} value={r.role}>
                    {r.role}
                  </option>
                ))}
              </select>
            </div>
            <div className="flex gap-2">
              <Button size="sm" variant="outline" onClick={() => handleRbacDryRun("issue_refund_or_credit_adjust")}>
                Simulate Refund Action
              </Button>
              <Button size="sm" variant="outline" onClick={() => handleRbacDryRun("assign_admin_role")}>
                Simulate Self Role Escalation
              </Button>
            </div>
          </div>

          <div className="space-y-1.5 max-h-48 overflow-auto">
            {workspace.auditLogs.map((log) => (
              <div key={log.auditId} className="rounded-lg border border-border/50 px-3 py-2 text-[11px] flex items-center justify-between gap-2">
                <div className="truncate">
                  <span className="font-mono font-semibold">{log.actorRole}</span> · <span className="text-primary">{log.action}</span> —{" "}
                  <span className="text-muted-foreground">{log.reason}</span>
                </div>
                <Badge variant={log.outcome === "allowed" ? "default" : "destructive"} className="text-[10px] shrink-0">
                  {log.outcome}
                </Badge>
              </div>
            ))}
          </div>
        </div>
      )}
    </Card>
  );
}
