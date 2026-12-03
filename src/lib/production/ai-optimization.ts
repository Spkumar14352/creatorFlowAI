/**
 * Phase 13 — Customer Journey Optimization, AI Quality Evaluation, Localization,
 * Selective Script Versioning, Media Strategy Guard & Scoped Cost Cache (§§10–14, §17).
 *
 * Strictly INR 0 local pure TypeScript layer reusing UNIFIED_MODEL_CATALOG,
 * ScriptDocument, and GlossaryEntry contracts cleanly.
 */
import type { EngineCategory, ProductionMode, QualityStrategy } from "./contracts";
import { findCatalogModel } from "./model-catalog";
import type { ScriptDocument } from "./studio-models";
import { applyGlossaryTerms, extractPreservedTokens, type GlossaryEntry } from "./flow-translate";

// ---------------------------------------------------------------------------
// §10 Customer Journey Carryover Defaults (Zero Auto-Paid Triggers)
// ---------------------------------------------------------------------------

export type JourneyStageId =
  | "idea"
  | "project"
  | "script"
  | "storyboard"
  | "media"
  | "narration"
  | "timeline"
  | "render"
  | "export";

export type ProjectCarryoverProfile = {
  projectId: string;
  language: "en" | "te" | "hi";
  aspectRatio: "16:9" | "9:16" | "1:1" | "4:5";
  productionMode: ProductionMode;
  qualityStrategy: QualityStrategy;
  brandName: string;
  rawVisualMasterId: string | null;
  autoTriggerPaidAi: false; // Never auto-charge credits when opening next studio
};

export function buildStudioCarryoverDefaults(input: {
  projectId: string;
  language?: "en" | "te" | "hi";
  aspectRatio?: "16:9" | "9:16" | "1:1" | "4:5";
  productionMode?: ProductionMode;
  qualityStrategy?: QualityStrategy;
  brandName?: string;
  rawVisualMasterId?: string | null;
}): ProjectCarryoverProfile {
  return {
    projectId: input.projectId,
    language: input.language ?? "en",
    aspectRatio: input.aspectRatio ?? "16:9",
    productionMode: input.productionMode ?? "smart_hybrid",
    qualityStrategy: input.qualityStrategy ?? "economy",
    brandName: (input.brandName ?? "ProdXStore").trim() || "ProdXStore",
    rawVisualMasterId: input.rawVisualMasterId ?? null,
    autoTriggerPaidAi: false,
  };
}

// ---------------------------------------------------------------------------
// §11 Centralized AI Output Quality Evaluation Framework
// ---------------------------------------------------------------------------

export type AiQualityEvaluationRecord = {
  evalId: string;
  engineId: EngineCategory;
  provider: string;
  modelId: string;
  modelVersion: string;
  promptTemplateVersion: string;
  language: "en" | "te" | "hi";
  outputFormat: string;
  technicalValidationPassed: boolean;
  technicalIssues: string[];
  userRating: number | null; // 1..5 ONLY when voluntarily supplied
  humanReviewed: boolean;
  regenerationCount: number;
  processingMs: number;
  estimatedMicroUsd: number | null;
  actualMicroUsd: number | null;
  createdAtIso: string;
};

export function createAiQualityLedger() {
  const records: AiQualityEvaluationRecord[] = [];

  function recordEvaluation(
    input: Omit<AiQualityEvaluationRecord, "evalId" | "createdAtIso">,
  ): AiQualityEvaluationRecord {
    const rating =
      typeof input.userRating === "number" && input.userRating >= 1 && input.userRating <= 5
        ? Math.round(input.userRating)
        : null;
    const entry: AiQualityEvaluationRecord = {
      ...input,
      userRating: rating,
      evalId: `eval_${(records.length + 1).toString().padStart(4, "0")}`,
      createdAtIso: new Date().toISOString(),
    };
    records.push(entry);
    return { ...entry };
  }

  function summarizeEngine(engineId?: EngineCategory) {
    const subset = engineId ? records.filter((r) => r.engineId === engineId) : records;
    const rated = subset.filter((r) => r.userRating !== null);
    const totalRegens = subset.reduce((s, r) => s + r.regenerationCount, 0);
    return {
      sampleCount: subset.length,
      technicalPassRatePct:
        subset.length === 0
          ? null
          : Math.round((subset.filter((r) => r.technicalValidationPassed).length / subset.length) * 100),
      humanReviewedCount: subset.filter((r) => r.humanReviewed).length,
      avgVoluntaryRating:
        rated.length === 0 ? null : Number((rated.reduce((s, r) => s + (r.userRating ?? 0), 0) / rated.length).toFixed(2)),
      totalRegenerations: totalRegens,
      subjectiveScoreFabricated: false as const,
    };
  }

  return { recordEvaluation, summarizeEngine, listAll: () => records.map((r) => ({ ...r })) };
}

// ---------------------------------------------------------------------------
// §12 Script & Story Prompt Versioning + Selective Section Regeneration
// ---------------------------------------------------------------------------

export type ScriptSectionKind =
  | "hook"
  | "introduction"
  | "paragraph"
  | "scene"
  | "chapter"
  | "conclusion"
  | "title"
  | "description";

export const SCRIPT_PROMPT_TEMPLATES: Record<
  ScriptSectionKind,
  { version: string; instructionSummary: string }
> = {
  hook: { version: "hook-v2.1", instructionSummary: "Concrete stakes in <=18 words avoiding generic filler intros." },
  introduction: { version: "intro-v2.0", instructionSummary: "Set promise, audience relevance & payoff cleanly." },
  paragraph: { version: "para-v2.0", instructionSummary: "Short spoken clauses paired with visual cues." },
  scene: { version: "scene-v2.2", instructionSummary: "Preserve visual directions, timing budget & citations." },
  chapter: { version: "chap-v2.1", instructionSummary: "Documentary progression with grounded factual anchors." },
  conclusion: { version: "outro-v2.0", instructionSummary: "Crisp takeaway & natural Creator CTA." },
  title: { version: "title-v2.0", instructionSummary: "Clear value hook <=68 chars; Telugu/Hindi/English safe." },
  description: { version: "desc-v2.0", instructionSummary: "Structured timestamps, sources & topic keywords." },
};

export function detectUnsupportedFactualClaims(narration: string): {
  hasUnsupportedNumericClaims: boolean;
  flaggedClaims: string[];
} {
  const { numbers, citations } = extractPreservedTokens(narration);
  if (numbers.length === 0 || citations.length > 0) {
    return { hasUnsupportedNumericClaims: false, flaggedClaims: [] };
  }
  return {
    hasUnsupportedNumericClaims: true,
    flaggedClaims: numbers.slice(0, 8),
  };
}

export function regenerateScriptSceneSelectively(
  doc: ScriptDocument,
  input: {
    targetSceneId: string;
    newNarration: string;
    newVisualDescription?: string;
    promptTemplateVersion?: string;
  },
): { updated: boolean; doc: ScriptDocument; blockedApproved: boolean; claimWarnings: string[] } {
  const latestVersion = doc.versions[doc.versions.length - 1];
  if (doc.approvedVersionId && latestVersion && doc.approvedVersionId === latestVersion.versionId) {
    // Never silently overwrite an approved script version
    const clonedScenes = doc.scenes.map((sc) =>
      sc.id !== input.targetSceneId
        ? sc
        : {
            ...sc,
            narration: input.newNarration,
            visualDescription: input.newVisualDescription ?? sc.visualDescription,
          },
    );
    const claims = detectUnsupportedFactualClaims(input.newNarration);
    return {
      updated: false,
      blockedApproved: true,
      claimWarnings: claims.flaggedClaims,
      doc: {
        ...doc,
        scenes: doc.scenes, // Preserve approved document untouched
        versions: [
          ...doc.versions,
          {
            ...latestVersion,
            versionId: `v${doc.versions.length + 1}_draft`,
            versionNumber: doc.versions.length + 1,
            label: `Selective Draft (${input.promptTemplateVersion ?? SCRIPT_PROMPT_TEMPLATES.scene.version})`,
            createdAt: new Date().toISOString(),
            status: "draft",
            scenes: clonedScenes,
          },
        ],
      },
    };
  }

  let updated = false;
  const nextScenes = doc.scenes.map((sc) => {
    if (sc.id !== input.targetSceneId) return sc;
    updated = true;
    return {
      ...sc,
      narration: input.newNarration,
      visualDescription: input.newVisualDescription ?? sc.visualDescription,
    };
  });
  const claims = detectUnsupportedFactualClaims(input.newNarration);

  return {
    updated,
    blockedApproved: false,
    claimWarnings: claims.flaggedClaims,
    doc: {
      ...doc,
      scenes: nextScenes,
      lastSavedAt: new Date().toISOString(),
    },
  };
}

// ---------------------------------------------------------------------------
// §13 EN / TE / HI Localization Quality & Pronunciation Dictionary
// ---------------------------------------------------------------------------

export const DEFAULT_BRAND_PRONUNCIATION_GLOSSARY: GlossaryEntry[] = [
  { sourceTerm: "CreatorFlowAI", targetTerm: "CreatorFlowAI", pronunciationNote: "kree-ay-tor floh A-I" },
  { sourceTerm: "ProdXStore", targetTerm: "ProdXStore", pronunciationNote: "prod-eks store" },
];

export function validateRegionalLocalizationQuality(input: {
  sourceText: string;
  localizedText: string;
  targetLanguage: "en" | "te" | "hi";
  glossary?: GlossaryEntry[];
  subtitleDurationSec?: number;
  humanReviewed: boolean;
}): {
  productionReady: boolean;
  technicalChecksPassed: boolean;
  warnings: string[];
  glossaryNormalizedText: string;
  appliedGlossaryTerms: string[];
  cps: number | null;
} {
  const warnings: string[] = [];
  const mergedGlossary = [...DEFAULT_BRAND_PRONUNCIATION_GLOSSARY, ...(input.glossary ?? [])];
  const applied = applyGlossaryTerms(input.localizedText, mergedGlossary);

  if (input.targetLanguage === "te" && !/[\u0C00-\u0C7F]/.test(applied.text)) {
    warnings.push("Telugu output contains zero Telugu Unicode characters (U+0C00..0C7F).");
  }
  if (input.targetLanguage === "hi" && !/[\u0900-\u097F]/.test(applied.text)) {
    warnings.push("Hindi output contains zero Devanagari Unicode characters (U+0900..097F).");
  }

  const srcTokens = extractPreservedTokens(input.sourceText);
  for (const cite of srcTokens.citations) {
    if (!applied.text.includes(cite)) warnings.push(`Missing source citation "${cite}" in localized text.`);
  }

  const cps =
    typeof input.subtitleDurationSec === "number" && input.subtitleDurationSec > 0
      ? Number((applied.text.length / input.subtitleDurationSec).toFixed(1))
      : null;
  if (cps !== null && cps > 22) {
    warnings.push(`Subtitle reading pace ${cps} chars/sec exceeds 22 cps sync ceiling.`);
  }

  if (!input.humanReviewed) {
    warnings.push("Human native-language & pronunciation review required before production voiceover/export.");
  }

  const technicalChecksPassed = warnings.filter((w) => !w.startsWith("Human native-language")).length === 0;
  return {
    productionReady: technicalChecksPassed && input.humanReviewed,
    technicalChecksPassed,
    warnings,
    glossaryNormalizedText: applied.text,
    appliedGlossaryTerms: applied.applied,
    cps,
  };
}

// ---------------------------------------------------------------------------
// §14 Capability-Aware Media Settings & Economy/Hybrid/Cinematic Guard
// ---------------------------------------------------------------------------

export function validateCapabilityAwareMediaSettings(input: {
  modelId: string;
  aspectRatio: "16:9" | "9:16" | "1:1" | "4:5";
  requestedDurationSec?: number;
  requestedStrategy: QualityStrategy;
  approvedMaxStrategy: QualityStrategy;
}): { valid: boolean; errors: string[]; silentStrategyUpgradePrevented: true } {
  const STRATEGY_ORDER: Record<QualityStrategy, number> = { economy: 0, hybrid_pro: 1, full_cinematic: 2 };
  const errors: string[] = [];

  if (STRATEGY_ORDER[input.requestedStrategy] > STRATEGY_ORDER[input.approvedMaxStrategy]) {
    errors.push(
      `Requested strategy "${input.requestedStrategy}" exceeds user-approved ceiling "${input.approvedMaxStrategy}". Silent cost upgrades are blocked.`,
    );
  }

  const catalog = findCatalogModel(input.modelId);
  if (!catalog) {
    errors.push(`Model "${input.modelId}" is unknown or unregistered.`);
  } else if (
    typeof input.requestedDurationSec === "number" &&
    catalog.category === "video_generation" &&
    input.requestedDurationSec > (catalog.maxDurationSec ?? 10)
  ) {
    errors.push("AI video clip generation is capped at <= 10s per clip.");
  }

  if (input.aspectRatio !== "16:9" && input.aspectRatio !== "9:16" && input.aspectRatio !== "1:1" && input.aspectRatio !== "4:5") {
    errors.push("Unsupported aspect ratio.");
  }

  return {
    valid: errors.length === 0,
    errors,
    silentStrategyUpgradePrevented: true,
  };
}

// ---------------------------------------------------------------------------
// §17 Strict User-Scoped AI Result Cache & Expenditure Waste Audit
// ---------------------------------------------------------------------------

export type CachedGenerationEntry<T = unknown> = {
  cacheKey: string;
  ownerUserId: string;
  estimatedAvoidedMicroUsd: number;
  value: T;
  cachedAtIso: string;
};

export function createScopedGenerationCache() {
  const store = new Map<string, CachedGenerationEntry>();
  let avoidedSpendMicroUsd = 0;

  function buildKey(input: {
    userId: string;
    engineId: string;
    modelId: string;
    language: string;
    promptSignature: string;
  }): string {
    return `${input.userId}::${input.engineId}::${input.modelId}::${input.language}::${input.promptSignature.trim().toLowerCase()}`;
  }

  function set<T>(input: {
    userId: string;
    engineId: string;
    modelId: string;
    language: string;
    promptSignature: string;
    estimatedCostMicroUsd: number;
    value: T;
  }) {
    if (!input.userId) throw new Error("User scope required for generation cache.");
    const key = buildKey(input);
    store.set(key, {
      cacheKey: key,
      ownerUserId: input.userId,
      estimatedAvoidedMicroUsd: Math.max(0, Math.round(input.estimatedCostMicroUsd)),
      value: input.value,
      cachedAtIso: new Date().toISOString(),
    });
  }

  function get<T>(input: {
    requestingUserId: string;
    engineId: string;
    modelId: string;
    language: string;
    promptSignature: string;
  }): { hit: true; entry: CachedGenerationEntry<T> } | { hit: false } {
    if (!input.requestingUserId) return { hit: false };
    const key = buildKey({ ...input, userId: input.requestingUserId });
    const found = store.get(key) as CachedGenerationEntry<T> | undefined;
    if (!found || found.ownerUserId !== input.requestingUserId) return { hit: false };
    avoidedSpendMicroUsd += found.estimatedAvoidedMicroUsd;
    return { hit: true, entry: found };
  }

  return {
    set,
    get,
    getAvoidedSpendMicroUsd: () => avoidedSpendMicroUsd,
  };
}
