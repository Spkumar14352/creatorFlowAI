/**
 * Phase 06 — FlowResearch Native Research & Provenance Processor (§12).
 *
 * Truthfulness rules:
 *  - Organizes user notes, uploaded docs, and authorized public URLs.
 *  - Separates `source_supported`, `user_provided`, `ai_interpretation`, and `unverified`.
 *  - Never fabricates citations or presents offline LLM training knowledge as live web search.
 */

export type ProvenanceLabel =
  | "source_supported"
  | "user_provided"
  | "ai_interpretation"
  | "unverified";

export type ResearchInputSource = {
  id: string;
  title: string;
  kind: "user_note" | "uploaded_document" | "authorized_public_url" | "project_research";
  url?: string;
  retrievedAt: string;
  content: string;
};

export type OrganizedFinding = {
  findingId: string;
  statement: string;
  provenance: ProvenanceLabel;
  sourceId: string | null;
  sourceTitle: string | null;
  sourceUrl: string | null;
};

export type DocumentaryResearchBrief = {
  briefId: string;
  topic: string;
  generatedAt: string;
  isLiveWebSearch: false;
  limitationsNotice: string;
  sources: Array<{ id: string; title: string; url: string | null; retrievedAt: string; kind: ResearchInputSource["kind"] }>;
  findings: OrganizedFinding[];
  researchQuestions: string[];
  recommendedScriptAngles: string[];
};

export function synthesizeLocalResearchBrief(input: {
  topic: string;
  sources: ResearchInputSource[];
}): DocumentaryResearchBrief {
  const findings: OrganizedFinding[] = [];
  for (const src of input.sources) {
    const sentences = src.content
      .split(/(?<=[.!?।])\s+/u)
      .map((s) => s.trim())
      .filter((s) => s.length > 12)
      .slice(0, 4);

    for (const s of sentences) {
      findings.push({
        findingId: `f_${Math.random().toString(36).slice(2, 7)}`,
        statement: s,
        provenance: src.kind === "user_note" ? "user_provided" : "source_supported",
        sourceId: src.id,
        sourceTitle: src.title,
        sourceUrl: src.url ?? null,
      });
    }
  }

  return {
    briefId: `res_${Math.random().toString(36).slice(2, 9)}`,
    topic: input.topic,
    generatedAt: new Date().toISOString(),
    isLiveWebSearch: false,
    limitationsNotice:
      "Organized strictly from supplied project notes/sources. Offline models are not represented as current live web search.",
    sources: input.sources.map((s) => ({
      id: s.id,
      title: s.title,
      url: s.url ?? null,
      retrievedAt: s.retrievedAt,
      kind: s.kind,
    })),
    findings,
    researchQuestions: [
      `What primary evidence backs the opening claim about "${input.topic}"?`,
      "Which regional examples or statistics require source verification before voice recording?",
    ],
    recommendedScriptAngles: [
      `Evidence-backed timeline exploring key turning points of ${input.topic} (ai_interpretation — review against primary sources).`,
    ],
  };
}
