import { createFileRoute, Link } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import { Search, BookOpen, LifeBuoy, ThumbsUp, Send, ArrowRight, CheckCircle2, Mail } from "lucide-react";
import { toast } from "sonner";
import { useServerFn } from "@tanstack/react-start";
import { PublicShell } from "@/components/public-shell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { SUPPORT_EMAIL } from "@/lib/constants";
import { useAccess } from "@/lib/access";
import { sendSupportChat } from "@/lib/support-chat.functions";
import {
  HELP_CATEGORIES,
  searchHelpArticles,
  createSupportTicketStore,
  type HelpCategory,
  type SupportTicketRecord,
} from "@/lib/production";

export const Route = createFileRoute("/help")({
  head: () => ({
    meta: [
      { title: "Help Center & Support — CreatorFlowAI by ProdXStore" },
      {
        name: "description",
        content: "Search CreatorFlowAI guides on AI video production, timeline editing, multilingual subtitles, Razorpay billing, credits, and support.",
      },
    ],
  }),
  component: HelpCenterPage,
});

const localTicketStore = createSupportTicketStore();

function HelpCenterPage() {
  const { data: access } = useAccess();
  const isSignedIn = Boolean(access?.email);
  const currentUserId = access?.email ?? "";
  const sendChatFn = useServerFn(sendSupportChat);

  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<HelpCategory | "all">("all");
  const [selectedSlug, setSelectedSlug] = useState<string>("create-account-and-first-project");
  const [helpfulVotes, setHelpfulVotes] = useState<Record<string, boolean>>({});

  // Support ticket / feedback form
  const [ticketCat, setTicketCat] = useState("app_bug");
  const [affectedFeature, setAffectedFeature] = useState("general_workspace");
  const [subject, setSubject] = useState("");
  const [description, setDescription] = useState("");
  const [projectRef, setProjectRef] = useState("");
  const [tickets, setTickets] = useState<SupportTicketRecord[]>(() =>
    currentUserId ? localTicketStore.listTicketsForUser(currentUserId) : [],
  );
  const [submitting, setSubmitting] = useState(false);

  const filtered = useMemo(() => searchHelpArticles(query, category), [query, category]);
  const activeArticle =
    filtered.find((a) => a.slug === selectedSlug) ??
    filtered[0] ??
    searchHelpArticles("", "all")[0];

  async function handleTicketSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!isSignedIn) {
      toast.error("Please sign in to submit an account-linked support ticket.");
      return;
    }
    setSubmitting(true);
    try {
      const localRes = localTicketStore.submitTicket({
        ownerUserId: currentUserId,
        category: ticketCat,
        affectedFeature,
        subject,
        description,
        projectRef: projectRef || null,
      });
      if (!localRes.ok) {
        toast.error(localRes.error);
        return;
      }
      setTickets(localTicketStore.listTicketsForUser(currentUserId));
      // Best-effort bridge to existing authenticated in-app support chat pipeline
      await sendChatFn({
        data: {
          text: `[Support Request · ${ticketCat}] ${subject}${projectRef ? ` (Ref: ${projectRef})` : ""}: ${description}`,
          page: "/help",
        },
      }).catch(() => undefined);
      setSubject("");
      setDescription("");
      setProjectRef("");
      toast.success("Support request created cleanly.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <PublicShell>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 space-y-10">
        <header className="text-center max-w-3xl mx-auto space-y-4">
          <Badge variant="outline" className="text-xs">
            <BookOpen className="w-3.5 h-3.5 mr-1.5 text-primary" /> Self-Service Knowledge Base
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-tight">CreatorFlowAI Help Center</h1>
          <p className="text-sm sm:text-base text-muted-foreground">
            Practical guides verified against live CreatorFlowAI V2 studios — from scripts and Telugu subtitles to credits and exports.
          </p>

          <div className="relative max-w-xl mx-auto pt-2">
            <Search className="w-4 h-4 text-muted-foreground absolute left-3.5 top-5" />
            <Input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search tutorials, credits, Razorpay, Telugu, exports..."
              aria-label="Search help articles"
              className="pl-10 h-11"
            />
          </div>
        </header>

        {/* Category pills */}
        <div className="flex flex-wrap justify-center gap-2">
          <button
            type="button"
            onClick={() => setCategory("all")}
            className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition ${
              category === "all" ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:text-foreground"
            }`}
          >
            All Categories
          </button>
          {HELP_CATEGORIES.map((c) => (
            <button
              key={c.id}
              type="button"
              onClick={() => setCategory(c.id)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-medium border transition ${
                category === c.id ? "bg-primary text-primary-foreground border-primary" : "border-border text-muted-foreground hover:text-foreground"
              }`}
            >
              {c.label}
            </button>
          ))}
        </div>

        {/* Articles list + Reader */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-2.5">
            {filtered.length === 0 ? (
              <Card className="p-6 text-center text-xs text-muted-foreground">
                No help articles match &quot;{query}&quot;. Try another keyword or submit a support ticket below.
              </Card>
            ) : (
              filtered.map((a) => {
                const active = a.slug === activeArticle?.slug;
                return (
                  <button
                    key={a.id}
                    type="button"
                    onClick={() => setSelectedSlug(a.slug)}
                    className={`w-full text-left rounded-xl border p-4 transition ${
                      active ? "border-primary bg-primary/10" : "border-border/60 glass hover:border-primary/40"
                    }`}
                  >
                    <div className="text-[11px] font-medium text-primary mb-1">{a.categoryLabel}</div>
                    <div className="text-sm font-semibold">{a.title}</div>
                    <p className="text-xs text-muted-foreground mt-1 line-clamp-2">{a.summary}</p>
                  </button>
                );
              })
            )}

            {isSignedIn && (
              <Card className="p-4 border-border/60 flex items-center justify-between gap-2 text-xs">
                <span>Want to adjust your setup preferences?</span>
                <Link to="/onboarding" className="text-primary font-semibold inline-flex items-center gap-1 hover:underline shrink-0">
                  Revisit Onboarding <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </Card>
            )}
          </div>

          {activeArticle && (
            <Card className="lg:col-span-7 p-6 sm:p-8 space-y-5 border-border/60">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border/50 pb-4">
                <div>
                  <Badge variant="outline" className="text-[10px] mb-1.5">{activeArticle.categoryLabel}</Badge>
                  <h2 className="text-xl sm:text-2xl font-bold">{activeArticle.title}</h2>
                </div>
                <span className="text-[11px] text-muted-foreground">Updated {activeArticle.updatedAt}</span>
              </div>

              <div className="space-y-3 text-sm text-muted-foreground leading-relaxed">
                {activeArticle.body.map((para, idx) => (
                  <p key={idx}>{para}</p>
                ))}
              </div>

              <div className="pt-4 border-t border-border/50 flex flex-wrap items-center justify-between gap-3 text-xs">
                <span className="text-muted-foreground">Was this guide helpful?</span>
                <Button
                  size="sm"
                  variant={helpfulVotes[activeArticle.id] ? "default" : "outline"}
                  onClick={() => {
                    setHelpfulVotes({ ...helpfulVotes, [activeArticle.id]: true });
                    toast.success("Thanks for your feedback!");
                  }}
                >
                  <ThumbsUp className="w-3.5 h-3.5 mr-1.5" />
                  {helpfulVotes[activeArticle.id] ? "Helpful" : "Yes, Helpful"}
                </Button>
              </div>
            </Card>
          )}
        </div>

        {/* Support Ticket Section */}
        <section className="glass rounded-2xl p-6 sm:p-8 border border-border/60 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold flex items-center gap-2">
                <LifeBuoy className="w-5 h-5 text-primary" /> Contact CreatorFlowAI Support
              </h2>
              <p className="text-xs text-muted-foreground mt-0.5">
                Signed-in users can log requests linked directly to their account, or email{" "}
                <a href={`mailto:${SUPPORT_EMAIL}`} className="underline text-foreground">{SUPPORT_EMAIL}</a>.
              </p>
            </div>
            <Link to="/contact" className="text-xs text-primary hover:underline inline-flex items-center gap-1">
              <Mail className="w-3.5 h-3.5" /> Direct Contact Page
            </Link>
          </div>

          {!isSignedIn ? (
            <div className="rounded-xl border border-border/60 p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <span className="text-muted-foreground">Sign in to attach a project or generation job ID and track support tickets securely.</span>
              <Link to="/auth" search={{ next: "/help" }} className="rounded-lg gradient-primary text-white px-4 py-2 font-semibold">
                Sign In to Submit Ticket
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <form onSubmit={handleTicketSubmit} className="space-y-3 text-xs">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-muted-foreground block mb-1">Issue Category</label>
                    <select
                      value={ticketCat}
                      onChange={(e) => setTicketCat(e.target.value)}
                      className="w-full rounded-lg border border-border bg-secondary px-3 py-2 text-xs"
                    >
                      <option value="app_bug">Application Bug</option>
                      <option value="generation_quality">Generation Quality Issue</option>
                      <option value="video_render">Video Rendering Problem</option>
                      <option value="narration_issue">Incorrect Narration</option>
                      <option value="subtitle_issue">Subtitle Sync / Unicode Issue</option>
                      <option value="billing_credits">Billing Issue</option>
                      <option value="missing_credits">Missing Credits</option>
                      <option value="workflow_difficulty">Difficult Workflow</option>
                      <option value="feature_request">Feature Request</option>
                      <option value="general_suggestion">General Suggestion</option>
                    </select>
                  </div>
                  <div>
                    <label className="text-muted-foreground block mb-1">Affected Feature / Project Ref</label>
                    <select
                      value={affectedFeature}
                      onChange={(e) => setAffectedFeature(e.target.value)}
                      className="w-full rounded-lg border border-border bg-secondary px-3 py-2 text-xs mb-2"
                    >
                      <option value="general_workspace">General Workspace</option>
                      <option value="script_editor">Script &amp; Story Editor</option>
                      <option value="timeline_editor">FlowEditor Timeline</option>
                      <option value="flow_render">FlowRender Video Export</option>
                      <option value="voiceover_audio">Voiceover &amp; Audio</option>
                      <option value="subtitles">Subtitle Studio</option>
                      <option value="billing_pricing">Pricing &amp; Billing</option>
                    </select>
                    <Input
                      value={projectRef}
                      onChange={(e) => setProjectRef(e.target.value)}
                      placeholder="e.g. proj_ai_01"
                      className="h-9 text-xs"
                    />
                  </div>
                </div>
                <div>
                  <label className="text-muted-foreground block mb-1">Subject</label>
                  <Input
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Short summary of your request"
                    className="h-9 text-xs"
                  />
                </div>
                <div>
                  <label className="text-muted-foreground block mb-1">Description</label>
                  <textarea
                    required
                    rows={4}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Describe what happened cleanly (never paste passwords or API keys)."
                    className="w-full rounded-lg border border-border bg-secondary p-3 text-xs"
                  />
                </div>
                <Button type="submit" size="sm" disabled={submitting}>
                  <Send className="w-3.5 h-3.5 mr-1.5" /> Submit Support Request
                </Button>
              </form>

              <div className="space-y-2">
                <div className="text-xs font-semibold text-muted-foreground">Your Account Tickets ({tickets.length})</div>
                {tickets.length === 0 ? (
                  <div className="rounded-xl border border-border/60 p-4 text-xs text-muted-foreground">
                    No open tickets submitted in this session yet.
                  </div>
                ) : (
                  tickets.map((t) => (
                    <div key={t.ticketId} className="rounded-xl border border-border/60 p-3 text-xs flex items-center justify-between gap-2">
                      <div>
                        <div className="font-semibold flex items-center gap-1.5">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" /> {t.subject}
                        </div>
                        <div className="text-[11px] text-muted-foreground">{t.category} · {t.ticketId}</div>
                      </div>
                      <Badge variant="outline" className="text-[10px]">{t.status}</Badge>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </section>
      </div>
    </PublicShell>
  );
}
