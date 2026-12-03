/**
 * Phase 14 — Brand Positioning, Marketing Studio, Campaigns, SEO/Blog Articles,
 * Approved Social Proof & 30-Day Organic Marketing Calendar (§§6, 8–15, 25, 26, 28, 33).
 *
 * Truthfulness & Cost Guardrails:
 *  - Never markets unverified/deferred models or mock social auto-publishing as live.
 *  - Never initiates billable AI calls, ads, or external emails automatically.
 *  - Separates internal CreatorFlowAI/ProdXStore brand assets from customer projects.
 *  - Keeps content approval cleanly separate from financial spend approval.
 */

export const CREATORFLOW_BRAND_POSITIONING = {
  productName: "CreatorFlowAI",
  parentBrand: "ProdXStore",
  tagline: "From Idea to Ready-to-Publish Content.",
  primaryPositioning:
    "An intelligent content production workspace that helps creators transform ideas into ready-to-publish scripts, visuals, timelines, multilingual subtitles, and export packages.",
  valuePropositions: [
    "Script, storyboard, timeline, graphics, audio, and subtitle tools unified in one workspace",
    "AI-assisted scriptwriting and selective scene regeneration when configured",
    "Deterministic timeline editing (FlowEditor), graphics (FlowThumbnail / FlowCarousel), and SRT/VTT/ASS subtitles",
    "Multilingual workflows built for English, Telugu, and Hindi creators using shared Visual Masters",
    "Transparent Reserve -> Settle -> Auto-Refund credit accounting with zero silent strategy upgrades",
  ],
  targetSegments: [
    { id: "youtubers", label: "YouTubers & Short-Form Creators", focus: "Hooks, 16:9/9:16 timelines, thumbnails & consistent series" },
    { id: "telugu_creators", label: "Telugu Content Creators", focus: "Native Telugu Unicode scripts, SRT/ASS subtitles & Visual Master reuse" },
    { id: "hindi_creators", label: "Hindi Content Creators", focus: "Conversational Hindi scripts, glossary pronunciation & Devnagari subtitles" },
    { id: "english_educators", label: "English & Tech Educators", focus: "Structured chapter explanations, citations & slide/carousel summaries" },
    { id: "ai_reviewers", label: "AI Tool Reviewers", focus: "Rapid tutorial breakdowns, carousels & comparison workflows" },
    { id: "documentary", label: "Documentary Creators", focus: "Source-grounded chapters & selective scene updates" },
    { id: "smbs_agencies", label: "Small Businesses & Agencies", focus: "Reusable brand kits, credit control & team approval handoffs" },
  ],
} as const;

export const INTERNAL_MARKETING_BRAND_KIT = {
  workspaceScope: "internal_prodxstore_marketing" as const,
  neverAccessesCustomerWorkspaces: true as const,
  brandName: "CreatorFlowAI by ProdXStore",
  colors: { primary: "#7C3AED", accent: "#F97316", surface: "#09090B" },
  defaultLanguage: "en" as const,
};

export type MarketingWorkflowTemplate = {
  id: string;
  name: string;
  targetFormat: string;
  estimatedAiSpendNote: string;
  autoPaidGeneration: false;
  autoExternalPublish: false;
  stages: string[];
};

export const MARKETING_WORKFLOW_TEMPLATES: readonly MarketingWorkflowTemplate[] = [
  { id: "mw-01", name: "Product Feature Demonstration", targetFormat: "16:9 / 9:16 Video", estimatedAiSpendNote: "₹0 (Deterministic FlowRender + Screenshots)", autoPaidGeneration: false, autoExternalPublish: false, stages: ["Research", "Script", "Screenshots", "Timeline", "Thumbnail", "Human Approval", "Local Export"] },
  { id: "mw-02", name: "Daily AI Tools Educational Short", targetFormat: "9:16 Short / Reel", estimatedAiSpendNote: "₹0 deterministic / Capped API when approved", autoPaidGeneration: false, autoExternalPublish: false, stages: ["Topic", "Hook", "Visual Cards", "Subtitles", "Human Approval", "ZIP Package"] },
  { id: "mw-03", name: "Weekly CreatorFlowAI Tutorial", targetFormat: "Long-Form Walkthrough", estimatedAiSpendNote: "₹0 deterministic / Optional TTS", autoPaidGeneration: false, autoExternalPublish: false, stages: ["Outline", "Script", "Screen Capture", "Chapters", "SRT", "Approval"] },
  { id: "mw-04", name: "Multilingual Product Promotion (EN/TE/HI)", targetFormat: "Shared Visual Master", estimatedAiSpendNote: "Reuses 1 Visual Master (3 language tracks)", autoPaidGeneration: false, autoExternalPublish: false, stages: ["EN Master", "TE Adaptation + Review", "HI Adaptation + Review", "Track Export"] },
  { id: "mw-05", name: "Long-Form Product Walkthrough", targetFormat: "16:9 YouTube Guide", estimatedAiSpendNote: "₹0 local assembly", autoPaidGeneration: false, autoExternalPublish: false, stages: ["Chapters", "Script", "Timeline", "Audio Mix", "Approval"] },
  { id: "mw-06", name: "Customer Onboarding Tutorial", targetFormat: "Help + Video Pair", estimatedAiSpendNote: "₹0 deterministic", autoPaidGeneration: false, autoExternalPublish: false, stages: ["Onboarding Steps", "Recording", "Captions", "Help Link", "Approval"] },
  { id: "mw-07", name: "SEO Educational Article", targetFormat: "Blog Markdown Draft", estimatedAiSpendNote: "₹0 human-edited SEO brief", autoPaidGeneration: false, autoExternalPublish: false, stages: ["Verified Topic", "Outline", "Claim Audit", "SEO Meta", "Admin Publish"] },
  { id: "mw-08", name: "Feature Release Announcement", targetFormat: "Changelog + Social Card", estimatedAiSpendNote: "₹0 deterministic PNG/PDF", autoPaidGeneration: false, autoExternalPublish: false, stages: ["Release Facts", "Availability Check", "Carousel", "Email Draft", "Approval"] },
  { id: "mw-09", name: "Educational Social Carousel", targetFormat: "5–8 Slide PDF/ZIP", estimatedAiSpendNote: "₹0 FlowCarousel", autoPaidGeneration: false, autoExternalPublish: false, stages: ["Slides", "Typography", "Palette Check", "PDF/ZIP Export", "Approval"] },
  { id: "mw-10", name: "Creator Partner Promo Package", targetFormat: "Affiliate Assets Kit", estimatedAiSpendNote: "₹0 approved brand kit", autoPaidGeneration: false, autoExternalPublish: false, stages: ["Partner Brief", "Disclosure Rule", "Screenshots", "Approval"] },
];

export type CampaignStatus = "draft" | "review" | "approved" | "scheduled" | "active" | "paused" | "completed";
export type CampaignObjective =
  | "product_awareness"
  | "website_traffic"
  | "registrations"
  | "first_project_activation"
  | "subscription_conversion"
  | "product_education"
  | "customer_retention"
  | "referral_participation"
  | "feature_adoption";

export type MarketingCampaign = {
  campaignId: string;
  name: string;
  objective: CampaignObjective;
  description: string;
  targetAudience: string;
  targetLanguage: "en" | "te" | "hi";
  channel: string;
  startDate: string;
  endDate: string;
  plannedBudgetUsd: number;
  approvedBudgetUsd: number;
  actualSpendUsd: number;
  landingPage: string;
  utmCampaign: string;
  ownerUserId: string;
  contentApprovalStatus: "pending" | "approved" | "invalidated";
  budgetApprovedByOwner: boolean;
  status: CampaignStatus;
  createdAtIso: string;
};

export function createMarketingCampaignStore() {
  const campaigns: MarketingCampaign[] = [];

  function createCampaign(
    actor: { userId: string; isAdmin: boolean },
    input: Omit<MarketingCampaign, "campaignId" | "actualSpendUsd" | "contentApprovalStatus" | "budgetApprovedByOwner" | "status" | "createdAtIso" | "ownerUserId">,
  ): { ok: true; campaign: MarketingCampaign } | { ok: false; error: string } {
    if (!actor.isAdmin) return { ok: false, error: "Forbidden: admin permission required for campaign management." };
    if (input.plannedBudgetUsd < 0 || input.approvedBudgetUsd < 0) {
      return { ok: false, error: "Campaign budgets cannot be negative." };
    }
    if (input.approvedBudgetUsd > 0) {
      return { ok: false, error: "Initial campaign creation cannot pre-authorize paid spend; set approvedBudgetUsd to 0 until owner sign-off." };
    }
    const record: MarketingCampaign = {
      ...input,
      campaignId: `cmp_${(campaigns.length + 1).toString().padStart(4, "0")}`,
      ownerUserId: actor.userId,
      actualSpendUsd: 0,
      contentApprovalStatus: "pending",
      budgetApprovedByOwner: false,
      status: "draft",
      createdAtIso: new Date().toISOString(),
    };
    campaigns.push(record);
    return { ok: true, campaign: { ...record } };
  }

  function approveCampaignContent(
    actor: { isAdmin: boolean },
    campaignId: string,
  ): { ok: true; campaign: MarketingCampaign } | { ok: false; error: string } {
    if (!actor.isAdmin) return { ok: false, error: "Forbidden." };
    const found = campaigns.find((c) => c.campaignId === campaignId);
    if (!found) return { ok: false, error: "Campaign not found." };
    found.contentApprovalStatus = "approved";
    if (found.status === "draft" || found.status === "review") found.status = "approved";
    return { ok: true, campaign: { ...found } };
  }

  function transitionStatus(
    actor: { isAdmin: boolean },
    campaignId: string,
    nextStatus: CampaignStatus,
  ): { ok: true; campaign: MarketingCampaign } | { ok: false; error: string } {
    if (!actor.isAdmin) return { ok: false, error: "Forbidden." };
    const found = campaigns.find((c) => c.campaignId === campaignId);
    if (!found) return { ok: false, error: "Campaign not found." };
    if ((nextStatus === "scheduled" || nextStatus === "active") && found.contentApprovalStatus !== "approved") {
      return { ok: false, error: "Campaign content approval required before scheduling or activating." };
    }
    found.status = nextStatus;
    return { ok: true, campaign: { ...found } };
  }

  return {
    createCampaign,
    approveCampaignContent,
    transitionStatus,
    listCampaigns: (actor: { isAdmin: boolean }) => (actor.isAdmin ? campaigns.map((c) => ({ ...c })) : []),
  };
}

// ---------------------------------------------------------------------------
// §14 Blog & Resource Articles (Draft -> Review -> Approve -> Publish)
// ---------------------------------------------------------------------------

export type ArticlePublicationStatus = "draft" | "review" | "approved" | "published" | "unpublished" | "archived";

export type MarketingArticleRecord = {
  articleId: string;
  slug: string;
  title: string;
  summary: string;
  bodyParagraphs: string[];
  author: string;
  category: "tutorial" | "product_update" | "telugu_guide" | "hindi_guide" | "workflow";
  tags: string[];
  language: "en" | "te" | "hi";
  seoTitle: string;
  metaDescription: string;
  citations: string[];
  contentVersionHash: string;
  status: ArticlePublicationStatus;
  approvedByAdminId: string | null;
  publishedAtIso: string | null;
  updatedAtIso: string;
};

export const INITIAL_VERIFIED_BLOG_ARTICLES: MarketingArticleRecord[] = [
  {
    articleId: "art_001",
    slug: "multilingual-telugu-hindi-youtube-workflow-shared-visual-master",
    title: "How to Produce Telugu, Hindi & English Videos From One Visual Master",
    summary: "Avoid regenerating expensive video scenes across languages by locking a clean Raw Visual Master and swapping localized narration & SRT/ASS subtitles.",
    bodyParagraphs: [
      "Re-rendering visual scenes separately for English, Telugu, and Hindi triples your generation cost and introduces pacing drift. In CreatorFlowAI, your timeline preserves one locked Visual Master while separate voiceover and subtitle tracks adapt naturally.",
      "Use conversational phrasing and maintain a brand pronunciation glossary before generating audio. Always review regional Unicode subtitles cleanly inside FlowSubtitle before preparing your export bundle.",
    ],
    author: "ProdXStore Editorial",
    category: "telugu_guide",
    tags: ["Telugu AI video", "Hindi voiceover", "Visual Master", "FlowEditor"],
    language: "en",
    seoTitle: "Telugu, Hindi & English Video Workflow — CreatorFlowAI",
    metaDescription: "Learn how to reuse one Visual Master across English, Telugu, and Hindi audio and subtitle tracks inside CreatorFlowAI.",
    citations: ["CreatorFlowAI Phase 05 FlowEditor Specification"],
    contentVersionHash: "v1_shared_master",
    status: "published",
    approvedByAdminId: "owner_seed",
    publishedAtIso: "2026-12-03T00:00:00Z",
    updatedAtIso: "2026-12-03T00:00:00Z",
  },
  {
    articleId: "art_002",
    slug: "ai-video-editing-and-non-destructive-timeline-basics",
    title: "Non-Destructive Timeline Editing & Deterministic Export Basics",
    summary: "Split, trim, reorder clips, fix overlapping subtitles, and export clean PDF carousels or thumbnails locally without paying extra AI credits.",
    bodyParagraphs: [
      "Deterministic software processing handles timeline edits, undo/redo snapshots, SRT/VTT/ASS overlap cleanup, and PNG/SVG/PDF graphics exports cleanly at zero additional token cost.",
      "Before starting heavy renders, run FlowEditor timeline audits to surface playback speed or overlay adjustments explicitly—no settings are silently dropped.",
    ],
    author: "ProdXStore Editorial",
    category: "tutorial",
    tags: ["AI video editing", "FlowEditor", "FlowThumbnail", "Credit control"],
    language: "en",
    seoTitle: "Non-Destructive Timeline & Deterministic Exports — CreatorFlowAI",
    metaDescription: "Split, trim, manage subtitles, and build deterministic graphics cleanly inside CreatorFlowAI.",
    citations: ["CreatorFlowAI Phase 13 FlowEditor Integrity Spec"],
    contentVersionHash: "v1_timeline_basics",
    status: "published",
    approvedByAdminId: "owner_seed",
    publishedAtIso: "2026-12-03T00:00:00Z",
    updatedAtIso: "2026-12-03T00:00:00Z",
  },
  {
    articleId: "art_003",
    slug: "transparent-ai-credit-reservation-settlement-and-refunds",
    title: "How CreatorFlowAI Prevents Double-Charging With Atomic Credit Reservations",
    summary: "Understand how Reserve -> Settle -> Auto-Refund protects your creator balance whenever external generation fails or times out.",
    bodyParagraphs: [
      "Whenever an external generation job begins, required credits move into temporary reservation—separated cleanly from your Spendable Balance.",
      "If a job succeeds, only settled usage clears; if it fails or cancels cleanly, reserved credits automatically return to your spendable wallet.",
    ],
    author: "ProdXStore FinOps Team",
    category: "product_update",
    tags: ["Credits", "FinOps", "Transparency", "Creator Billing"],
    language: "en",
    seoTitle: "Transparent AI Credit Accounting — CreatorFlowAI",
    metaDescription: "Explore how atomic Reserve, Settle, and Auto-Refund credit protection works inside CreatorFlowAI.",
    citations: ["CreatorFlowAI Phase 09 Credit Ledger Architecture"],
    contentVersionHash: "v1_credit_transparency",
    status: "published",
    approvedByAdminId: "owner_seed",
    publishedAtIso: "2026-12-03T00:00:00Z",
    updatedAtIso: "2026-12-03T00:00:00Z",
  },
];

export function createBlogRepository(seed: MarketingArticleRecord[] = INITIAL_VERIFIED_BLOG_ARTICLES) {
  const articles: MarketingArticleRecord[] = seed.map((a) => ({ ...a }));

  function createDraft(
    actor: { isAdmin: boolean },
    input: Omit<MarketingArticleRecord, "articleId" | "contentVersionHash" | "status" | "approvedByAdminId" | "publishedAtIso" | "updatedAtIso">,
  ): { ok: true; article: MarketingArticleRecord } | { ok: false; error: string } {
    if (!actor.isAdmin) return { ok: false, error: "Forbidden: admin role required to author blog drafts." };
    const cleanSlug = input.slug.trim().toLowerCase().replace(/[^a-z0-9-]+/g, "-");
    if (!cleanSlug || articles.some((a) => a.slug === cleanSlug)) {
      return { ok: false, error: "Article slug must be unique and non-empty." };
    }
    const record: MarketingArticleRecord = {
      ...input,
      slug: cleanSlug,
      articleId: `art_${(articles.length + 1).toString().padStart(3, "0")}`,
      contentVersionHash: `hash_${Date.now().toString(36)}`,
      status: "draft",
      approvedByAdminId: null,
      publishedAtIso: null,
      updatedAtIso: new Date().toISOString(),
    };
    articles.unshift(record);
    return { ok: true, article: { ...record } };
  }

  function updateDraft(
    actor: { isAdmin: boolean },
    articleId: string,
    patch: Partial<Pick<MarketingArticleRecord, "title" | "summary" | "bodyParagraphs" | "seoTitle" | "metaDescription">>,
  ): { ok: true; article: MarketingArticleRecord } | { ok: false; error: string } {
    if (!actor.isAdmin) return { ok: false, error: "Forbidden." };
    const found = articles.find((a) => a.articleId === articleId);
    if (!found) return { ok: false, error: "Article not found." };
    Object.assign(found, patch);
    found.contentVersionHash = `hash_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 5)}`;
    // Content edits invalidate prior approval cleanly (§28)
    found.approvedByAdminId = null;
    if (found.status === "approved" || found.status === "published") found.status = "review";
    found.updatedAtIso = new Date().toISOString();
    return { ok: true, article: { ...found } };
  }

  function approveAndPublish(
    actor: { userId: string; isAdmin: boolean },
    articleId: string,
    publishNow: boolean,
  ): { ok: true; article: MarketingArticleRecord } | { ok: false; error: string } {
    if (!actor.isAdmin) return { ok: false, error: "Forbidden: only admins can approve/publish articles." };
    const found = articles.find((a) => a.articleId === articleId);
    if (!found) return { ok: false, error: "Article not found." };
    found.approvedByAdminId = actor.userId;
    found.status = publishNow ? "published" : "approved";
    if (publishNow) found.publishedAtIso = new Date().toISOString();
    found.updatedAtIso = new Date().toISOString();
    return { ok: true, article: { ...found } };
  }

  function listPublicPublished() {
    return articles.filter((a) => a.status === "published").map((a) => ({ ...a }));
  }

  function listAllForAdmin(actor: { isAdmin: boolean }) {
    return actor.isAdmin ? articles.map((a) => ({ ...a })) : [];
  }

  return { createDraft, updateDraft, approveAndPublish, listPublicPublished, listAllForAdmin };
}

// ---------------------------------------------------------------------------
// §15 Distinct SEO Use-Case Landing Templates (Zero Thin Keyword Duplicates)
// ---------------------------------------------------------------------------

export type SeoUseCaseTemplate = {
  slug: string;
  title: string;
  segment: string;
  languageFocus: "EN / Multilingual" | "Telugu" | "Hindi";
  summary: string;
  verifiedCapabilities: string[];
  honestLimitations: string[];
  workflowSteps: string[];
  faq: { q: string; a: string };
};

export const SEO_USE_CASE_TEMPLATES: readonly SeoUseCaseTemplate[] = [
  {
    slug: "ai-video-creator",
    title: "AI Video & Documentary Production Studio",
    segment: "YouTubers & Documentary Filmmakers",
    languageFocus: "EN / Multilingual",
    summary: "Plan researched chapters, lock scripts by version, compose scenes on a multi-track timeline, and prepare downloadable export packages.",
    verifiedCapabilities: ["Multi-track non-destructive FlowEditor", "Chapter-level script regeneration", "Deterministic Thumbnail & Carousel ZIP exports"],
    honestLimitations: ["Multi-minute cloud MP4 rendering in production requires provisioning external RENDER_WORKER_URL.", "External AI scenes count against approved credits when live APIs are enabled."],
    workflowSteps: ["Topic & Research Brief", "Scene Script Approval", "Visual Master Timeline", "Export Bundle"],
    faq: { q: "Does CreatorFlowAI replace manual editing?", a: "It generates structured drafts and lets you inspect, split, trim, and undo/redo every track explicitly." },
  },
  {
    slug: "telugu-video-creator",
    title: "Telugu AI Video, Script & Subtitle Studio",
    segment: "Telugu Creators & Educators",
    languageFocus: "Telugu",
    summary: "Author native Telugu Unicode scripts (`U+0C00..0C7F`), manage glossary pronunciations, align `.SRT/.ASS` subtitles, and reuse one Visual Master across languages.",
    verifiedCapabilities: ["Telugu Unicode script & SRT/VTT/ASS exports", "Brand & pronunciation glossary checks", "Single Visual Master localization"],
    honestLimitations: ["Automatic regional audio speech-to-text requires external STT setup.", "Always perform native human pronunciation review before final distribution."],
    workflowSteps: ["Telugu Script & Glossary", "Human Language Check", "Subtitle Timing Lock", "Shared Master Export"],
    faq: { q: "Do I have to re-generate visuals for Telugu vs English?", a: "No. Your Raw Visual Master stays intact while only narration and subtitle tracks swap cleanly." },
  },
  {
    slug: "hindi-video-creator",
    title: "Hindi Creator Studio & Multilingual Dubbing Prep",
    segment: "Hindi Educators & Channels",
    languageFocus: "Hindi",
    summary: "Produce conversational Hindi scripts (`U+0900..097F`), clean Hinglish terminology via brand glossaries, and sync captions accurately.",
    verifiedCapabilities: ["Devanagari Unicode scripts & graphics overlays", "CPS subtitle reading-pace check", "Reusable Hindi brand templates"],
    honestLimitations: ["Translation accuracy is verified structurally and requires creator review prior to publishing."],
    workflowSteps: ["Hindi Script Draft", "Glossary & Tone Check", "Subtitle Sync", "Package Download"],
    faq: { q: "Are mixed English-Hindi tech terms preserved?", a: "Yes—your glossary pins technical and brand names cleanly across scripts and captions." },
  },
  {
    slug: "ai-thumbnail-carousel-studio",
    title: "Deterministic Thumbnail & LinkedIn Carousel Studio",
    segment: "Designers, Reviewers & B2B Creators",
    languageFocus: "EN / Multilingual",
    summary: "Build crisp multi-slide carousels and high-contrast YouTube thumbnails outputting vector SVG, PNG, JPEG, jsPDF PDFs, and ZIP kits without extra AI token burn.",
    verifiedCapabilities: ["Deterministic browser PDF/ZIP/PNG export", "Reusable Brand Kit colors & fonts", "EN/TE/HI typography presets"],
    honestLimitations: ["Readability badges are deterministic contrast/density checks, not guaranteed live CTR predictions."],
    workflowSteps: ["Choose Format", "Apply Brand Kit", "Edit Slide Layers", "Download ZIP/PDF"],
    faq: { q: "Do slide edits consume AI credits?", a: "Deterministic layer edits and PDF/ZIP exports cost zero AI generation credits." },
  },
];

// ---------------------------------------------------------------------------
// §26 Opt-In Social Proof Store (Never Fabricates Testimonials)
// ---------------------------------------------------------------------------

export type CustomerTestimonial = {
  testimonialId: string;
  authorDisplay: string;
  roleLabel: string;
  quote: string;
  permissionGranted: boolean;
  approvedByAdminId: string | null;
  withdrawnAtIso: string | null;
  isSyntheticTest: boolean;
};

export function createTestimonialStore() {
  const items: CustomerTestimonial[] = [];

  function submitTestimonial(input: Omit<CustomerTestimonial, "testimonialId" | "approvedByAdminId" | "withdrawnAtIso">) {
    const rec: CustomerTestimonial = {
      ...input,
      testimonialId: `testm_${(items.length + 1).toString().padStart(3, "0")}`,
      approvedByAdminId: null,
      withdrawnAtIso: null,
    };
    items.push(rec);
    return { ...rec };
  }

  function approveTestimonial(actor: { userId: string; isAdmin: boolean }, testimonialId: string) {
    if (!actor.isAdmin) return { ok: false as const, error: "Forbidden." };
    const found = items.find((i) => i.testimonialId === testimonialId);
    if (!found || !found.permissionGranted || found.withdrawnAtIso) {
      return { ok: false as const, error: "Cannot approve testimonial without active publication permission." };
    }
    found.approvedByAdminId = actor.userId;
    return { ok: true as const, testimonial: { ...found } };
  }

  function withdrawPermission(testimonialId: string) {
    const found = items.find((i) => i.testimonialId === testimonialId);
    if (!found) return false;
    found.withdrawnAtIso = new Date().toISOString();
    found.approvedByAdminId = null;
    return true;
  }

  function listPublicApproved() {
    return items.filter(
      (i) => i.permissionGranted && Boolean(i.approvedByAdminId) && !i.withdrawnAtIso && !i.isSyntheticTest,
    );
  }

  return { submitTestimonial, approveTestimonial, withdrawPermission, listPublicApproved };
}

// ---------------------------------------------------------------------------
// §33 30-Day Organic Marketing Calendar (Editable Template — Zero Auto-Run)
// ---------------------------------------------------------------------------

export type OrganicCalendarDay = {
  day: number;
  week: 1 | 2 | 3 | 4;
  theme: "Awareness" | "Education & Demos" | "Multilingual Tutorials" | "Conversion & Activation";
  weekdayPlan: string;
  topic: string;
  audience: string;
  language: "en" | "te" | "hi";
  platform: string;
  format: string;
  hook: string;
  cta: string;
  reusableAssets: string;
  estimatedSpendUsd: number;
  approvalRequired: true;
};

const WEEKDAY_NAMES = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"] as const;

export const THIRTY_DAY_ORGANIC_CALENDAR: readonly OrganicCalendarDay[] = Array.from({ length: 30 }, (_, idx) => {
  const day = idx + 1;
  const week = (Math.min(4, Math.floor(idx / 7) + 1)) as 1 | 2 | 3 | 4;
  const weekday = WEEKDAY_NAMES[idx % 7];
  const theme: OrganicCalendarDay["theme"] =
    week === 1
      ? "Awareness"
      : week === 2
        ? "Education & Demos"
        : week === 3
          ? "Multilingual Tutorials"
          : "Conversion & Activation";

  const langCycle: Array<"en" | "te" | "hi"> = ["en", "en", "te", "en", "en", "hi", "en"];
  const language = weekday === "Wednesday" ? "te" : weekday === "Saturday" ? "hi" : langCycle[idx % 7];

  const topicsByWeekday: Record<string, string> = {
    Monday: `Day ${day}: How creators structure YouTube hooks with FlowWriter & manual timeline checks`,
    Tuesday: `Day ${day}: CreatorFlowAI Feature Demo — Non-destructive split, trim & Visual Master lock`,
    Wednesday: `Day ${day}: తెలుగు క్రియేటర్ల కోసం ఒకే విజువల్ మాస్టర్‌తో స్క్రిప్ట్ మరియు సబ్‌టైటిల్స్`,
    Thursday: `Day ${day}: Video editing & subtitle overlap fixing tutorial in FlowSubtitle`,
    Friday: `Day ${day}: Deterministic Thumbnail & Carousel PDF/ZIP workflows without burning tokens`,
    Saturday: `Day ${day}: हिंदी क्रिएटर्स के लिए एक प्रोजेक्ट से तेज़ मल्टी-लैंग्वेज कंटेंट वर्कफ़्लो`,
    Sunday: `Day ${day}: Weekly CreatorFlowAI transparent Reserve -> Settle credit walkthrough`,
  };

  return {
    day,
    week,
    theme,
    weekdayPlan: weekday,
    topic: topicsByWeekday[weekday],
    audience:
      language === "te"
        ? "Telugu Content Creators"
        : language === "hi"
          ? "Hindi Educators & Creators"
          : "YouTubers & Tech Educators",
    language,
    platform: day % 3 === 0 ? "YouTube Shorts / Instagram Reels" : day % 2 === 0 ? "YouTube + LinkedIn Carousel" : "Blog + X/LinkedIn",
    format: weekday === "Friday" ? "Multi-slide Carousel PDF/ZIP" : day % 3 === 0 ? "9:16 Short (<=45s)" : "16:9 Walkthrough / Article",
    hook:
      language === "te"
        ? "ప్రతి భాషకు మళ్ళీ విజువల్స్ ఎందుకు రీజెనరేట్ చేయాలి?"
        : language === "hi"
          ? "हर भाषा के लिए वीडियो दोबारा रेंडर क्यों करें?"
          : "Stop rebuilding your whole video timeline when one scene or language changes.",
    cta: "Try CreatorFlowAI workspace at your own pace via /use-cases",
    reusableAssets: "Internal CreatorFlowAI Screenshots + Raw Visual Master Template",
    estimatedSpendUsd: 0,
    approvalRequired: true,
  };
});
