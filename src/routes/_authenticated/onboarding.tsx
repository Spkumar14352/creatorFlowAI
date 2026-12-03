import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import {
  Sparkles,
  CheckCircle2,
  ArrowRight,
  ArrowLeft,
  Globe2,
  Palette,
  Rocket,
  SkipForward,
} from "lucide-react";
import { toast } from "sonner";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useAccess } from "@/lib/access";
import {
  readOnboardingState,
  saveOnboardingState,
  completeOnboardingIdempotent,
  type OnboardingState,
} from "@/lib/production";

export const Route = createFileRoute("/_authenticated/onboarding")({
  head: () => ({
    meta: [{ title: "Welcome Setup — CreatorFlowAI" }],
  }),
  component: OnboardingPage,
});

const CREATOR_ROLES = [
  "YouTube creator",
  "Educational creator",
  "Social media creator",
  "Digital marketer",
  "Small business",
  "Content agency",
  "Documentary creator",
  "Student or individual creator",
];

const CONTENT_GOALS = [
  "Long-form videos",
  "Shorts & Reels",
  "Educational videos",
  "Documentaries",
  "AI tool tutorials",
  "Product promos",
  "Thumbnails",
  "Carousels",
  "Social posts",
];

function OnboardingPage() {
  const navigate = useNavigate();
  const { data: access } = useAccess();
  const userId = access?.email ? `user:${access.email}` : "current-user";

  const [state, setState] = useState<OnboardingState>(() => {
    const existing = readOnboardingState(userId);
    if (existing.status === "not_started") {
      return saveOnboardingState({ ...existing, status: "in_progress", currentStep: 1 });
    }
    return existing;
  });

  const update = (patch: Partial<OnboardingState>) => {
    const next = saveOnboardingState({ ...state, ...patch });
    setState(next);
  };

  const toggleItem = (field: "creatorRoles" | "contentGoals", item: string) => {
    const list = state[field];
    const next = list.includes(item) ? list.filter((x) => x !== item) : [...list, item];
    update({ [field]: next });
  };

  const handleSkip = () => {
    saveOnboardingState({ ...state, status: "skipped" });
    toast.info("Skipped setup — you can revisit onboarding anytime from Help Center.");
    navigate({ to: "/dashboard" });
  };

  const handleFinishLaunch = (dest: "/create" | "/script-editor" | "/templates" | "/assistant" | "/dashboard") => {
    const res = completeOnboardingIdempotent(state);
    setState(res.state);
    if (!res.alreadyCompleted) {
      toast.success("Workspace preferences saved (zero paid AI credits spent).");
    }
    navigate({ to: dest });
  };

  return (
    <div className="max-w-3xl mx-auto py-8 px-4 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <Badge variant="outline" className="text-[11px] mb-2">
            Step {state.currentStep} of 6 · Onboarding
          </Badge>
          <h1 className="text-2xl sm:text-3xl font-bold">Welcome to CreatorFlowAI</h1>
          <p className="text-xs text-muted-foreground mt-0.5">
            Personalize your workspace preferences before creating your first project. All questions are optional.
          </p>
        </div>
        <Button variant="ghost" size="sm" onClick={handleSkip} className="text-xs">
          <SkipForward className="w-3.5 h-3.5 mr-1.5" /> Skip for Now
        </Button>
      </div>

      {/* Progress bar */}
      <div className="h-1.5 w-full rounded-full bg-secondary overflow-hidden">
        <div
          className="h-full gradient-primary transition-all duration-300"
          style={{ width: `${Math.round((state.currentStep / 6) * 100)}%` }}
        />
      </div>

      <Card className="p-6 sm:p-8 space-y-6 border-border/60">
        {state.currentStep === 1 && (
          <div className="space-y-4">
            <div className="inline-flex h-11 w-11 items-center justify-center rounded-xl gradient-primary text-white">
              <Sparkles className="w-5 h-5" />
            </div>
            <h2 className="text-xl font-semibold">From Idea to Ready-to-Publish Content</h2>
            <p className="text-sm text-muted-foreground leading-relaxed">
              CreatorFlowAI connects scriptwriting, storyboards, timelines, voice/subtitles, thumbnails, and export packaging inside one controlled studio — nothing spends paid AI credits without your explicit trigger.
            </p>
            <div className="flex gap-2 pt-2">
              <Button onClick={() => update({ currentStep: 2 })}>
                Start Setup <ArrowRight className="w-4 h-4 ml-1.5" />
              </Button>
              <Button variant="outline" onClick={handleSkip}>Skip Setup</Button>
            </div>
          </div>
        )}

        {state.currentStep === 2 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">What best describes your creator focus? (Optional)</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {CREATOR_ROLES.map((r) => {
                const selected = state.creatorRoles.includes(r);
                return (
                  <button
                    key={r}
                    type="button"
                    onClick={() => toggleItem("creatorRoles", r)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-medium text-left transition ${
                      selected ? "border-primary bg-primary/15 text-foreground" : "border-border/60 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {r}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {state.currentStep === 3 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold">Which formats do you plan to produce?</h2>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {CONTENT_GOALS.map((g) => {
                const selected = state.contentGoals.includes(g);
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => toggleItem("contentGoals", g)}
                    className={`rounded-xl border px-3 py-2.5 text-xs font-medium text-left transition ${
                      selected ? "border-primary bg-primary/15 text-foreground" : "border-border/60 text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {g}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {state.currentStep === 4 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Globe2 className="w-5 h-5 text-primary" /> Content Language Preferences
            </h2>
            <p className="text-xs text-muted-foreground">
              Choose your default studio language. Script Editor, Subtitles, and Visual Master localization support English, Telugu, and Hindi.
            </p>
            <div className="grid grid-cols-3 gap-3">
              {(
                [
                  { id: "en", label: "English" },
                  { id: "te", label: "తెలుగు (Telugu)" },
                  { id: "hi", label: "हिन्दी (Hindi)" },
                ] as const
              ).map((lang) => (
                <button
                  key={lang.id}
                  type="button"
                  onClick={() =>
                    update({
                      defaultLanguage: lang.id,
                      preferredLanguages: Array.from(new Set([...state.preferredLanguages, lang.id])),
                    })
                  }
                  className={`rounded-xl border px-3 py-3 text-xs font-semibold transition ${
                    state.defaultLanguage === lang.id
                      ? "border-primary bg-primary/15 text-foreground"
                      : "border-border/60 text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {lang.label}
                </button>
              ))}
            </div>
          </div>
        )}

        {state.currentStep === 5 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Palette className="w-5 h-5 text-primary" /> Optional Initial Brand Style
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="text-muted-foreground block mb-1">Channel / Brand Name (Optional)</label>
                <input
                  value={state.brandName}
                  onChange={(e) => update({ brandName: e.target.value })}
                  placeholder="e.g. ProdXStore Studios"
                  className="w-full rounded-lg border border-border bg-secondary px-3 py-2 text-xs"
                />
              </div>
              <div>
                <label className="text-muted-foreground block mb-1">Primary Accent Color</label>
                <input
                  type="color"
                  value={state.brandPrimaryColor}
                  onChange={(e) => update({ brandPrimaryColor: e.target.value })}
                  className="h-9 w-24 rounded border border-border bg-secondary p-1 cursor-pointer"
                />
              </div>
            </div>
          </div>
        )}

        {state.currentStep === 6 && (
          <div className="space-y-4">
            <h2 className="text-lg font-semibold flex items-center gap-2">
              <Rocket className="w-5 h-5 text-primary" /> Ready to Create Your First Project
            </h2>
            <p className="text-xs text-muted-foreground">
              Choose how you&apos;d like to start. Selecting an option below saves your onboarding completion without initiating paid AI charges.
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {[
                { dest: "/create", label: "Create from an Idea or Project", desc: "Start a structured video, doc, or reel" },
                { dest: "/script-editor", label: "Start from a Script", desc: "Paste EN / TE / HI script directly" },
                { dest: "/templates", label: "Start from a Studio Template", desc: "Clone non-mutating layout + Brand Kit" },
                { dest: "/assistant", label: "Explore AI Assistant", desc: "Plan topics, hooks & series ideas" },
              ].map((opt) => (
                <button
                  key={opt.dest}
                  type="button"
                  onClick={() => handleFinishLaunch(opt.dest as "/create")}
                  className="rounded-xl border border-border/60 hover:border-primary/60 p-3.5 text-left transition space-y-1"
                >
                  <div className="text-sm font-semibold flex items-center justify-between">
                    {opt.label} <ArrowRight className="w-3.5 h-3.5 text-primary" />
                  </div>
                  <div className="text-[11px] text-muted-foreground">{opt.desc}</div>
                </button>
              ))}
            </div>
            <Button variant="outline" size="sm" onClick={() => handleFinishLaunch("/dashboard")}>
              <CheckCircle2 className="w-3.5 h-3.5 mr-1.5" /> Complete &amp; Open Main Dashboard
            </Button>
          </div>
        )}

        {state.currentStep > 1 && state.currentStep < 6 && (
          <div className="flex items-center justify-between pt-2 border-t border-border/50">
            <Button variant="outline" size="sm" onClick={() => update({ currentStep: state.currentStep - 1 })}>
              <ArrowLeft className="w-3.5 h-3.5 mr-1.5" /> Back
            </Button>
            <Button size="sm" onClick={() => update({ currentStep: state.currentStep + 1 })}>
              Continue <ArrowRight className="w-3.5 h-3.5 ml-1.5" />
            </Button>
          </div>
        )}
      </Card>
    </div>
  );
}
