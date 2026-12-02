/**
 * Phase 07 — Screen 16 Research & SEO Workspace Engine (§14).
 *
 * Honesty & Provenance Rules:
 *  - Reuses `FlowResearch` (`synthesizeLocalResearchBrief`) for offline note/source synthesis.
 *  - NEVER invents live search volumes, CPC, or SEO difficulty figures. When an external
 *    keyword data provider is not connected, keywords explicitly carry `metricStatus: "unavailable"`
 *    with `aiSuggestion: true` and `seoScoreStatus: "heuristic_structure_check"`.
 *  - Connects directly to Virtual Vault + Series/Project prefills without duplicating `publish-kit` or `seo-package`.
 */

import { synthesizeLocalResearchBrief, type ResearchInputSource, type DocumentaryResearchBrief } from "./flow-research";

export type SeoMetricAvailability = "unavailable" | "verified_api";

export type ResearchKeywordItem = {
  keyword: string;
  intent: "informational" | "tutorial" | "comparison" | "transactional";
  aiSuggestion: true;
  metricStatus: SeoMetricAvailability;
  monthlyVolume: number | null;
  competitionLevel: "unknown" | "low" | "medium" | "high";
  rationale: string;
};

export type SeoChecklistItem = {
  label: string;
  passed: boolean;
  detail: string;
};

export type ResearchSeoWorkspaceResult = {
  brief: DocumentaryResearchBrief;
  topic: string;
  language: "en" | "te" | "hi";
  platform: string;
  region: string;
  keywords: ResearchKeywordItem[];
  titleIdeas: string[];
  descriptionDraft: string;
  hashtags: string[];
  structuralSeoScore: {
    score: number;
    maxScore: number;
    status: "heuristic_structure_check";
    disclaimer: string;
    checklist: SeoChecklistItem[];
  };
};

export function evaluateStructuralSeo(input: {
  title: string;
  description: string;
  primaryKeyword: string;
  tags: string[];
}): ResearchSeoWorkspaceResult["structuralSeoScore"] {
  const t = input.title.trim();
  const d = input.description.trim();
  const kw = input.primaryKeyword.trim().toLowerCase();
  const checklist: SeoChecklistItem[] = [
    {
      label: "Primary keyword in title",
      passed: Boolean(kw) && t.toLowerCase().includes(kw),
      detail: kw ? `Checked presence of "${input.primaryKeyword}"` : "No primary keyword supplied",
    },
    {
      label: "Title length between 25 and 70 chars",
      passed: t.length >= 25 && t.length <= 70,
      detail: `Current length: ${t.length} chars`,
    },
    {
      label: "Primary keyword in description",
      passed: Boolean(kw) && d.toLowerCase().includes(kw),
      detail: d.length > 0 ? `Description length: ${d.length} chars` : "Description is empty",
    },
    {
      label: "Description depth (>= 120 chars)",
      passed: d.length >= 120,
      detail: `${d.length}/120 characters`,
    },
    {
      label: "At least 5 topic tags prepared",
      passed: input.tags.filter(Boolean).length >= 5,
      detail: `${input.tags.filter(Boolean).length}/5 tags`,
    },
  ];
  const passedCount = checklist.filter((c) => c.passed).length;
  return {
    score: passedCount * 20,
    maxScore: 100,
    status: "heuristic_structure_check",
    disclaimer:
      "Structural checklist only (not a live ranking guarantee or verified search-volume forecast).",
    checklist,
  };
}

export function buildResearchSeoWorkspace(input: {
  topic: string;
  language: "en" | "te" | "hi";
  platform: string;
  region: string;
  sources: ResearchInputSource[];
}): ResearchSeoWorkspaceResult {
  const topic = input.topic.trim();
  if (!topic) throw new Error("Research topic is required.");

  const brief = synthesizeLocalResearchBrief({
    topic,
    sources: input.sources,
  });

  const baseTerms =
    input.language === "te"
      ? [
          { kw: `${topic} తెలుగులో`, intent: "tutorial" as const, reason: "Telugu regional creator tutorial query pattern" },
          { kw: `${topic} step by step`, intent: "tutorial" as const, reason: "Practical walkthrough phrasing" },
          { kw: `best ${topic} free tools`, intent: "comparison" as const, reason: "Cost-conscious tool discovery phrasing" },
          { kw: `${topic} beginners guide`, intent: "informational" as const, reason: "Introductory search phrasing" },
          { kw: `${topic} workflow`, intent: "tutorial" as const, reason: "End-to-end production phrasing" },
        ]
      : input.language === "hi"
        ? [
            { kw: `${topic} हिंदी में`, intent: "tutorial" as const, reason: "Hindi regional creator tutorial query pattern" },
            { kw: `${topic} step by step guide`, intent: "tutorial" as const, reason: "Structured walkthrough phrasing" },
            { kw: `best free ${topic}`, intent: "comparison" as const, reason: "Zero-budget creator comparison phrasing" },
            { kw: `${topic} kaise use kare`, intent: "tutorial" as const, reason: "Hinglish conversational how-to phrasing" },
            { kw: `${topic} workflow`, intent: "informational" as const, reason: "Creator workflow search phrasing" },
          ]
        : [
            { kw: `${topic}`, intent: "informational" as const, reason: "Core seed topic" },
            { kw: `${topic} tutorial`, intent: "tutorial" as const, reason: "Step-by-step instructional phrasing" },
            { kw: `best ${topic} tools`, intent: "comparison" as const, reason: "Tool evaluation intent" },
            { kw: `${topic} for creators`, intent: "tutorial" as const, reason: "Audience-qualified long-tail phrase" },
            { kw: `free ${topic} workflow`, intent: "comparison" as const, reason: "Local/open-source cost-saving angle" },
          ];

  const keywords: ResearchKeywordItem[] = baseTerms.map((item) => ({
    keyword: item.kw,
    intent: item.intent,
    aiSuggestion: true,
    metricStatus: "unavailable",
    monthlyVolume: null,
    competitionLevel: "unknown",
    rationale: `${item.reason}. Live volume/CPC unavailable without external keyword API connection.`,
  }));

  const titleIdeas =
    input.language === "te"
      ? [
          `${topic} తెలుగులో — పూర్తి ప్రాక్టికల్ గైడ్`,
          `క్రియేటర్ల కోసం ${topic}: స్టెప్ బై స్టెప్ వర్క్‌ఫ్లో`,
          `ఉచితంగా ${topic} ఎలా ఉపయోగించాలి? (పూర్తి వివరాలు)`,
        ]
      : input.language === "hi"
        ? [
            `${topic} हिंदी में — क्रिएटर्स के लिए पूरा गाइड`,
            `${topic} से कंटेंट कैसे बनाएं? (Step by Step)`,
            `फ्री और ओपन-सोर्स ${topic} वर्कफ़्लो`,
          ]
        : [
            `${topic}: Complete Creator Workflow & Practical Breakdown`,
            `How to Use ${topic} Step by Step (Zero-Hype Guide)`,
            `${topic} Compared: What Actually Works for Real Production`,
          ];

  const hashtags = [
    "#CreatorFlowAI",
    `#${topic.replace(/[^\p{L}\p{N}]+/gu, "").slice(0, 24) || "ContentCreation"}`,
    input.language === "te" ? "#TeluguCreators" : input.language === "hi" ? "#HindiCreators" : "#CreatorWorkflow",
    "#ContentProduction",
    "#ProdXStore",
  ];

  const descriptionDraft = `${titleIdeas[0]}\n\nIn this breakdown, we organize verified notes and practical steps on ${topic} (${input.region}).\n\nSources organized inside CreatorFlowAI Research Studio.`;
  const structuralSeoScore = evaluateStructuralSeo({
    title: titleIdeas[0],
    description: descriptionDraft,
    primaryKeyword: keywords[0].keyword,
    tags: keywords.map((k) => k.keyword),
  });

  return {
    brief,
    topic,
    language: input.language,
    platform: input.platform,
    region: input.region,
    keywords,
    titleIdeas,
    descriptionDraft,
    hashtags,
    structuralSeoScore,
  };
}
