import { useState } from "react";
import { Building2, Lock, ShieldCheck, Users, Wallet } from "lucide-react";
import {
  PROPOSED_ORG_BILLING_CATEGORIES,
  previewProposedSeatSummary,
} from "@/lib/production/enterprise-finops";
import { readPhase17ClientState } from "@/lib/production/workspace-client";

export function EnterpriseBillingPanel() {
  const [state] = useState(() => readPhase17ClientState());
  const seatPreview = previewProposedSeatSummary({
    orgId: "org_prodx_agency",
    authorizedSeats: state.authorizedSeats,
    activeMembersCount: state.members.length,
    pendingInvitationsCount: state.invitations.filter((i) => i.status === "pending").length,
    sharedCreditAllowance: state.orgMonthlyBudgetCredits,
    billingContactEmail: "billing@prodxstore.example",
  });

  return (
    <section className="glass rounded-2xl p-6 border border-border/80 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#7C3AED]/15 text-[#A78BFA] px-2.5 py-0.5 text-[11px] font-semibold">
            <Wallet className="w-3 h-3" /> 34J/34K Shared Organization Wallet & Budget Guardrails (Synthetic Fixture)
          </span>
          <h2 className="text-lg font-bold mt-1.5">{state.organizationName} — Financial Isolation</h2>
          <p className="text-xs text-muted-foreground">
            Personal wallet credits are strictly isolated and never silently mixed with organization balances. Budget allocations are spending limits, not extra spendable credits.
          </p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-[#14B8A6]">
          <ShieldCheck className="w-3.5 h-3.5" /> Personal Credits Protected
        </span>
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl border border-border bg-card/50 p-4">
          <div className="text-xs text-muted-foreground">Shared Available Pool</div>
          <div className="text-2xl font-bold mt-1">{state.orgSharedCreditsAvailable.toLocaleString()} cr</div>
        </div>
        <div className="rounded-xl border border-border bg-card/50 p-4">
          <div className="text-xs text-muted-foreground">Active Reserved Lock</div>
          <div className="text-2xl font-bold mt-1">{state.orgSharedCreditsReserved.toLocaleString()} cr</div>
        </div>
        <div className="rounded-xl border border-border bg-card/50 p-4">
          <div className="text-xs text-muted-foreground flex items-center gap-1">
            <Users className="w-3.5 h-3.5" /> Seat Capacity (Proposal Only)
          </div>
          <div className="text-2xl font-bold mt-1">
            {seatPreview.activeMembersCount} + {seatPreview.pendingInvitationsCount} / {seatPreview.authorizedSeats}
          </div>
        </div>
      </div>

      <div className="space-y-2">
        <div className="text-xs font-semibold flex items-center gap-1.5">
          <Building2 className="w-3.5 h-3.5 text-primary" /> Client Budget Caps (9-Layer Hierarchical Guard)
        </div>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {state.clients.map((cli) => {
            const pct = cli.approvedBudgetCredits > 0 ? Math.min(100, Math.round((cli.usedBudgetCredits / cli.approvedBudgetCredits) * 100)) : 0;
            return (
              <div key={cli.clientId} className="rounded-xl border border-border/70 bg-card/40 p-3 space-y-1.5 text-xs">
                <div className="flex justify-between font-medium">
                  <span className="truncate">{cli.businessName}</span>
                  <span>{cli.usedBudgetCredits}/{cli.approvedBudgetCredits} cr</span>
                </div>
                <div className="h-1.5 rounded-full bg-secondary overflow-hidden">
                  <div className="h-full bg-primary" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="rounded-xl border border-border/70 bg-secondary/20 p-3.5 text-[11px] text-muted-foreground space-y-1">
        <div className="font-semibold text-foreground flex items-center gap-1.5">
          <Lock className="w-3.5 h-3.5 text-amber-400" /> Proposed Commercial Categories (Read-Only — No New Live Plan Created)
        </div>
        <div className="flex flex-wrap gap-2 pt-1">
          {PROPOSED_ORG_BILLING_CATEGORIES.map((cat) => (
            <span key={cat.code} className="rounded border border-border bg-card px-2 py-0.5">
              {cat.label} ({cat.minSeats}+ seats)
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
