/**
 * Phase 14 — Screen 25 Growth & Marketing Control Suite (§§7, 11, 12, 16–24, 29).
 *
 * Strictly Admin-only panel mounted inside `/_authenticated/admin/`.
 * Guardrails:
 *  - Displays honest recorded user/project/subscriber counts from Supabase alongside
 *    "Unavailable" notices where external traffic analytics are not yet connected.
 *  - Clearly labels Referrals & Affiliates as `INACTIVE — Pending Commercial Policy Approval`.
 *  - Keeps the Growth Financial Simulator strictly read-only (`HYPOTHETICAL`).
 */
import { useState } from "react";
import { TrendingUp, Calendar, Megaphone, Users, Gift, Mail, BarChart3, Calculator, ShieldAlert } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  CREATORFLOW_BRAND_POSITIONING,
  MARKETING_WORKFLOW_TEMPLATES,
  THIRTY_DAY_ORGANIC_CALENDAR,
  INITIAL_VERIFIED_BLOG_ARTICLES,
  computeGrowthCohortMetrics,
  simulateGrowthEconomics,
} from "@/lib/production";

type GrowthTab =
  | "overview"
  | "calendar_30"
  | "studio_approvals"
  | "blog_seo_leads"
  | "referrals_affiliates"
  | "email_lifecycle"
  | "simulator";

export function AdminGrowthControlSuite({
  recordedUsers,
  recordedProjects,
  recordedSubscribers,
}: {
  recordedUsers: number;
  recordedProjects: number;
  recordedSubscribers: number;
}) {
  const [tab, setTab] = useState<GrowthTab>("overview");
  const [langFilter, setLangFilter] = useState<"all" | "en" | "te" | "hi">("all");
  const [weekFilter, setWeekFilter] = useState<0 | 1 | 2 | 3 | 4>(0);

  // Read-only growth simulator inputs
  const [visitors, setVisitors] = useState(2000);
  const [regPct, setRegPct] = useState(5);
  const [paidPct, setPaidPct] = useState(8);
  const [avgSubUsd, setAvgSubUsd] = useState(19);
  const [directCostUsd, setDirectCostUsd] = useState(4.5);
  const [mktBudgetUsd, setMktBudgetUsd] = useState(0);

  const sim = simulateGrowthEconomics({
    monthlyVisitors: visitors,
    registrationConversionPct: regPct,
    activationPct: 45,
    paidConversionPct: paidPct,
    avgSubscriptionUsd: avgSubUsd,
    avgDirectServiceCostUsd: directCostUsd,
    marketingBudgetUsd: mktBudgetUsd,
    affiliateCommissionPct: 0,
    referralRewardExpenseUsd: 0,
    monthlyChurnPct: 5,
  });

  const cohortSample = computeGrowthCohortMetrics({
    isSyntheticTest: false,
    eligibleVisitors: 0, // Web analytics pixel not yet wired -> safely null
    registrations: recordedUsers,
    activatedUsers: recordedProjects > 0 ? Math.min(recordedUsers, recordedProjects) : 0,
    payingCustomers: recordedSubscribers,
    openingCustomers: recordedSubscribers,
    churnedCustomers: 0,
    acquisitionExpenditureUsd: 0,
    attributableRevenueUsd: 0,
  });

  const filteredCalendar = THIRTY_DAY_ORGANIC_CALENDAR.filter((d) => {
    if (langFilter !== "all" && d.language !== langFilter) return false;
    if (weekFilter !== 0 && d.week !== weekFilter) return false;
    return true;
  });

  return (
    <section className="glass rounded-2xl p-6 border border-[color:var(--neon-purple)]/40 space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="text-[11px] uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
            <TrendingUp className="w-3.5 h-3.5 text-primary" /> Phase 14 · Admin-Only Organic Growth &amp; Acquisition Center
          </div>
          <h2 className="text-xl font-bold mt-0.5">Growth, Content Marketing &amp; Conversion Suite</h2>
          <p className="text-xs text-muted-foreground mt-0.5">
            {CREATORFLOW_BRAND_POSITIONING.productName} by {CREATORFLOW_BRAND_POSITIONING.parentBrand} — Real DB counts shown honestly; unavailable analytics stay blank/null; zero external spend active.
          </p>
        </div>
        <Badge variant="outline" className="text-amber-300 border-amber-500/40">
          Referrals &amp; Affiliates: INACTIVE (Pending Policy)
        </Badge>
      </div>

      <div className="flex flex-wrap gap-1.5 text-xs">
        {[
          ["overview", "Growth Overview", BarChart3],
          ["calendar_30", "30-Day Organic Plan", Calendar],
          ["studio_approvals", "Marketing Studio & Templates", Megaphone],
          ["blog_seo_leads", "Blog, SEO & Consent Leads", Users],
          ["referrals_affiliates", "Referrals & Affiliates (Inactive)", Gift],
          ["email_lifecycle", "Email & Lifecycle (Mock Safe)", Mail],
          ["simulator", "Growth Simulator (Hypothetical)", Calculator],
        ].map(([id, label, Icon]) => {
          const IconComp = Icon as typeof BarChart3;
          return (
            <button
              key={id as string}
              type="button"
              onClick={() => setTab(id as GrowthTab)}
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

      {tab === "overview" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
          <Card className="p-4 bg-white/5 border-border/50">
            <div className="text-muted-foreground">Recorded Users (DB)</div>
            <div className="text-2xl font-bold mt-1">{recordedUsers}</div>
          </Card>
          <Card className="p-4 bg-white/5 border-border/50">
            <div className="text-muted-foreground">Projects Created (DB)</div>
            <div className="text-2xl font-bold mt-1">{recordedProjects}</div>
          </Card>
          <Card className="p-4 bg-white/5 border-border/50">
            <div className="text-muted-foreground">Paid Subscribers (DB)</div>
            <div className="text-2xl font-bold mt-1">{recordedSubscribers}</div>
          </Card>
          <Card className="p-4 bg-white/5 border-border/50">
            <div className="text-muted-foreground">Website-to-Reg Conversion</div>
            <div className="text-lg font-semibold text-amber-300 mt-1">
              {cohortSample.websiteToRegistrationPct === null ? "Unavailable (No visitor pixel)" : `${cohortSample.websiteToRegistrationPct}%`}
            </div>
          </Card>
        </div>
      )}

      {tab === "calendar_30" && (
        <div className="space-y-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <select
              value={weekFilter}
              onChange={(e) => setWeekFilter(Number(e.target.value) as 0 | 1 | 2 | 3 | 4)}
              className="rounded-lg border border-border bg-secondary px-2.5 py-1.5"
            >
              <option value={0}>All 4 Weeks (30 Days)</option>
              <option value={1}>Week 1 — Awareness</option>
              <option value={2}>Week 2 — Education &amp; Demos</option>
              <option value={3}>Week 3 — Multilingual Tutorials</option>
              <option value={4}>Week 4 — Conversion &amp; Activation</option>
            </select>
            <select
              value={langFilter}
              onChange={(e) => setLangFilter(e.target.value as "all" | "en" | "te" | "hi")}
              className="rounded-lg border border-border bg-secondary px-2.5 py-1.5"
            >
              <option value="all">All Languages (EN / TE / HI)</option>
              <option value="en">English Only</option>
              <option value="te">Telugu Only</option>
              <option value="hi">Hindi Only</option>
            </select>
            <span className="text-muted-foreground">Editable draft template — requires explicit human approval per item.</span>
          </div>
          <div className="max-h-72 overflow-y-auto rounded-xl border border-border/60 divide-y divide-border/40">
            {filteredCalendar.map((item) => (
              <div key={item.day} className="p-3 flex flex-wrap items-center justify-between gap-2">
                <div>
                  <span className="font-semibold text-foreground">Day {item.day} ({item.weekdayPlan} · {item.language.toUpperCase()})</span>
                  <div className="text-muted-foreground">{item.topic}</div>
                </div>
                <Badge variant="outline">${item.estimatedSpendUsd} · Approval Required</Badge>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "studio_approvals" && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {MARKETING_WORKFLOW_TEMPLATES.map((t) => (
            <div key={t.id} className="rounded-xl border border-border/60 bg-white/5 p-3 space-y-1">
              <div className="font-semibold flex items-center justify-between">
                <span>{t.name}</span>
                <Badge variant="outline">{t.targetFormat}</Badge>
              </div>
              <div className="text-muted-foreground">{t.stages.join(" -> ")}</div>
              <div className="text-emerald-300">{t.estimatedAiSpendNote}</div>
            </div>
          ))}
        </div>
      )}

      {tab === "blog_seo_leads" && (
        <div className="space-y-3 text-xs">
          <div className="font-medium text-foreground">Published Public Articles ({INITIAL_VERIFIED_BLOG_ARTICLES.length} human-reviewed)</div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            {INITIAL_VERIFIED_BLOG_ARTICLES.map((a) => (
              <div key={a.articleId} className="rounded-xl border border-border/60 bg-white/5 p-3 space-y-1">
                <div className="font-semibold">{a.title}</div>
                <div className="text-muted-foreground">/{a.slug}</div>
                <Badge variant="secondary">Status: {a.status}</Badge>
              </div>
            ))}
          </div>
          <div className="text-muted-foreground">Public lead opt-ins &amp; feature waitlists live cleanly on `/blog` and enforce explicit marketing consent checkboxes.</div>
        </div>
      )}

      {tab === "referrals_affiliates" && (
        <div className="rounded-xl border border-amber-500/30 bg-amber-500/5 p-4 text-xs space-y-2">
          <div className="font-semibold text-amber-300 flex items-center gap-1.5">
            <ShieldAlert className="w-4 h-4" /> Commercial Reward &amp; Commission Policies Currently Disabled
          </div>
          <p className="text-muted-foreground">
            Referral code attribution, self-referral blocking, duplicate claim guards, and server-verified affiliate refund reversals are built &amp; unit-tested cleanly, with real production credit rewards and cash payouts locked at `0` until approved by ProdXStore commercial policy.
          </p>
        </div>
      )}

      {tab === "email_lifecycle" && (
        <div className="rounded-xl border border-border/60 bg-white/5 p-4 text-xs space-y-1.5">
          <div className="font-semibold">Transactional vs Consent-Based Marketing Emails (Preview Only)</div>
          <p className="text-muted-foreground">
            Transactional signup/recovery/receipt emails remain strictly separated from promotional newsletters. Live marketing dispatch is held off (`0` emails sent automatically); unsubscribe &amp; suppression checks block opted-out recipients cleanly.
          </p>
        </div>
      )}

      {tab === "simulator" && (
        <div className="space-y-4 text-xs">
          <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 px-3 py-2 text-amber-200 font-medium">
            HYPOTHETICAL READ-ONLY SIMULATOR — Does not alter live subscription prices or authorize marketing spend.
          </div>
          <div className="grid grid-cols-2 md:grid-cols-6 gap-2">
            <label className="space-y-1">
              <span className="text-muted-foreground">Visitors/mo</span>
              <input type="number" value={visitors} onChange={(e) => setVisitors(Number(e.target.value) || 0)} className="w-full rounded border border-border bg-secondary px-2 py-1" />
            </label>
            <label className="space-y-1">
              <span className="text-muted-foreground">Reg %</span>
              <input type="number" value={regPct} onChange={(e) => setRegPct(Number(e.target.value) || 0)} className="w-full rounded border border-border bg-secondary px-2 py-1" />
            </label>
            <label className="space-y-1">
              <span className="text-muted-foreground">Paid % of Reg</span>
              <input type="number" value={paidPct} onChange={(e) => setPaidPct(Number(e.target.value) || 0)} className="w-full rounded border border-border bg-secondary px-2 py-1" />
            </label>
            <label className="space-y-1">
              <span className="text-muted-foreground">ARPU ($)</span>
              <input type="number" value={avgSubUsd} onChange={(e) => setAvgSubUsd(Number(e.target.value) || 0)} className="w-full rounded border border-border bg-secondary px-2 py-1" />
            </label>
            <label className="space-y-1">
              <span className="text-muted-foreground">Direct Cost ($)</span>
              <input type="number" value={directCostUsd} onChange={(e) => setDirectCostUsd(Number(e.target.value) || 0)} className="w-full rounded border border-border bg-secondary px-2 py-1" />
            </label>
            <label className="space-y-1">
              <span className="text-muted-foreground">Mkt Budget ($)</span>
              <input type="number" value={mktBudgetUsd} onChange={(e) => setMktBudgetUsd(Number(e.target.value) || 0)} className="w-full rounded border border-border bg-secondary px-2 py-1" />
            </label>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <Card className="p-3 bg-white/5 border-border/50">
              <div className="text-muted-foreground">Hypothetical Regs</div>
              <div className="text-lg font-bold">{sim.newRegisteredUsers}</div>
            </Card>
            <Card className="p-3 bg-white/5 border-border/50">
              <div className="text-muted-foreground">Hypothetical Paying</div>
              <div className="text-lg font-bold">{sim.newPayingCustomers}</div>
            </Card>
            <Card className="p-3 bg-white/5 border-border/50">
              <div className="text-muted-foreground">Hypothetical MRR Added</div>
              <div className="text-lg font-bold">${sim.mrrAddedUsd}</div>
            </Card>
            <Card className="p-3 bg-white/5 border-border/50">
              <div className="text-muted-foreground">Simulated Contribution</div>
              <div className="text-lg font-bold text-emerald-400">${sim.estimatedNetContributionUsd}</div>
            </Card>
          </div>
        </div>
      )}
    </section>
  );
}
