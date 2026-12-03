import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight, CheckCircle2, Clock, Sparkles, Video, Layers, Brain, Cpu, Share2 } from "lucide-react";
import { PublicShell } from "@/components/public-shell";
import { Badge } from "@/components/ui/badge";
import { VERIFIED_PUBLIC_FEATURES, type PublicFeatureSpec } from "@/lib/production";

export const Route = createFileRoute("/features")({
  head: () => ({
    meta: [
      { title: "Features — CreatorFlowAI by ProdXStore" },
      {
        name: "description",
        content:
          "Explore verified CreatorFlowAI V2 capabilities: Script & Storyboard, Documentary Studio, Professional Timeline, Thumbnails, Carousels, Telugu/Hindi/English Subtitles & Export Packaging.",
      },
      { property: "og:title", content: "Features — CreatorFlowAI by ProdXStore" },
      { property: "og:description", content: "Honest studio capabilities from script and timeline editing to ready-to-publish packages." },
    ],
  }),
  component: FeaturesPage,
});

const CATEGORY_SECTIONS: ReadonlyArray<{
  id: PublicFeatureSpec["category"];
  title: string;
  subtitle: string;
  icon: typeof Video;
}> = [
  { id: "ai_production", title: "AI Content Production", subtitle: "Structured scripts, documentaries, images & characters.", icon: Video },
  { id: "media_editing", title: "Professional Media Editing", subtitle: "Non-destructive timeline, audio mix, thumbnails, carousels & subtitles.", icon: Layers },
  { id: "intelligence", title: "Content Intelligence", subtitle: "Research briefs & Virtual Vault grounding.", icon: Brain },
  { id: "automation", title: "Organization & Automation", subtitle: "Media Library DAM, Templates, Brand Kits & Content Series.", icon: Cpu },
  { id: "distribution", title: "Export & Distribution", subtitle: "FFprobe-validated exports, human approval hash locks & staged social publishing.", icon: Share2 },
];

function FeaturesPage() {
  return (
    <PublicShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-14 space-y-16">
        <header className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full glass text-xs text-muted-foreground">
            <Sparkles className="w-3.5 h-3.5 text-primary" /> Verified Studio Capabilities
          </div>
          <h1 className="text-4xl md:text-6xl font-bold tracking-tight leading-tight">
            Built as a complete <span className="gradient-text">production pipeline</span>
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground">
            Every feature below reflects current implemented CreatorFlowAI V2 studios and transparent availability status — with zero unverified promises.
          </p>
          <div className="pt-2 flex flex-wrap justify-center gap-3">
            <Link to="/auth" search={{ mode: "signup" }} className="rounded-xl gradient-primary px-6 py-3 text-sm font-semibold text-white shadow-[var(--shadow-glow)]">
              Create Free Account <ArrowRight className="inline w-4 h-4 ml-1" />
            </Link>
            <Link to="/pricing" className="rounded-xl border border-border bg-secondary px-6 py-3 text-sm font-semibold">
              View Plans &amp; Credits
            </Link>
          </div>
        </header>

        <div className="space-y-14">
          {CATEGORY_SECTIONS.map((sec) => {
            const Icon = sec.icon;
            const items = VERIFIED_PUBLIC_FEATURES.filter((f) => f.category === sec.id);
            return (
              <section key={sec.id} className="space-y-5">
                <div className="flex items-center gap-3 border-b border-border/60 pb-3">
                  <div className="h-9 w-9 rounded-xl bg-primary/15 text-primary flex items-center justify-center">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <h2 className="text-xl font-bold">{sec.title}</h2>
                    <p className="text-xs text-muted-foreground">{sec.subtitle}</p>
                  </div>
                </div>

                <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
                  {items.map((item) => (
                    <div key={item.id} className="glass rounded-2xl p-6 border border-border/60 flex flex-col justify-between space-y-4">
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <Badge
                            variant="outline"
                            className={`text-[10px] ${
                              item.badge === "operational"
                                ? "border-emerald-500/40 text-emerald-500"
                                : "border-amber-500/40 text-amber-500"
                            }`}
                          >
                            {item.badge === "operational" ? (
                              <CheckCircle2 className="w-3 h-3 mr-1" />
                            ) : (
                              <Clock className="w-3 h-3 mr-1" />
                            )}
                            {item.badgeLabel}
                          </Badge>
                        </div>
                        <h3 className="text-lg font-semibold">{item.title}</h3>
                        <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{item.summary}</p>
                      </div>

                      <div className="pt-3 border-t border-border/40 flex items-center justify-between text-xs">
                        <span className="text-muted-foreground truncate pr-2">{item.useCases.join(" · ")}</span>
                        <Link to={item.ctaPath} className="text-primary font-semibold hover:underline shrink-0">
                          {item.ctaLabel} →
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            );
          })}
        </div>

        <section className="glass rounded-3xl p-8 text-center space-y-3 border border-border/60">
          <h2 className="text-2xl font-bold">Need detailed workflow docs?</h2>
          <p className="text-sm text-muted-foreground max-w-xl mx-auto">
            Browse step-by-step guides for scripts, timelines, Telugu/Hindi subtitles, and Razorpay billing in our Help Center.
          </p>
          <Link to="/help" className="inline-flex rounded-xl border border-border bg-secondary px-5 py-2.5 text-sm font-semibold hover:bg-accent">
            Open Help Center
          </Link>
        </section>
      </div>
    </PublicShell>
  );
}
