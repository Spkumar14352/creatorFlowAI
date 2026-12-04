import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { CheckCircle2, Film, Lock, MessageSquare, RefreshCw, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import {
  readPhase17ClientState,
  savePhase17ClientState,
} from "@/lib/production/workspace-client";

export const Route = createFileRoute("/review/$token")({
  head: () => ({
    meta: [
      { title: "Client Approval Portal — CreatorFlow AI" },
      { name: "robots", content: "noindex, nofollow" },
    ],
  }),
  component: ClientApprovalPortalPage,
});

function ClientApprovalPortalPage() {
  const { token } = Route.useParams();
  const [state, setState] = useState(() => readPhase17ClientState());
  const entry = state.portalDecisions[token];
  const [reviewerName, setReviewerName] = useState(entry?.reviewerName || "Client A Reviewer");
  const [notes, setNotes] = useState(entry?.notes || "");
  const [comments, setComments] = useState<Array<{ id: string; author: string; text: string; visibility: "client_visible" }>>([
    {
      id: "c1",
      author: "Ananya Rao (PM)",
      text: "Cut v3 exported at 1080p with updated Telugu & Hindi captions aligned.",
      visibility: "client_visible",
    },
  ]);

  if (!entry) {
    return (
      <main className="min-h-screen bg-[#0B0D14] text-white flex items-center justify-center p-6">
        <div className="max-w-md w-full rounded-2xl border border-white/10 bg-[#141824] p-7 text-center space-y-3">
          <Lock className="w-8 h-8 mx-auto text-amber-400" />
          <h1 className="text-xl font-bold">Review Link Unavailable or Revoked</h1>
          <p className="text-sm text-slate-400">
            This scoped external client review token is invalid, expired, or has been revoked by the agency owner.
          </p>
          <Link to="/" className="inline-block rounded-xl bg-[#7C3AED] px-4 py-2 text-xs font-semibold text-white">
            Return to CreatorFlowAI
          </Link>
        </div>
      </main>
    );
  }

  const brand = state.whiteLabel;
  const accent = brand.enabled ? brand.primaryColorHex : "#7C3AED";
  const teal = brand.enabled ? brand.accentColorHex : "#14B8A6";

  function submitDecision(decision: "approved" | "changes_requested") {
    if (!reviewerName.trim()) {
      toast.error("Please enter your reviewer name");
      return;
    }
    const decidedAtIso = new Date().toISOString();
    const next = savePhase17ClientState({
      ...state,
      portalDecisions: {
        ...state.portalDecisions,
        [token]: {
          ...entry,
          decision,
          reviewerName: reviewerName.trim(),
          notes: notes.trim(),
          decidedAtIso,
        },
      },
    });
    setState(next);
    if (notes.trim()) {
      setComments((prev) => [
        ...prev,
        { id: `c_${prev.length + 1}`, author: reviewerName.trim(), text: notes.trim(), visibility: "client_visible" },
      ]);
    }
    toast.success(
      decision === "approved"
        ? `Approved exact artifact version ${entry.artifactHash}`
        : "Change request recorded cleanly for production team",
    );
  }

  return (
    <main className="min-h-screen bg-background text-foreground p-4 sm:p-8">
      <div className="max-w-5xl mx-auto space-y-6">
        <header
          className="rounded-2xl border border-border/80 bg-card/85 p-5 flex flex-wrap items-center justify-between gap-4"
          style={{ borderTopWidth: 4, borderTopColor: accent }}
        >
          <div className="flex items-center gap-3">
            <div
              className="grid h-10 w-10 place-items-center rounded-xl text-white font-bold text-sm"
              style={{ backgroundColor: accent }}
            >
              {(brand.enabled ? brand.agencyName : "CreatorFlowAI").slice(0, 2).toUpperCase()}
            </div>
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider" style={{ color: teal }}>
                {brand.enabled ? `${brand.agencyName} · White-Label Review` : "CreatorFlowAI Client Review"}
              </div>
              <h1 className="text-xl font-bold">34I External Client Approval Portal · Ep 12 Explainer</h1>
            </div>
          </div>
          <div className="text-xs rounded-xl border border-border bg-secondary/50 px-3 py-2 flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#14B8A6]" />
            <span>Exact Hash: <code className="font-mono">{entry.artifactHash}</code></span>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-3">
          <section className="lg:col-span-2 rounded-2xl border border-border bg-card/70 p-5 space-y-4">
            <div className="aspect-video rounded-xl border border-border/80 bg-gradient-to-br from-[#0B0D14] via-[#141824] to-[#1e1b4b] flex flex-col items-center justify-center text-white p-6 text-center space-y-2">
              <Film className="w-10 h-10 text-[#A78BFA]" />
              <div className="font-semibold">Client A — Educational YouTube Channel (Cut v3)</div>
              <div className="text-xs text-slate-300 max-w-md">
                {brand.reviewInstructions}
              </div>
              <span className="rounded-full bg-white/10 px-3 py-1 text-[11px]">
                Synthetic Sample Review Artifact · No Live Publishing Triggered
              </span>
            </div>

            <div className="rounded-xl border border-border/70 bg-secondary/30 p-4 space-y-1.5 text-xs">
              <div className="font-semibold">Captions & Delivery Notes Preview</div>
              <p className="text-muted-foreground">
                తెలుగు & हिन्दी captions synced at 1080p MP4. Ready for your version sign-off prior to publishing queue scheduling.
              </p>
            </div>

            <div className="space-y-2.5">
              <div className="text-xs font-semibold flex items-center gap-1.5">
                <MessageSquare className="w-3.5 h-3.5 text-primary" /> Client-Visible Comments Only (Internal Production Notes Hidden)
              </div>
              {comments.map((c) => (
                <div key={c.id} className="rounded-xl border border-border/70 bg-card/50 p-3 text-xs">
                  <div className="font-semibold">{c.author}</div>
                  <div className="text-muted-foreground mt-0.5">{c.text}</div>
                </div>
              ))}
            </div>
          </section>

          <aside className="rounded-2xl border border-border bg-card/75 p-5 space-y-4 h-fit">
            <div className="text-sm font-bold">Version Sign-Off ({entry.decision.replace("_", " ").toUpperCase()})</div>
            <label className="block text-xs font-medium">
              Reviewer Name
              <input
                value={reviewerName}
                onChange={(e) => setReviewerName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-border bg-input/50 px-3 py-2 text-xs"
              />
            </label>
            <label className="block text-xs font-medium">
              Feedback / Change Notes
              <textarea
                rows={4}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Optional approval notes or timestamps..."
                className="mt-1 w-full rounded-lg border border-border bg-input/50 px-3 py-2 text-xs"
              />
            </label>
            <div className="flex flex-col gap-2">
              <button
                type="button"
                onClick={() => submitDecision("approved")}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl px-4 py-2.5 text-xs font-semibold text-white"
                style={{ backgroundColor: accent }}
              >
                <CheckCircle2 className="w-4 h-4" /> Approve Exact Version
              </button>
              <button
                type="button"
                onClick={() => submitDecision("changes_requested")}
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-xl border border-border bg-secondary/60 px-4 py-2 text-xs font-semibold hover:bg-secondary"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Request Changes
              </button>
            </div>
            <div className="rounded-xl border border-border/70 bg-secondary/20 p-3 text-[11px] text-muted-foreground space-y-1">
              <div className="font-semibold text-foreground">Security & Disclosure Boundary</div>
              <p>
                Provider expenses, margins, credit balances, internal notes, and private libraries are strictly excluded from client portals. Client approval records consent only for this artifact hash and never authorizes external spend or auto-publishing.
              </p>
              <p className="text-[10px]">Powered by CreatorFlowAI · ProdXStore</p>
            </div>
          </aside>
        </div>
      </div>
    </main>
  );
}
