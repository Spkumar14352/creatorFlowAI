/**
 * Phase 13 — Production Error Intelligence & Feature Configuration Readiness (§7, §8).
 *
 * Guardrails:
 *  - Groups repeated errors deterministically by `category::route::feature::signature`.
 *  - Distinguishes expected authorization denials (`401`/`403`, missing session) from defects.
 *  - Redacts secrets, Bearer tokens, JWTs, API keys, and passwords before recording.
 *  - Validates feature-specific env independence so Public Pricing (`/pricing`) never
 *    depends on unrelated AI, publishing, or render-worker secrets, and never invents fallback prices.
 */

export type ErrorCategory =
  | "server_config"
  | "supabase_connection"
  | "auth_failure"
  | "expected_auth_block"
  | "pricing_retrieval"
  | "ai_provider"
  | "generation_timeout"
  | "render_failure"
  | "storage_failure"
  | "payment_failure"
  | "webhook_failure"
  | "credit_reconciliation"
  | "browser_exception"
  | "broken_route";

export type ErrorResolutionStatus = "open" | "investigating" | "mitigated" | "resolved";

export type CaptureErrorInput = {
  category: ErrorCategory;
  affectedRoute: string;
  affectedFeature: string;
  message: string;
  appVersion?: string;
  environment?: "local" | "preview" | "production";
  requestId?: string | null;
  jobId?: string | null;
  upstreamStatus?: number | null;
  isExpectedAuthFailure?: boolean;
  timestampIso?: string;
};

export type GroupedProductionError = {
  errorId: string;
  fingerprint: string;
  category: ErrorCategory;
  affectedRoute: string;
  affectedFeature: string;
  appVersion: string;
  environment: "local" | "preview" | "production";
  firstSeenAt: string;
  lastSeenAt: string;
  lastRequestId: string | null;
  lastJobId: string | null;
  upstreamStatus: number | null;
  frequency: number;
  isExpectedAuthFailure: boolean;
  resolutionStatus: ErrorResolutionStatus;
  safeMessage: string;
};

const SECRET_PATTERNS: RegExp[] = [
  /Bearer\s+[A-Za-z0-9\-._~+/]+=*/gi,
  /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}(?:\.[A-Za-z0-9_-]*)?\b/g,
  /\bsb_secret_[A-Za-z0-9_-]+\b/gi,
  /\bsk-or-[A-Za-z0-9_-]+\b/gi,
  /\bfal_[A-Za-z0-9_-]{8,}\b/gi,
  /\brzp_(?:live|test)_[A-Za-z0-9]+\b/gi,
  /(?:password|secret|token|api[_-]?key)\s*[:=]\s*[^\s,;]+/gi,
];

export function redactSensitiveTelemetry(raw: string): string {
  let cleaned = String(raw ?? "");
  for (const pat of SECRET_PATTERNS) {
    cleaned = cleaned.replace(pat, "[REDACTED]");
  }
  return cleaned.slice(0, 400);
}

function normalizeSignature(safeMsg: string): string {
  return safeMsg
    .toLowerCase()
    .replace(/\b[0-9a-f]{8,}\b/g, "<id>")
    .replace(/\d+/g, "<n>")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);
}

export function createErrorIntelligenceRegistry(defaults?: {
  appVersion?: string;
  environment?: "local" | "preview" | "production";
}) {
  const groups = new Map<string, GroupedProductionError>();
  const appVersion = defaults?.appVersion ?? "v2.0.0-phase13";
  const environment = defaults?.environment ?? "local";

  function recordError(input: CaptureErrorInput): GroupedProductionError {
    const safeMessage = redactSensitiveTelemetry(input.message);
    const isExpectedAuthFailure =
      typeof input.isExpectedAuthFailure === "boolean"
        ? input.isExpectedAuthFailure
        : input.category === "expected_auth_block" ||
          (input.category === "auth_failure" && (input.upstreamStatus === 401 || input.upstreamStatus === 403));

    const effectiveCategory: ErrorCategory =
      isExpectedAuthFailure && input.category === "auth_failure" ? "expected_auth_block" : input.category;

    const fingerprint = `${effectiveCategory}::${input.affectedRoute}::${input.affectedFeature}::${normalizeSignature(safeMessage)}`;
    const nowIso = input.timestampIso ?? new Date().toISOString();
    const existing = groups.get(fingerprint);

    if (existing) {
      existing.frequency += 1;
      existing.lastSeenAt = nowIso;
      existing.lastRequestId = input.requestId ?? existing.lastRequestId;
      existing.lastJobId = input.jobId ?? existing.lastJobId;
      existing.upstreamStatus = input.upstreamStatus ?? existing.upstreamStatus;
      return { ...existing };
    }

    const entry: GroupedProductionError = {
      errorId: `err_${(groups.size + 1).toString().padStart(4, "0")}`,
      fingerprint,
      category: effectiveCategory,
      affectedRoute: input.affectedRoute,
      affectedFeature: input.affectedFeature,
      appVersion: input.appVersion ?? appVersion,
      environment: input.environment ?? environment,
      firstSeenAt: nowIso,
      lastSeenAt: nowIso,
      lastRequestId: input.requestId ?? null,
      lastJobId: input.jobId ?? null,
      upstreamStatus: input.upstreamStatus ?? null,
      frequency: 1,
      isExpectedAuthFailure,
      resolutionStatus: isExpectedAuthFailure ? "resolved" : "open",
      safeMessage,
    };
    groups.set(fingerprint, entry);
    return { ...entry };
  }

  function updateResolution(errorId: string, status: ErrorResolutionStatus): boolean {
    for (const item of groups.values()) {
      if (item.errorId === errorId) {
        item.resolutionStatus = status;
        return true;
      }
    }
    return false;
  }

  function listGrouped(options?: { includeExpectedAuth?: boolean }): GroupedProductionError[] {
    const includeAuth = options?.includeExpectedAuth ?? true;
    return Array.from(groups.values())
      .filter((e) => includeAuth || !e.isExpectedAuthFailure)
      .map((e) => ({ ...e }))
      .sort((a, b) => b.frequency - a.frequency || b.lastSeenAt.localeCompare(a.lastSeenAt));
  }

  function summarizeDiagnostics() {
    const all = Array.from(groups.values());
    const defects = all.filter((e) => !e.isExpectedAuthFailure);
    return {
      totalUniqueGroups: all.length,
      defectGroupsOpen: defects.filter((e) => e.resolutionStatus === "open" || e.resolutionStatus === "investigating").length,
      expectedAuthBlocksCount: all.filter((e) => e.isExpectedAuthFailure).reduce((s, e) => s + e.frequency, 0),
      totalDefectOccurrences: defects.reduce((s, e) => s + e.frequency, 0),
    };
  }

  return { recordError, updateResolution, listGrouped, summarizeDiagnostics };
}

export const defaultErrorIntelligenceRegistry = createErrorIntelligenceRegistry();

// ---------------------------------------------------------------------------
// §8 Feature-Specific Configuration Readiness Validator (Isolated Dependencies)
// ---------------------------------------------------------------------------

export type FeatureConfigModuleId =
  | "public_pricing"
  | "auth_and_session"
  | "ai_text_studio"
  | "ai_media_studio"
  | "razorpay_billing"
  | "production_video_render";

export type FeatureConfigStatus = {
  moduleId: FeatureConfigModuleId;
  label: string;
  healthy: boolean;
  isolatedFromUnrelatedKeys: true;
  missingRequiredKeys: string[];
  missingOptionalKeys: string[];
  degradedBehavior: string;
  checkoutMustBlockOnFailure: boolean;
  inventedFallbackPricesAllowed: false;
};

export function evaluateFeatureConfigHealth(envPresent: Record<string, boolean>): FeatureConfigStatus[] {
  const hasPublicSupabaseUrl = Boolean(envPresent.SUPABASE_URL || envPresent.VITE_SUPABASE_URL);
  const hasPublicSupabaseKey = Boolean(envPresent.SUPABASE_PUBLISHABLE_KEY || envPresent.VITE_SUPABASE_PUBLISHABLE_KEY);
  const missingPublicSupabase: string[] = [];
  if (!hasPublicSupabaseUrl) missingPublicSupabase.push("SUPABASE_URL / VITE_SUPABASE_URL");
  if (!hasPublicSupabaseKey) missingPublicSupabase.push("SUPABASE_PUBLISHABLE_KEY / VITE_SUPABASE_PUBLISHABLE_KEY");

  const hasServiceRole = Boolean(envPresent.SUPABASE_SERVICE_ROLE_KEY || envPresent.SUPABASE_SECRET_KEY);
  const missingAuth = [...missingPublicSupabase, ...(hasServiceRole ? [] : ["SUPABASE_SERVICE_ROLE_KEY"])];

  const missingAiText = [
    ...(envPresent.OPENROUTER_API_KEY ? [] : ["OPENROUTER_API_KEY"]),
    ...(hasServiceRole ? [] : ["SUPABASE_SERVICE_ROLE_KEY"]),
  ];

  const missingAiMedia = [
    ...(envPresent.FAL_KEY ? [] : ["FAL_KEY"]),
    ...(hasServiceRole ? [] : ["SUPABASE_SERVICE_ROLE_KEY"]),
  ];

  const missingRazorpay = [
    ...(envPresent.RAZORPAY_KEY_ID ? [] : ["RAZORPAY_KEY_ID"]),
    ...(envPresent.RAZORPAY_KEY_SECRET ? [] : ["RAZORPAY_KEY_SECRET"]),
    ...(envPresent.RAZORPAY_WEBHOOK_SECRET ? [] : ["RAZORPAY_WEBHOOK_SECRET"]),
    ...(hasServiceRole ? [] : ["SUPABASE_SERVICE_ROLE_KEY"]),
  ];

  const missingRender = [
    ...(envPresent.RENDER_WORKER_URL ? [] : ["RENDER_WORKER_URL"]),
    ...(envPresent.RENDER_WORKER_TOKEN ? [] : ["RENDER_WORKER_TOKEN"]),
  ];

  return [
    {
      moduleId: "public_pricing",
      label: "Public Pricing Catalog (/pricing)",
      healthy: missingPublicSupabase.length === 0,
      isolatedFromUnrelatedKeys: true,
      missingRequiredKeys: missingPublicSupabase,
      missingOptionalKeys: [],
      degradedBehavior: "Show customer-safe unavailable card with Retry and block checkout; NEVER invent fallback prices.",
      checkoutMustBlockOnFailure: true,
      inventedFallbackPricesAllowed: false,
    },
    {
      moduleId: "auth_and_session",
      label: "Supabase Auth & Protected App Routes",
      healthy: missingAuth.length === 0,
      isolatedFromUnrelatedKeys: true,
      missingRequiredKeys: missingAuth,
      missingOptionalKeys: [],
      degradedBehavior: "Fail closed to /auth or service unavailable state cleanly without exposing raw secrets.",
      checkoutMustBlockOnFailure: true,
      inventedFallbackPricesAllowed: false,
    },
    {
      moduleId: "ai_text_studio",
      label: "Text AI Studios (FlowWriter / Research / Translate)",
      healthy: missingAiText.length === 0,
      isolatedFromUnrelatedKeys: true,
      missingRequiredKeys: missingAiText,
      missingOptionalKeys: envPresent.YOUTUBE_API_KEY ? [] : ["YOUTUBE_API_KEY"],
      degradedBehavior: "Block billable generation clearly; preserve deterministic manual editors & projects.",
      checkoutMustBlockOnFailure: false,
      inventedFallbackPricesAllowed: false,
    },
    {
      moduleId: "ai_media_studio",
      label: "Media AI Studios (FlowImage / FlowMotion / FlowVoice)",
      healthy: missingAiMedia.length === 0,
      isolatedFromUnrelatedKeys: true,
      missingRequiredKeys: missingAiMedia,
      missingOptionalKeys: envPresent.PIXABAY_API_KEY ? [] : ["PIXABAY_API_KEY"],
      degradedBehavior: "Allow deterministic SVG/PNG/PDF/WAV studios cleanly while marking cloud generation unconfigured.",
      checkoutMustBlockOnFailure: false,
      inventedFallbackPricesAllowed: false,
    },
    {
      moduleId: "razorpay_billing",
      label: "Razorpay Checkout & Webhooks",
      healthy: missingRazorpay.length === 0 && missingPublicSupabase.length === 0,
      isolatedFromUnrelatedKeys: true,
      missingRequiredKeys: [...missingPublicSupabase, ...missingRazorpay],
      missingOptionalKeys: [],
      degradedBehavior: "Block order creation cleanly when server pricing or Razorpay keys are unconfigured.",
      checkoutMustBlockOnFailure: true,
      inventedFallbackPricesAllowed: false,
    },
    {
      moduleId: "production_video_render",
      label: "Vercel Production Video Render Worker",
      healthy: missingRender.length === 0,
      isolatedFromUnrelatedKeys: true,
      missingRequiredKeys: missingRender,
      missingOptionalKeys: [],
      degradedBehavior: "Flag FlowRender as Awaiting External Render Worker outside localhost FFmpeg.",
      checkoutMustBlockOnFailure: false,
      inventedFallbackPricesAllowed: false,
    },
  ];
}
