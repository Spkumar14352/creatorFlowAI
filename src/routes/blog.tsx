import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { BookOpen, Search, CheckCircle2, Mail, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { PublicShell } from "@/components/public-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  INITIAL_VERIFIED_BLOG_ARTICLES,
  createLeadStore,
  parseSafeAttributionParams,
  type MarketingArticleRecord,
} from "@/lib/production";

export const Route = createFileRoute("/blog")({
  head: () => ({
    meta: [
      { title: "Blog & Creator Resources — CreatorFlowAI by ProdXStore" },
      {
        name: "description",
        content: "Educational tutorials, Telugu & Hindi video production guides, workflow tips, and transparent credit updates from CreatorFlowAI by ProdXStore.",
      },
      { property: "og:title", content: "CreatorFlowAI Blog & Resources" },
      { property: "og:type", content: "website" },
    ],
  }),
  component: BlogResourcesPage,
});

const localLeadStore = createLeadStore();

function BlogResourcesPage() {
  const [query, setQuery] = useState("");
  const [catFilter, setCatFilter] = useState<string>("all");
  const [activeSlug, setActiveSlug] = useState<string>(INITIAL_VERIFIED_BLOG_ARTICLES[0].slug);

  // Consent lead & waitlist state
  const [leadEmail, setLeadEmail] = useState("");
  const [leadName, setLeadName] = useState("");
  const [leadLang, setLeadLang] = useState<"en" | "te" | "hi">("en");
  const [waitlistFeature, setWaitlistFeature] = useState("none");
  const [consentChecked, setConsentChecked] = useState(false);
  const [submittedNote, setSubmittedNote] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return INITIAL_VERIFIED_BLOG_ARTICLES.filter((a) => {
      if (a.status !== "published") return false;
      if (catFilter !== "all" && a.category !== catFilter) return false;
      if (!q) return true;
      return (
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [query, catFilter]);

  const activeArticle: MarketingArticleRecord =
    filtered.find((a) => a.slug === activeSlug) ?? filtered[0] ?? INITIAL_VERIFIED_BLOG_ARTICLES[0];

  function handleLeadSubmit(e: React.FormEvent) {
    e.preventDefault();
    const utm =
      typeof window !== "undefined"
        ? parseSafeAttributionParams(Object.fromEntries(new URLSearchParams(window.location.search)))
        : parseSafeAttributionParams({});

    const res = localLeadStore.captureLead({
      email: leadEmail,
      name: leadName || null,
      preferredLanguage: leadLang,
      creatorCategory: "creator_blog_reader",
      productInterest: waitlistFeature === "none" ? "organic_tutorials" : waitlistFeature,
      acquisitionSource: utm.utm_source,
      campaignRef: utm.utm_campaign === "unattributed" ? "blog_resources" : utm.utm_campaign,
      marketingConsent: consentChecked,
      waitlistFeature: waitlistFeature === "none" ? null : waitlistFeature,
    });
    if (!res.ok) {
      toast.error(res.error);
      return;
    }
    setSubmittedNote(
      `Saved ${res.lead.email} (${res.lead.preferredLanguage.toUpperCase()}) with explicit opt-in consent. Zero external emails are dispatched automatically.`,
    );
    setLeadEmail("");
    setLeadName("");
    toast.success("Subscribed with explicit consent.");
  }

  return (
    <PublicShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-12">
        <header className="text-center max-w-3xl mx-auto space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full glass text-xs text-muted-foreground">
            <BookOpen className="w-3.5 h-3.5 text-primary" /> CreatorFlowAI Editorial &amp; Product Guides
          </div>
          <h1 className="text-4xl md:text-5xl font-bold tracking-tight">
            Workflow Guides for Modern Creators
          </h1>
          <p className="text-muted-foreground text-sm sm:text-base">
            Practical, human-reviewed guides on non-destructive editing, Telugu &amp; Hindi workflows, deterministic exports, and transparent credit economics.
          </p>
          <div className="max-w-md mx-auto relative">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search Telugu, FlowEditor, credits..."
              className="pl-10"
            />
          </div>
          <div className="flex flex-wrap justify-center gap-2 pt-1 text-xs">
            {[
              ["all", "All Guides"],
              ["telugu_guide", "Telugu Guides"],
              ["tutorial", "Tutorials"],
              ["product_update", "Product Updates"],
            ].map(([id, label]) => (
              <button
                key={id}
                type="button"
                onClick={() => setCatFilter(id)}
                className={`px-3 py-1.5 rounded-full border transition ${
                  catFilter === id
                    ? "bg-primary text-primary-foreground border-primary"
                    : "border-border text-muted-foreground hover:text-foreground"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </header>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-3">
            {filtered.map((art) => (
              <button
                key={art.articleId}
                type="button"
                onClick={() => setActiveSlug(art.slug)}
                className={`w-full text-left rounded-2xl p-4 border transition ${
                  activeArticle.articleId === art.articleId
                    ? "border-primary bg-primary/10"
                    : "border-border/60 glass hover:border-border"
                }`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px] text-muted-foreground mb-1">
                  <Badge variant="outline" className="text-[10px]">{art.category.replace("_", " ")}</Badge>
                  <span>{art.language.toUpperCase()}</span>
                </div>
                <div className="font-semibold text-sm">{art.title}</div>
                <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{art.summary}</p>
              </button>
            ))}
          </div>

          <Card className="lg:col-span-7 p-6 sm:p-8 space-y-5 border-border/60">
            <div className="space-y-2 border-b border-border/50 pb-4">
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-muted-foreground">
                <Badge variant="secondary">{activeArticle.category.replace("_", " ")}</Badge>
                <span>By {activeArticle.author}</span>
                <span>• Verified Publication</span>
              </div>
              <h2 className="text-2xl font-bold">{activeArticle.title}</h2>
              <p className="text-sm text-muted-foreground">{activeArticle.summary}</p>
            </div>

            <article className="space-y-4 text-sm text-muted-foreground leading-relaxed">
              {activeArticle.bodyParagraphs.map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </article>

            <div className="pt-4 border-t border-border/50 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex flex-wrap gap-1.5">
                {activeArticle.tags.map((t) => (
                  <span key={t} className="rounded-md bg-secondary px-2 py-0.5 text-[11px] text-muted-foreground">
                    #{t}
                  </span>
                ))}
              </div>
              <Link to="/use-cases" className="inline-flex items-center gap-1 text-primary font-medium hover:underline">
                Explore Creator Use Cases <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </Card>
        </div>

        {/* Consent-Based Lead & Staged Feature Waitlist Form (§16) */}
        <section className="glass rounded-2xl p-6 sm:p-8 border border-border/60 max-w-4xl mx-auto space-y-4">
          <div className="flex items-center gap-2">
            <Mail className="w-5 h-5 text-primary" />
            <h2 className="text-xl font-bold">Creator Tutorials &amp; Feature Waitlist (Opt-In Only)</h2>
          </div>
          <p className="text-xs text-muted-foreground">
            Receive educational guides or request notification when staged integrations (such as direct YouTube/Meta OAuth publishing or automated audio STT) exit review. Your email is used strictly for the updates you select and can be unsubscribed at any time.
          </p>

          <form onSubmit={handleLeadSubmit} className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div>
              <label className="block text-muted-foreground mb-1">Email Address</label>
              <Input
                type="email"
                required
                value={leadEmail}
                onChange={(e) => setLeadEmail(e.target.value)}
                placeholder="creator@example.com"
              />
            </div>
            <div>
              <label className="block text-muted-foreground mb-1">Name (Optional)</label>
              <Input
                value={leadName}
                onChange={(e) => setLeadName(e.target.value)}
                placeholder="Your channel or name"
              />
            </div>
            <div>
              <label className="block text-muted-foreground mb-1">Preferred Content Language</label>
              <select
                value={leadLang}
                onChange={(e) => setLeadLang(e.target.value as "en" | "te" | "hi")}
                className="w-full rounded-lg border border-border bg-secondary px-3 py-2 text-xs"
              >
                <option value="en">English (EN)</option>
                <option value="te">Telugu (తెలుగు)</option>
                <option value="hi">Hindi (हिन्दी)</option>
              </select>
            </div>
            <div>
              <label className="block text-muted-foreground mb-1">Staged Capability Waitlist (Optional)</label>
              <select
                value={waitlistFeature}
                onChange={(e) => setWaitlistFeature(e.target.value)}
                className="w-full rounded-lg border border-border bg-secondary px-3 py-2 text-xs"
              >
                <option value="none">General Tutorials &amp; Product Guides Only</option>
                <option value="direct_oauth_publishing">Notify me when Direct Social OAuth Publishing launches</option>
                <option value="automated_audio_stt">Notify me when Automated Audio STT launches</option>
              </select>
            </div>
            <div className="md:col-span-2 flex items-start gap-2">
              <input
                id="lead-consent"
                type="checkbox"
                checked={consentChecked}
                onChange={(e) => setConsentChecked(e.target.checked)}
                className="mt-0.5 rounded border-border"
              />
              <label htmlFor="lead-consent" className="text-muted-foreground leading-snug">
                I explicitly consent to receive creator workflow updates or waitlist notices from CreatorFlowAI by ProdXStore (opt-out supported anytime).
              </label>
            </div>
            <div className="md:col-span-2 flex flex-wrap items-center gap-3">
              <Button type="submit" className="gradient-primary text-white">
                Save Opt-In Request
              </Button>
              {submittedNote && (
                <span className="inline-flex items-center gap-1.5 text-emerald-400">
                  <CheckCircle2 className="w-4 h-4 shrink-0" /> {submittedNote}
                </span>
              )}
            </div>
          </form>
        </section>
      </div>
    </PublicShell>
  );
}
