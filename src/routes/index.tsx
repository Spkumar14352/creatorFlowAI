import { Link, createFileRoute } from "@tanstack/react-router";
import {
  ChevronRight,
  Sparkles,
  FileText,
  Film,
  Image as ImageIcon,
  Layers,
  Globe2,
  ShieldCheck,
  CheckCircle2,
  Rocket,
  Wand2,
  HelpCircle,
} from "lucide-react";
import stylePixar from "@/assets/style-pixar.jpg";
import styleCinematic from "@/assets/style-cinematic.jpg";
import styleFuturistic from "@/assets/style-futuristic.jpg";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { PublicShell } from "@/components/public-shell";
import { DemoVideoSection } from "@/components/landing-sections";
import { LandingPricingTabs } from "@/components/landing-pricing-tabs";
import { ShowcaseSection } from "@/components/showcase-section";
import { buildPublicStructuredDataJsonLd } from "@/lib/production";
import { useAccess } from "@/lib/access";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "CreatorFlowAI by ProdXStore — From Idea to Ready-to-Publish Content" },
      {
        name: "description",
        content:
          "Transform an idea or script into structured storyboards, edited timelines, Telugu/Hindi/English subtitles, thumbnails, carousels, and ready-to-publish exports.",
      },
      { property: "og:title", content: "CreatorFlowAI by ProdXStore" },
      { property: "og:description", content: "From Idea to Ready-to-Publish Content." },
    ],
  }),
  component: Landing,
});

const VERIFIED_STUDIO_CARDS = [
  { icon: FileText, title: "Script & Documentary Studios", desc: "Draft multilingual Unicode scripts, structured chapters, and scene blueprints with exact version hashes." },
  { icon: Film, title: "Timeline & FlowRender", desc: "Non-destructive clip editing, audio mixing, EN/TE/HI subtitle burn-in, and FFprobe-verified MP4 outputs." },
  { icon: ImageIcon, title: "Image & Character Studios", desc: "Generate concept visuals and maintain a reusable Character Bible across your scenes." },
  { icon: Layers, title: "Thumbnail & Carousel Studios", desc: "Layer-based covers & slide decks exporting deterministically to PNG, JPEG, SVG, PDF, and ZIP." },
  { icon: Globe2, title: "One Visual Master · Three Languages", desc: "Approve one clean Raw Visual Master and produce independent Telugu, Hindi, and English variants." },
  { icon: ShieldCheck, title: "Approval Locks & Export Center", desc: "Review exact media versions before export packaging; stale edits automatically require fresh approval." },
];

const CREATOR_USE_CASES = [
  "YouTubers",
  "Educational Creators",
  "Tech Tutorial Channels",
  "Documentary Creators",
  "Digital Marketers",
  "Small Businesses",
  "E-Commerce Brands",
  "Social Media Creators",
  "Content Agencies",
];

const LANDING_FAQS = [
  {
    q: "What is CreatorFlowAI?",
    a: "CreatorFlowAI by ProdXStore is an AI-assisted content production workspace uniting scripts, storyboards, timelines, thumbnails, carousels, audio, and export packaging.",
  },
  {
    q: "Can beginners use CreatorFlowAI?",
    a: "Yes. Guided 6-step onboarding and ready-to-use templates help new creators go from an idea or script to a structured project quickly.",
  },
  {
    q: "Which content formats & exports are supported?",
    a: "Long and short MP4 compositions (16:9, 9:16), WAV audio mixes, layered PNG/JPEG thumbnails, multi-slide carousels (PNG/PDF), EN/TE/HI SRT/VTT/ASS subtitles, and Ready-to-Publish ZIP bundles.",
  },
  {
    q: "Can I produce Telugu, Hindi, and English content?",
    a: "Yes. Telugu, Hindi, and English UTF-8 scripts, subtitles, and typography work natively, anchored on one reusable Raw Visual Master. Human review of regional narration/translation is recommended before publishing.",
  },
  {
    q: "How do credits work?",
    a: "Each paid generation reserves the disclosed credit amount first, settles upon valid completion, and automatically refunds on upstream failure. New accounts receive the configured 50 one-time starter credits.",
  },
  {
    q: "Do I need to install AI models locally?",
    a: "No. CreatorFlowAI uses configured cloud AI APIs alongside built-in deterministic timeline, graphics, subtitle, and audio engines.",
  },
  {
    q: "Can I export files or publish directly to social platforms?",
    a: "You can export verified MP4, PDF, PNG, JPEG, SRT, and ZIP bundles anytime. Automated third-party social auto-publishing remains staged behind official platform OAuth reviews.",
  },
  {
    q: "Can I cancel my subscription?",
    a: "Yes. Disable auto-renew anytime from Billing; your current paid tier remains active until the end of the already-paid period.",
  },
];

function Landing() {
  const { data: access } = useAccess();
  const authed = Boolean(access?.email);
  const structuredData = JSON.stringify(buildPublicStructuredDataJsonLd());

  return (
    <PublicShell>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structuredData }} />

      {/* 1. Hero Section */}
      <section className="relative overflow-hidden">
        <div
          className="pointer-events-none absolute inset-0 [background:radial-gradient(ellipse_60%_50%_at_50%_0%,rgb(124_58_237/0.18),transparent_70%),radial-gradient(ellipse_40%_40%_at_85%_20%,rgb(20_184_166/0.14),transparent_70%)]"
          aria-hidden="true"
        />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 pt-14 sm:pt-20 pb-14 text-center space-y-6">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border border-primary/40 bg-primary/10 text-xs font-semibold text-primary">
            <Sparkles className="w-3.5 h-3.5" /> CreatorFlowAI by ProdXStore
          </div>

          <h1 className="text-4xl sm:text-5xl md:text-7xl font-bold tracking-tight leading-[1.05] max-w-5xl mx-auto">
            From Idea to <span className="gradient-text">Ready-to-Publish</span> Content.
          </h1>

          <p className="max-w-2xl mx-auto text-base sm:text-lg text-muted-foreground">
            Create scripts, generate visual assets, edit timelines, produce multilingual Telugu, Hindi &amp; English editions, design thumbnails, and export packages — all in one structured studio.
          </p>

          <div className="flex flex-col sm:flex-row justify-center gap-3 pt-2">
            <Link
              to={authed ? "/dashboard" : "/auth"}
              search={authed ? undefined : { mode: "signup" }}
              className="rounded-xl gradient-primary px-7 py-3.5 text-sm font-semibold text-white shadow-[var(--shadow-glow)] hover:brightness-110 transition inline-flex items-center justify-center gap-1.5"
            >
              {authed ? "Open Your Workspace" : "Get Started Free"} <ChevronRight className="w-4 h-4" />
            </Link>
            <Link
              to="/features"
              className="rounded-xl border border-border bg-secondary px-7 py-3.5 text-sm font-semibold hover:bg-accent transition"
            >
              Explore Features
            </Link>
          </div>

          <p className="text-xs text-muted-foreground">
            50 configured one-time starter credits upon registration · Cancel subscriptions anytime · Multilingual EN / TE / HI
          </p>

          {/* Visual styles strip (bundled local assets only) */}
          <div className="pt-8 flex items-end justify-center gap-3 sm:gap-6">
            {[
              { img: stylePixar, label: "3D Family", tilt: "-rotate-3 translate-y-3" },
              { img: styleCinematic, label: "Cinematic", tilt: "" },
              { img: styleFuturistic, label: "Futuristic", tilt: "rotate-3 translate-y-3" },
            ].map((x) => (
              <div
                key={x.label}
                className={`relative w-28 sm:w-44 md:w-52 aspect-[9/16] rounded-2xl overflow-hidden border border-border shadow-xl ${x.tilt}`}
              >
                <img src={x.img} alt={`${x.label} style preview`} className="absolute inset-0 w-full h-full object-cover" />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                <span className="absolute left-3 bottom-3 text-[11px] sm:text-xs font-semibold text-white">{x.label}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 2. Product Demo Video */}
      <DemoVideoSection />

      {/* 3. How It Works (5 Transparent Steps) */}
      <section className="px-4 sm:px-6 py-16">
        <div className="max-w-6xl mx-auto space-y-10">
          <div className="text-center space-y-2">
            <h2 className="text-3xl md:text-5xl font-bold">How CreatorFlowAI Works</h2>
            <p className="text-sm text-muted-foreground">Controlled generation with explicit human review at every milestone.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              ["1", "Start With an Idea", "Enter a topic, paste a script, or import briefs into Virtual Vault."],
              ["2", "Script & Storyboard", "Edit scene-by-scene scripts and visual plans before rendering."],
              ["3", "Media & Audio", "Upload assets, synthesize visuals, or mix narration & captions."],
              ["4", "Edit & Review", "Adjust cuts on Timeline Editor and lock an exact approval hash."],
              ["5", "Export & Prepare", "Download FFprobe-verified MP4, PDF, PNG, or ZIP bundles cleanly."],
            ].map(([n, t, d]) => (
              <div key={n} className="glass rounded-2xl p-5 border border-border/60">
                <div className="grid h-9 w-9 place-items-center rounded-full gradient-primary text-white text-sm font-bold">{n}</div>
                <h3 className="mt-3 text-base font-semibold">{t}</h3>
                <p className="mt-1 text-xs text-muted-foreground leading-relaxed">{d}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Capabilities Grid */}
      <section className="px-4 sm:px-6 py-14">
        <div className="max-w-7xl mx-auto space-y-8">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="text-3xl font-bold">Unified Production Capabilities</h2>
              <p className="text-sm text-muted-foreground mt-1">All core creation and deterministic editing tools in one workspace.</p>
            </div>
            <Link to="/features" className="text-sm text-primary font-semibold hover:underline">
              Full capability matrix →
            </Link>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {VERIFIED_STUDIO_CARDS.map((card) => (
              <div key={card.title} className="glass rounded-2xl p-6 border border-border/60 space-y-2">
                <card.icon className="w-5 h-5 text-primary" />
                <h3 className="text-base font-semibold">{card.title}</h3>
                <p className="text-xs sm:text-sm text-muted-foreground leading-relaxed">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 5. Use Cases */}
      <section className="px-4 sm:px-6 py-12">
        <div className="max-w-6xl mx-auto glass rounded-3xl p-8 border border-border/60 space-y-5">
          <div className="text-center space-y-1.5">
            <h2 className="text-2xl sm:text-3xl font-bold">Built for Modern Production Workflows</h2>
            <p className="text-xs sm:text-sm text-muted-foreground">Flexible across solo channels, educators, businesses, and agencies.</p>
          </div>
          <div className="flex flex-wrap justify-center gap-2.5">
            {CREATOR_USE_CASES.map((u) => (
              <span key={u} className="rounded-full border border-border bg-secondary/70 px-4 py-1.5 text-xs font-medium">
                {u}
              </span>
            ))}
          </div>
        </div>
      </section>

      {/* Optional admin-published showcase */}
      <ShowcaseSection />

      {/* 6. Pricing Tabs (from Authoritative catalog) */}
      <LandingPricingTabs />

      {/* 7. Trust & Transparency */}
      <section className="px-4 sm:px-6 py-14">
        <div className="max-w-6xl mx-auto glass rounded-3xl p-8 border border-border/60 space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-2xl sm:text-3xl font-bold">Built on Transparent Guardrails</h2>
            <p className="text-xs sm:text-sm text-muted-foreground">No hidden quotas, fake performance claims, or silent charges.</p>
          </div>
          <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 text-xs">
            {[
              "Disclosed credit reservations with automatic failure refunds",
              "Exact-version human approval required before export & publishing prep",
              "Server-verified Razorpay INR billing and GST-ready receipts",
              "Separate customer wallet views with workspace JSON/ZIP portability",
            ].map((line) => (
              <div key={line} className="rounded-2xl border border-border/60 p-4 flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-emerald-500 shrink-0 mt-0.5" />
                <span className="text-muted-foreground leading-relaxed">{line}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 8. FAQ */}
      <section className="px-4 sm:px-6 py-14">
        <div className="max-w-3xl mx-auto space-y-6">
          <div className="text-center space-y-2">
            <h2 className="text-3xl font-bold">Frequently Asked Questions</h2>
            <Link to="/help" className="inline-flex items-center gap-1.5 text-xs text-primary hover:underline">
              <HelpCircle className="w-3.5 h-3.5" /> Search all guides in Help Center
            </Link>
          </div>
          <Accordion type="single" collapsible className="glass rounded-2xl p-2 border border-border/60">
            {LANDING_FAQS.map((item, idx) => (
              <AccordionItem key={item.q} value={`faq-${idx}`} className="border-b border-border/40 last:border-0 px-4">
                <AccordionTrigger className="text-left text-sm font-medium">{item.q}</AccordionTrigger>
                <AccordionContent className="text-xs sm:text-sm text-muted-foreground">{item.a}</AccordionContent>
              </AccordionItem>
            ))}
          </Accordion>
        </div>
      </section>

      {/* 9. Final CTA */}
      <section className="px-4 sm:px-6 py-16">
        <div className="max-w-4xl mx-auto glass rounded-3xl p-8 sm:p-12 text-center relative overflow-hidden border border-border/60">
          <div className="relative space-y-4">
            <Rocket className="w-10 h-10 mx-auto text-primary" />
            <h2 className="text-3xl md:text-4xl font-bold">Your Next Great Content Starts Here.</h2>
            <p className="text-sm text-muted-foreground max-w-xl mx-auto">
              Create your account, explore the workspace, and build your first script, thumbnail, carousel, or timeline project today.
            </p>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <Link
                to="/auth"
                search={{ mode: "signup" }}
                className="inline-flex items-center gap-2 rounded-xl gradient-primary px-7 py-3.5 text-sm font-semibold text-white shadow-[var(--shadow-glow)]"
              >
                Create Free Account <Wand2 className="w-4 h-4" />
              </Link>
              <Link to="/pricing" className="inline-flex rounded-xl border border-border bg-secondary px-7 py-3.5 text-sm font-semibold">
                Compare Plans
              </Link>
            </div>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
