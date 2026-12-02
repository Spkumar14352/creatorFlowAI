/**
 * Phase 06 — FlowTranslate Server Executor (Ollama Native LLM + Safe Glossary Preservation).
 */
import {
  type GlossaryEntry,
  type LocalizedTranslationVersion,
  type SupportedTranslationLang,
  type TranslationArtifactKind,
  type TranslationSegmentInput,
  type TranslationSegmentOutput,
  applyGlossaryTerms,
  createDeterministicMockTranslation,
  extractPreservedTokens,
} from "./flow-translate";
import { runFlowWriterOllama } from "./flow-writer-ollama.server";

const LANG_LABEL: Record<SupportedTranslationLang, string> = {
  en: "English",
  te: "natural conversational Telugu (తెలుగు)",
  hi: "natural conversational Hindi (हिन्दी)",
};

export async function runFlowTranslateNative(input: {
  sourceLanguage: SupportedTranslationLang;
  targetLanguage: SupportedTranslationLang;
  artifactKind: TranslationArtifactKind;
  segments: TranslationSegmentInput[];
  glossary?: GlossaryEntry[];
  modelTag?: string;
  commercialSaasMode?: boolean;
  allowNonCommercialDevEval?: boolean;
  fallbackToMockOnOffline?: boolean;
}): Promise<LocalizedTranslationVersion> {
  const glossary = input.glossary ?? [];
  const glossaryLines = glossary
    .map((g) => `- "${g.sourceTerm}" => "${g.targetTerm}"${g.pronunciationNote ? ` (${g.pronunciationNote})` : ""}`)
    .join("\n");

  const sys =
    `You are FlowTranslate for CreatorFlowAI. Translate accurately from ${LANG_LABEL[input.sourceLanguage]} to ${LANG_LABEL[input.targetLanguage]}. ` +
    `Preserve ALL numbers, percentages, URLs, citations like [1], and exact brand names. ` +
    `Return ONLY valid JSON matching {"translations":[{"segmentId":"...","text":"..."}]}.`;

  const user =
    `Artifact Kind: ${input.artifactKind}\n` +
    (glossaryLines ? `Glossary terms to preserve verbatim:\n${glossaryLines}\n` : "") +
    `Segments JSON:\n${JSON.stringify(input.segments.map((s) => ({ segmentId: s.segmentId, text: s.text })))}`;

  try {
    const res = await runFlowWriterOllama({
      modelTag: input.modelTag ?? "qwen2.5:3b",
      language: input.targetLanguage,
      systemPrompt: sys,
      userPrompt: user,
      temperature: 0.25,
      maxOutputTokens: 1200,
      expectJson: true,
      commercialSaasMode: input.commercialSaasMode ?? true,
      allowNonCommercialDevEval: input.allowNonCommercialDevEval ?? false,
    });

    const parsed = res.parsedJson as { translations?: Array<{ segmentId?: string; text?: string }> };
    const map = new Map<string, string>();
    for (const item of parsed?.translations ?? []) {
      if (item.segmentId && item.text) map.set(item.segmentId, item.text);
    }

    const segments: TranslationSegmentOutput[] = input.segments.map((seg) => {
      const tokens = extractPreservedTokens(seg.text);
      const gl = applyGlossaryTerms(map.get(seg.segmentId) || seg.text, glossary);
      return {
        segmentId: seg.segmentId,
        sceneId: seg.sceneId,
        startMs: seg.startMs,
        endMs: seg.endMs,
        sourceText: seg.text,
        translatedText: gl.text,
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
      engineUsed: "flow-translate-ollama",
      modelId: res.modelTag,
      isMock: false,
      requiresUserReview: true,
      reviewApprovedByUserId: null,
      reviewApprovedAt: null,
      segments,
      createdAt: new Date().toISOString(),
      notes: [
        `Executed via local Ollama (${res.modelTag}, ${res.metrics.tokensPerSec} tok/s). License: ${res.license}. User review required before publishing.`,
      ],
    };
  } catch (err) {
    if (!input.fallbackToMockOnOffline) throw err;
    return createDeterministicMockTranslation(input);
  }
}
