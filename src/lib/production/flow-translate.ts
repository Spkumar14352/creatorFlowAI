/**
 * Phase 06 — FlowTranslate Multilingual Localization Models & Deterministic Helpers (§11).
 *
 * Supports all 6 EN / TE / HI directions without overwriting source content.
 * Preserves brand glossary terms, numeric figures, citations, scene IDs, and
 * subtitle timestamps; requires explicit user review before production export.
 */

export type SupportedTranslationLang = "en" | "te" | "hi";
export type TranslationDirection = `${SupportedTranslationLang}->${SupportedTranslationLang}`;
export type TranslationArtifactKind =
  | "script"
  | "documentary_narration"
  | "subtitle"
  | "social_caption"
  | "thumbnail_text"
  | "voiceover_script";

export type GlossaryEntry = {
  sourceTerm: string;
  targetTerm: string;
  pronunciationNote?: string;
};

export type TranslationSegmentInput = {
  segmentId: string;
  sceneId?: string;
  startMs?: number;
  endMs?: number;
  text: string;
};

export type TranslationSegmentOutput = {
  segmentId: string;
  sceneId?: string;
  startMs?: number;
  endMs?: number;
  sourceText: string;
  translatedText: string;
  preservedNumbers: string[];
  preservedCitations: string[];
  glossaryApplied: string[];
};

export type LocalizedTranslationVersion = {
  versionId: string;
  sourceLanguage: SupportedTranslationLang;
  targetLanguage: SupportedTranslationLang;
  artifactKind: TranslationArtifactKind;
  engineUsed: "flow-translate-ollama" | "flow-translate-deterministic-mock";
  modelId: string;
  isMock: boolean;
  requiresUserReview: true;
  reviewApprovedByUserId: string | null;
  reviewApprovedAt: string | null;
  segments: TranslationSegmentOutput[];
  createdAt: string;
  notes: string[];
};

export const SUPPORTED_TRANSLATION_PAIRS: readonly TranslationDirection[] = [
  "en->te",
  "en->hi",
  "te->en",
  "hi->en",
  "te->hi",
  "hi->te",
];

export function extractPreservedTokens(text: string): {
  numbers: string[];
  citations: string[];
} {
  const citations = text.match(/\[\d+\]|https?:\/\/[^\s)]+/g) ?? [];
  const withoutCitations = text.replace(/\[\d+\]|https?:\/\/[^\s)]+/g, " ");
  const numbers = withoutCitations.match(/\d+(?:[.,]\d+)?%?/g) ?? [];
  return { numbers: [...new Set(numbers)], citations: [...new Set(citations)] };
}

export function applyGlossaryTerms(text: string, glossary: GlossaryEntry[]): {
  text: string;
  applied: string[];
} {
  let out = text;
  const applied: string[] = [];
  for (const g of glossary) {
    if (!g.sourceTerm.trim()) continue;
    const escaped = g.sourceTerm.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const re = new RegExp(escaped, "gi");
    if (re.test(out)) {
      out = out.replace(re, g.targetTerm);
      applied.push(`${g.sourceTerm} -> ${g.targetTerm}`);
    }
  }
  return { text: out, applied };
}

export function createDeterministicMockTranslation(input: {
  sourceLanguage: SupportedTranslationLang;
  targetLanguage: SupportedTranslationLang;
  artifactKind: TranslationArtifactKind;
  segments: TranslationSegmentInput[];
  glossary?: GlossaryEntry[];
}): LocalizedTranslationVersion {
  if (input.sourceLanguage === input.targetLanguage) {
    throw new Error("Source and target translation languages must differ.");
  }

  const glossary = input.glossary ?? [];
  const labelPrefix =
    input.targetLanguage === "te"
      ? "[తెలుగు అనువాదం · సమీక్ష అవసరం]"
      : input.targetLanguage === "hi"
        ? "[हिन्दी अनुवाद · समीक्षा आवश्यक]"
        : "[English Translation · Review Required]";

  const segments: TranslationSegmentOutput[] = input.segments.map((seg) => {
    const tokens = extractPreservedTokens(seg.text);
    const gl = applyGlossaryTerms(seg.text, glossary);
    return {
      segmentId: seg.segmentId,
      sceneId: seg.sceneId,
      startMs: seg.startMs,
      endMs: seg.endMs,
      sourceText: seg.text,
      translatedText: `${labelPrefix} ${gl.text}`,
      preservedNumbers: tokens.numbers,
      preservedCitations: tokens.citations,
      glossaryApplied: gl.applied,
    };
  });

  return {
    versionId: `tr_${Math.random().toString(36).slice(2, 10)}`,
    sourceLanguage: input.sourceLanguage,
    targetLanguage: input.targetLanguage,
    artifactKind: input.artifactKind,
    engineUsed: "flow-translate-deterministic-mock",
    modelId: "flowtranslate-mock-v1",
    isMock: true,
    requiresUserReview: true,
    reviewApprovedByUserId: null,
    reviewApprovedAt: null,
    segments,
    createdAt: new Date().toISOString(),
    notes: [
      "Original source text preserved untouched. User review required before voice synthesis or subtitle burn-in.",
    ],
  };
}

export function approveTranslationVersion(
  version: LocalizedTranslationVersion,
  userId: string,
): LocalizedTranslationVersion {
  if (!userId.trim()) throw new Error("User ID required to approve translation version.");
  return {
    ...version,
    reviewApprovedByUserId: userId,
    reviewApprovedAt: new Date().toISOString(),
  };
}
