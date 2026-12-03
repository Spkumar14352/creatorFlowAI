import { createFileRoute, Link } from "@tanstack/react-router";
import { CheckCircle2, AlertTriangle, ArrowRight, Globe2, Sparkles } from "lucide-react";
import { PublicShell } from "@/components/public-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import {
  CREATORFLOW_BRAND_POSITIONING,
  SEO_USE_CASE_TEMPLATES,
} from "@/lib/production";

export const Route = createFileRoute("/use-cases")({
  head: () => ({
    meta: [
      { title: "Creator Use Cases: YouTube, Telugu, Hindi & Thumbnails — CreatorFlowAI" },
      {
        name: "description",
        content: "Explore how YouTubers, Telugu & Hindi educators, documentary makers, and B2B creators use CreatorFlowAI by ProdXStore with verified capabilities and transparent limits.",
      },
    ],
  }),
  component: UseCasesPage,
});

function UseCasesPage() {
  return (
    <PublicShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-14">
        <header className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass text-xs text-muted-foreground">
            <Sparkles className="w-3.5 h-3.5 text-primary" /> {CREATORFLOW_BRAND_POSITIONING.parentBrand} Solution Architecture
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
            Purpose-Built Workflows for Every Creator Segment
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base">
            {CREATORFLOW_BRAND_POSITIONING.primaryPositioning} Every workflow below distinguishes live capabilities from staged platform integrations.
          </p>
        </header>

        <section className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {SEO_USE_CASE_TEMPLATES.map((tpl) => (
            <Card key={tpl.slug} className="p-6 sm:p-7 space-y-5 border-border/60 glass">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Badge variant="outline" className="text-[11px]">{tpl.segment}</Badge>
                <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                  <Globe2 className="w-3.5 h-3.5 text-primary" /> {tpl.languageFocus}
                </span>
              </div>

              <div>
                <h2 className="text-xl font-bold">{tpl.title}</h2>
                <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">{tpl.summary}</p>
              </div>

              <div className="space-y-2 text-xs">
                <div className="font-semibold text-emerald-400">Verified Live Capabilities</div>
                <ul className="space-y-1.5 text-muted-foreground">
                  {tpl.verifiedCapabilities.map((cap) => (
                    <li key={cap} className="flex items-start gap-2">
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 mt-0.5 shrink-0" />
                      <span>{cap}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="rounded-xl bg-secondary/40 border border-border/50 p-3.5 space-y-1.5 text-xs">
                <div className="font-semibold text-foreground">Example Studio Sequence</div>
                <div className="flex flex-wrap items-center gap-1.5 text-muted-foreground">
                  {tpl.workflowSteps.map((st, idx) => (
                    <span key={st} className="inline-flex items-center gap-1.5">
                      <span className="rounded bg-background/80 px-2 py-0.5 border border-border/50">{st}</span>
                      {idx < tpl.workflowSteps.length - 1 && <span>→</span>}
                    </span>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5 text-xs">
                <div className="font-semibold text-amber-300 flex items-center gap-1.5">
                  <AlertTriangle className="w-3.5 h-3.5" /> Disclosed Limitations
                </div>
                <ul className="space-y-1 text-muted-foreground list-disc pl-4">
                  {tpl.honestLimitations.map((lim) => (
                    <li key={lim}>{lim}</li>
                  ))}
                </ul>
              </div>

              <div className="border-t border-border/50 pt-3 text-xs space-y-1">
                <div className="font-medium text-foreground">FAQ: {tpl.faq.q}</div>
                <div className="text-muted-foreground">{tpl.faq.a}</div>
              </div>
            </Card>
          ))}
        </section>

        <section className="glass rounded-3xl p-8 border border-border/60 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-1.5 max-w-xl">
            <h2 className="text-2xl font-bold">Ready to Build Your First Project?</h2>
            <p className="text-sm text-muted-foreground">
              Explore transparent pricing or read bilingual tutorials in our Blog &amp; Resource Center.
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/blog" className="rounded-xl border border-border px-5 py-2.5 text-sm font-medium hover:bg-secondary/60">
              Read Blog &amp; Guides
            </Link>
            <Link to="/auth" search={{ mode: "signup" }} className="rounded-xl gradient-primary text-white px-5 py-2.5 text-sm font-semibold inline-flex items-center gap-2">
              Start Free Account <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </section>
      </div>
    </PublicShell>
  );
}
