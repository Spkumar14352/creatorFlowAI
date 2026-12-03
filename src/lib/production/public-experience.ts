/**
 * Phase 11 — Public Website, Onboarding, Help Center KB & Support Ticket Core.
 *
 * Truthfulness & Security Rules:
 *  - Every advertised feature matches Phase 10 `PRODUCTION-FEATURE-AVAILABILITY.md`.
 *  - Onboarding completion & credit/profile seeding are strictly idempotent.
 *  - Support tickets enforce strict owner checks (`userId` ownership isolation).
 *  - Password recovery and auth helpers never log tokens or raw passwords.
 */

export type FeatureLaunchBadge =
  | "operational"
  | "cloud_video_worker_note"
  | "mock_oauth_pending";

export type PublicFeatureSpec = {
  id: string;
  category:
    | "ai_production"
    | "media_editing"
    | "intelligence"
    | "automation"
    | "distribution";
  title: string;
  summary: string;
  useCases: string[];
  badge: FeatureLaunchBadge;
  badgeLabel: string;
  ctaPath: string;
  ctaLabel: string;
};

export const VERIFIED_PUBLIC_FEATURES: readonly PublicFeatureSpec[] = [
  {
    id: "ai-video-studio",
    category: "ai_production",
    title: "AI Video & Script Pipeline",
    summary:
      "Transform a topic or pasted script into scene-by-scene breakdowns, character sheets, narration cues, and visuals — with human review before media credits spend.",
    useCases: ["YouTubers", "Tech Explainers", "Educators"],
    badge: "operational",
    badgeLabel: "Operational",
    ctaPath: "/videos",
    ctaLabel: "Open Video Studio",
  },
  {
    id: "documentary-studio",
    category: "ai_production",
    title: "Documentary Studio",
    summary:
      "Multi-chapter documentary planning with source provenance notes, chapter math, and selective scene regeneration without losing approved media.",
    useCases: ["Documentary Creators", "Long-Form Channels"],
    badge: "operational",
    badgeLabel: "Operational",
    ctaPath: "/documentary",
    ctaLabel: "Explore Documentary",
  },
  {
    id: "script-storyboard",
    category: "ai_production",
    title: "Script & Storyboard Editors",
    summary:
      "Full Telugu, Hindi, and English Unicode script editing with version snapshots, exact approval hashes, and scene blueprint cards.",
    useCases: ["Multilingual Creators", "Writers"],
    badge: "operational",
    badgeLabel: "Operational",
    ctaPath: "/script-editor",
    ctaLabel: "Open Script Editor",
  },
  {
    id: "image-character-studios",
    category: "ai_production",
    title: "Image & Character Studios",
    summary:
      "Generate styled artwork and keep a consistent character reference bible across scenes, with zero-credit local derived edits.",
    useCases: ["Visual Storytellers", "Product Promos"],
    badge: "operational",
    badgeLabel: "Operational",
    ctaPath: "/images",
    ctaLabel: "Open Image Studio",
  },
  {
    id: "timeline-flowrender",
    category: "media_editing",
    title: "Professional Timeline & FlowRender",
    summary:
      "Non-destructive multi-track timeline (cut, split, trim, reorder, undo/redo) and reusable Raw Visual Master branching into EN, TE, and HI exports.",
    useCases: ["Video Editors", "Regional Translators"],
    badge: "cloud_video_worker_note",
    badgeLabel: "FFmpeg Local / Worker Export",
    ctaPath: "/timeline",
    ctaLabel: "Open Timeline Editor",
  },
  {
    id: "thumbnails-carousels",
    category: "media_editing",
    title: "Thumbnail & Carousel Studios",
    summary:
      "Multi-layer vector-to-PNG/JPEG thumbnail and carousel builder with Noto Telugu/Hindi font support, PDF deck export, and layout legibility checks.",
    useCases: ["LinkedIn Creators", "Instagram Marketers"],
    badge: "operational",
    badgeLabel: "Operational",
    ctaPath: "/thumbnails",
    ctaLabel: "Open Thumbnail Studio",
  },
  {
    id: "audio-subtitle-studios",
    category: "media_editing",
    title: "Voiceover, Audio & Subtitle Studios",
    summary:
      "WAV audio mixing with ducking & fades plus independent EN, TE, and HI SRT/VTT/ASS caption tracks with overlap repair.",
    useCases: ["Narrators", "Course Creators"],
    badge: "operational",
    badgeLabel: "Operational",
    ctaPath: "/subtitles",
    ctaLabel: "Open Subtitle Studio",
  },
  {
    id: "virtual-vault-research",
    category: "intelligence",
    title: "Content Research & Virtual Vault",
    summary:
      "Organize notes, safe URLs, and GitHub metadata briefings into structured research workspaces and reusable episode prompts.",
    useCases: ["Tech Journalists", "Educators"],
    badge: "operational",
    badgeLabel: "Operational",
    ctaPath: "/research",
    ctaLabel: "Open Research",
  },
  {
    id: "library-templates-series",
    category: "automation",
    title: "Media Library, Brand Kits & Content Series",
    summary:
      "Hash-deduplicated DAM asset library, reusable Brand Kits, non-mutating studio templates, Content Series planners, and approval-gated DAG workflows.",
    useCases: ["Content Agencies", "Small Businesses"],
    badge: "operational",
    badgeLabel: "Operational",
    ctaPath: "/series",
    ctaLabel: "Open Series Studio",
  },
  {
    id: "export-approval-publish",
    category: "distribution",
    title: "Export Center & Approval Publishing Studio",
    summary:
      "Verified Ready-to-Publish ZIP/MP4 bundles with exact-version hash locks. Live direct posting & channel analytics are staged behind official platform OAuth reviews.",
    useCases: ["Publishing Teams", "Reviewers"],
    badge: "mock_oauth_pending",
    badgeLabel: "Export Live · OAuth Review Pending",
    ctaPath: "/approvals",
    ctaLabel: "Open Approvals",
  },
];

// ---------------------------------------------------------------------------
// Screen 31 — Idempotent Onboarding Persistence
// ---------------------------------------------------------------------------

export type OnboardingStatus = "not_started" | "in_progress" | "completed" | "skipped";

export type OnboardingState = {
  userId: string;
  version: number;
  status: OnboardingStatus;
  currentStep: number;
  creatorRoles: string[];
  contentGoals: string[];
  preferredLanguages: Array<"en" | "te" | "hi">;
  defaultLanguage: "en" | "te" | "hi";
  brandName: string;
  brandPrimaryColor: string;
  preferredStyle: string;
  completedAtIso: string | null;
  updatedAtIso: string;
};

const ONBOARDING_STORAGE_PREFIX = "cfv2:onboarding:v1:";

export function createDefaultOnboardingState(userId: string): OnboardingState {
  return {
    userId,
    version: 1,
    status: "not_started",
    currentStep: 1,
    creatorRoles: [],
    contentGoals: [],
    preferredLanguages: ["en"],
    defaultLanguage: "en",
    brandName: "",
    brandPrimaryColor: "#7C3AED",
    preferredStyle: "Cinematic",
    completedAtIso: null,
    updatedAtIso: new Date().toISOString(),
  };
}

export function readOnboardingState(userId: string): OnboardingState {
  if (typeof window === "undefined") return createDefaultOnboardingState(userId);
  try {
    const raw = window.localStorage.getItem(`${ONBOARDING_STORAGE_PREFIX}${userId}`);
    if (!raw) return createDefaultOnboardingState(userId);
    const parsed = JSON.parse(raw) as OnboardingState;
    if (parsed.userId !== userId) return createDefaultOnboardingState(userId);
    return parsed;
  } catch {
    return createDefaultOnboardingState(userId);
  }
}

export function saveOnboardingState(state: OnboardingState): OnboardingState {
  const next: OnboardingState = {
    ...state,
    currentStep: Math.max(1, Math.min(6, state.currentStep)),
    updatedAtIso: new Date().toISOString(),
  };
  if (typeof window !== "undefined") {
    window.localStorage.setItem(`${ONBOARDING_STORAGE_PREFIX}${state.userId}`, JSON.stringify(next));
  }
  return next;
}

export function completeOnboardingIdempotent(state: OnboardingState): {
  state: OnboardingState;
  alreadyCompleted: boolean;
} {
  if (state.status === "completed" && state.completedAtIso) {
    return { state, alreadyCompleted: true };
  }
  const done: OnboardingState = saveOnboardingState({
    ...state,
    status: "completed",
    currentStep: 6,
    completedAtIso: new Date().toISOString(),
  });
  return { state: done, alreadyCompleted: false };
}

export function shouldRedirectToOnboarding(state: OnboardingState): boolean {
  return state.status === "not_started" || state.status === "in_progress";
}

// ---------------------------------------------------------------------------
// Screen 33 — Help Center Knowledge Base & Owner-Scoped Support Tickets
// ---------------------------------------------------------------------------

export type HelpCategory =
  | "getting_started"
  | "ai_production"
  | "media_editing"
  | "automation"
  | "billing_credits"
  | "troubleshooting";

export type HelpArticle = {
  id: string;
  slug: string;
  category: HelpCategory;
  categoryLabel: string;
  title: string;
  summary: string;
  keywords: string[];
  updatedAt: string;
  body: string[];
};

export const HELP_CATEGORIES: ReadonlyArray<{ id: HelpCategory; label: string }> = [
  { id: "getting_started", label: "Getting Started" },
  { id: "ai_production", label: "AI Content Creation" },
  { id: "media_editing", label: "Professional Editing" },
  { id: "automation", label: "Automation & Vault" },
  { id: "billing_credits", label: "Billing & Credits" },
  { id: "troubleshooting", label: "Troubleshooting" },
];

export const HELP_ARTICLES: readonly HelpArticle[] = [
  {
    id: "kb-start-01",
    slug: "create-account-and-first-project",
    category: "getting_started",
    categoryLabel: "Getting Started",
    title: "Creating your account & starting your first project",
    summary: "Sign up with email or Google, complete optional onboarding preferences, and launch your first workspace.",
    keywords: ["signup", "onboarding", "project", "dashboard", "free credits"],
    updatedAt: "2026-12-02",
    body: [
      "Create an account at /auth?mode=signup using email & password (or configured Google Sign-In).",
      "New accounts receive the configured 50 one-time signup credits upon creation without adding a card.",
      "Follow the 6-step onboarding flow (/onboarding) or click Skip for Now at any step to open your Main Dashboard (/dashboard) directly.",
    ],
  },
  {
    id: "kb-lang-02",
    slug: "multilingual-telugu-hindi-english",
    category: "ai_production",
    categoryLabel: "AI Content Creation",
    title: "Creating Telugu, Hindi, and English videos from one visual master",
    summary: "Reuse one approved Raw Visual Master while authoring independent localized scripts, voiceovers, and subtitles.",
    keywords: ["telugu", "hindi", "english", "unicode", "visual master", "multilingual"],
    updatedAt: "2026-12-02",
    body: [
      "Author or translate scripts in Script Editor (/script-editor) with full Unicode preservation for Telugu and Hindi.",
      "In Timeline Editor (/timeline), lock your clean Raw Visual Master (no burnt subtitles) once approved, then export independent EN, TE, and HI subtitle tracks.",
      "Review generated regional-language audio and text with a human speaker before publishing.",
    ],
  },
  {
    id: "kb-edit-03",
    slug: "timeline-thumbnails-and-exports",
    category: "media_editing",
    categoryLabel: "Professional Editing",
    title: "Editing timelines, thumbnails, carousels & exporting ZIP/PDF/MP4",
    summary: "Use FlowEditor, Thumbnail Studio, Carousel Studio, and Export Center for verified downloadable outputs.",
    keywords: ["timeline", "thumbnail", "carousel", "pdf", "zip", "mp4", "export"],
    updatedAt: "2026-12-02",
    body: [
      "Thumbnails and carousels export deterministically in your browser to SVG, PNG, JPEG, PDF (jsPDF), and ZIP bundles.",
      "MP4 video renders pass automatic FFprobe codec/dimension validation before registration inside Export Center (/queue).",
      "Full cloud server video rendering on Vercel requires a configured remote render worker when producing multi-scene HD videos online.",
    ],
  },
  {
    id: "kb-auto-04",
    slug: "virtual-vault-and-approval-locks",
    category: "automation",
    categoryLabel: "Automation & Vault",
    title: "How Virtual Vault, Content Series, and Exact-Version Approvals protect your brand",
    summary: "Understand series credit caps, workflow approval gates, and why edits invalidate stale approvals.",
    keywords: ["vault", "series", "workflow", "approval", "hash"],
    updatedAt: "2026-12-02",
    body: [
      "Virtual Vault validates external URLs against internal network SSRF targets and filters untrusted prompt injection strings.",
      "Every approved video or post stores an exact content hash; changing a title, caption, or cut automatically marks the approval stale until a human re-approves.",
    ],
  },
  {
    id: "kb-bill-05",
    slug: "credits-wallet-and-razorpay-billing",
    category: "billing_credits",
    categoryLabel: "Billing & Credits",
    title: "How Credits Work: Available vs Reserved vs Spendable + Refunds",
    summary: "Understand credit reservations during active jobs, automatic failure refunds, Razorpay checkout, and cancellation.",
    keywords: ["credits", "wallet", "reserved", "razorpay", "invoice", "cancel", "refund"],
    updatedAt: "2026-12-02",
    body: [
      "When a paid job starts, required credits move to Reserved until the output validates. If a provider call fails, reserved credits refund automatically.",
      "Billing (/billing) clearly displays Available Balance, Reserved for Active Jobs, and Spendable Now without hiding fees.",
      "Payments are priced on the server in INR paise via Razorpay with webhook deduplication, and receipts live in /invoices.",
    ],
  },
  {
    id: "kb-trouble-06",
    slug: "troubleshooting-unavailable-features-and-errors",
    category: "troubleshooting",
    categoryLabel: "Troubleshooting",
    title: "Troubleshooting failed jobs, unavailable publishing, or missing keys",
    summary: "What to check when social publishing is in mock mode, STT is unavailable, or a render pauses.",
    keywords: ["error", "failed", "publishing", "youtube", "instagram", "stt", "support"],
    updatedAt: "2026-12-02",
    body: [
      "Direct publishing to YouTube, Instagram, Facebook, and LinkedIn currently operates in Mock Preparation mode while platform OAuth App Reviews are pending — download your Ready-to-Publish ZIP bundle to post manually.",
      "Automated audio speech-to-text requires configuring an external STT provider; manual SRT/VTT editing and timing tools remain available without external keys.",
      "Need team assistance? Submit a support ticket below with your project or job reference.",
    ],
  },
];

export function searchHelpArticles(query: string, category: HelpCategory | "all" = "all"): HelpArticle[] {
  const q = query.trim().toLowerCase();
  return HELP_ARTICLES.filter((a) => {
    if (category !== "all" && a.category !== category) return false;
    if (!q) return true;
    return (
      a.title.toLowerCase().includes(q) ||
      a.summary.toLowerCase().includes(q) ||
      a.keywords.some((k) => k.toLowerCase().includes(q)) ||
      a.body.some((p) => p.toLowerCase().includes(q))
    );
  });
}

export type CustomerFeedbackCategory =
  | "app_bug"
  | "generation_quality"
  | "video_render"
  | "narration_issue"
  | "subtitle_issue"
  | "billing_credits"
  | "missing_credits"
  | "workflow_difficulty"
  | "feature_request"
  | "general_suggestion";

export type AdminFeedbackClassification =
  | "critical_defect"
  | "functional_problem"
  | "usability_problem"
  | "performance_issue"
  | "ai_quality_issue"
  | "commercial_issue"
  | "feature_request";

export type SupportTicketRecord = {
  ticketId: string;
  ownerUserId: string;
  category: CustomerFeedbackCategory | string;
  affectedFeature: string | null;
  subject: string;
  description: string;
  projectRef: string | null;
  jobRef: string | null;
  attachmentName: string | null;
  priority: "low" | "normal" | "high" | "urgent";
  status: "open" | "triaged" | "resolved";
  adminClassification: AdminFeedbackClassification | null;
  resolutionNotes: string | null;
  isSyntheticTest: boolean;
  createdAtIso: string;
};

const MAX_ATTACHMENT_BYTES = 5 * 1024 * 1024;
const ALLOWED_ATTACHMENT_EXTS = [".png", ".jpg", ".jpeg", ".pdf", ".txt", ".srt", ".json"];

export function validateSupportAttachment(file: { name: string; byteSize: number }): {
  valid: boolean;
  reason?: string;
} {
  const cleanName = file.name.trim().toLowerCase();
  if (!cleanName || cleanName.includes("..") || cleanName.includes("/") || cleanName.includes("\\")) {
    return { valid: false, reason: "Invalid attachment filename." };
  }
  if (!ALLOWED_ATTACHMENT_EXTS.some((ext) => cleanName.endsWith(ext))) {
    return { valid: false, reason: "Unsupported file type. Allowed: png, jpg, pdf, txt, srt, json." };
  }
  if (file.byteSize <= 0 || file.byteSize > MAX_ATTACHMENT_BYTES) {
    return { valid: false, reason: "Attachment must be between 1 byte and 5 MB." };
  }
  return { valid: true };
}

export function createSupportTicketStore() {
  const tickets: SupportTicketRecord[] = [];

  function submitTicket(input: {
    ownerUserId: string;
    category: string;
    affectedFeature?: string | null;
    subject: string;
    description: string;
    projectRef?: string | null;
    jobRef?: string | null;
    priority?: "low" | "normal" | "high" | "urgent";
    attachment?: { name: string; byteSize: number } | null;
    isSyntheticTest?: boolean;
  }): { ok: true; ticket: SupportTicketRecord } | { ok: false; error: string } {
    if (!input.ownerUserId) return { ok: false, error: "Authentication required to create a support ticket." };
    if (input.subject.trim().length < 3 || input.description.trim().length < 10) {
      return { ok: false, error: "Subject (min 3 chars) and description (min 10 chars) are required." };
    }
    if (input.attachment) {
      const check = validateSupportAttachment(input.attachment);
      if (!check.valid) return { ok: false, error: check.reason ?? "Invalid attachment" };
    }
    const ticket: SupportTicketRecord = {
      ticketId: `tkt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      ownerUserId: input.ownerUserId,
      category: input.category.trim() || "general_suggestion",
      affectedFeature: input.affectedFeature?.trim() || null,
      subject: input.subject.trim().slice(0, 150),
      description: input.description.trim().slice(0, 2000),
      projectRef: input.projectRef?.trim() || null,
      jobRef: input.jobRef?.trim() || null,
      attachmentName: input.attachment?.name ?? null,
      priority: input.priority ?? (input.category === "missing_credits" || input.category === "billing_credits" ? "high" : "normal"),
      status: "open",
      adminClassification: null,
      resolutionNotes: null,
      isSyntheticTest: Boolean(input.isSyntheticTest),
      createdAtIso: new Date().toISOString(),
    };
    tickets.unshift(ticket);
    return { ok: true, ticket };
  }

  function listTicketsForUser(requestingUserId: string): SupportTicketRecord[] {
    if (!requestingUserId) return [];
    return tickets.filter((t) => t.ownerUserId === requestingUserId);
  }

  function listAllTicketsForAdmin(actor: { isAdmin: boolean }): SupportTicketRecord[] {
    if (!actor.isAdmin) return [];
    return tickets.map((t) => ({ ...t }));
  }

  function classifyTicket(
    actor: { isAdmin: boolean },
    input: {
      ticketId: string;
      classification: AdminFeedbackClassification;
      status?: "open" | "triaged" | "resolved";
      resolutionNotes?: string;
    },
  ): { ok: true; ticket: SupportTicketRecord } | { ok: false; error: string } {
    if (!actor.isAdmin) return { ok: false, error: "Forbidden: admin role required to triage feedback." };
    const found = tickets.find((t) => t.ticketId === input.ticketId);
    if (!found) return { ok: false, error: "Ticket not found." };
    found.adminClassification = input.classification;
    found.status = input.status ?? "triaged";
    if (typeof input.resolutionNotes === "string") {
      found.resolutionNotes = input.resolutionNotes.trim().slice(0, 1000) || null;
    }
    return { ok: true, ticket: { ...found } };
  }

  function getTicketById(ticketId: string, requestingUserId: string): {
    allowed: boolean;
    ticket: SupportTicketRecord | null;
  } {
    const found = tickets.find((t) => t.ticketId === ticketId);
    if (!found || found.ownerUserId !== requestingUserId) {
      return { allowed: false, ticket: null };
    }
    return { allowed: true, ticket: found };
  }

  return { submitTicket, listTicketsForUser, listAllTicketsForAdmin, classifyTicket, getTicketById };
}

export function buildPublicStructuredDataJsonLd() {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        name: "ProdXStore — CreatorFlowAI",
        url: "https://creatorflowai.prodxstore.com",
        description: "CreatorFlowAI by ProdXStore: From Idea to Ready-to-Publish Content.",
      },
      {
        "@type": "SoftwareApplication",
        name: "CreatorFlowAI",
        applicationCategory: "MultimediaApplication",
        operatingSystem: "Web",
        description:
          "AI-powered content production workspace for scripts, storyboards, timelines, multilingual subtitles, thumbnails, carousels, and exports.",
      },
    ],
  };
}
