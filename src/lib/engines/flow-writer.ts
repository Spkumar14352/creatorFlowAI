/**
 * FlowWriter Engine Contract & Development Mock Adapter.
 *
 * Prepares the architecture for CreatorFlowAI's native FlowWriter engine
 * (multilingual script, outline, storyboard plan, recommendations, and SEO).
 * During Phase 02 local development, only the deterministic MockFlowWriter
 * runs (INR 0 spend, no paid network calls).
 */
import { estimateProjectCredits } from "@/lib/credit-costs";
import { UNIFIED_MODEL_CATALOG } from "@/lib/production/model-catalog";

export type FlowWriterProviderId = "flowwriter-mock" | "flowwriter-native-local" | "openrouter-live";

export type FlowWriterModelOption = {
  id: FlowWriterProviderId;
  catalogModelId: string;
  label: string;
  badge: string;
  available: boolean;
  isMock: boolean;
  notes: string;
};

function catalogMeta(catalogId: string) {
  return UNIFIED_MODEL_CATALOG.find((m) => m.id === catalogId);
}

export const FLOW_WRITER_MODELS: FlowWriterModelOption[] = [
  {
    id: "flowwriter-mock",
    catalogModelId: "flowwriter-mock",
    label: catalogMeta("flowwriter-mock")?.displayName ?? "FlowWriter (Mock Offline)",
    badge: catalogMeta("flowwriter-mock")?.badge ?? "Mock · ₹0",
    available: true,
    isMock: true,
    notes: catalogMeta("flowwriter-mock")?.notes ?? "Offline deterministic planner for EN/TE/HI.",
  },
  {
    id: "flowwriter-native-local",
    catalogModelId: "flowwriter-qwen-native",
    label: catalogMeta("flowwriter-qwen-native")?.displayName ?? "FlowWriter Qwen 2.5 (Planned Native)",
    badge: catalogMeta("flowwriter-qwen-native")?.badge ?? "Requires GPU",
    available: false,
    isMock: true,
    notes: catalogMeta("flowwriter-qwen-native")?.hardwareRequirements.notes ?? "Requires CUDA GPU worker.",
  },
  {
    id: "openrouter-live",
    catalogModelId: "google/gemini-2.5-flash",
    label: catalogMeta("google/gemini-2.5-flash")?.displayName ?? "Gemini 2.5 Flash (OpenRouter)",
    badge: "Approval Required",
    available: false,
    isMock: false,
    notes: "Live external API disabled during zero-spend dev testing unless explicitly enabled.",
  },
];

export type ProductionPlanInput = {
  prompt: string;
  language?: string;
  contentType?: string;
  platform?: string;
  durationSec?: number;
  audience?: string;
  style?: string;
  projectTitle?: string;
};

export type ProductionPlanStep = {
  id: string;
  label: string;
  status: "ready" | "pending";
  detail: string;
};

export type ProductionPlan = {
  id: string;
  title: string;
  topic: string;
  contentType: string;
  platform: string;
  language: string;
  durationLabel: string;
  durationSec: number;
  aspectRatio: "16:9" | "9:16" | "1:1" | "4:5";
  style: string;
  audience: string;
  summary: string;
  hook: string;
  scriptPreview: string;
  sceneCount: number;
  recommendations: string[];
  estimatedOutputs: string[];
  steps: ProductionPlanStep[];
  creditBreakdown: {
    script: number;
    visuals: number;
    voiceover: number;
    total: number;
  };
  providerId: FlowWriterProviderId;
  isMock: true;
  generatedAt: string;
};

export function detectLanguageChoice(prompt: string, explicit?: string): string {
  if (explicit && explicit !== "auto") return explicit;
  if (/[\u0C00-\u0C7F]/.test(prompt) || /\btelugu\b/i.test(prompt)) return "Telugu";
  if (/[\u0900-\u097F]/.test(prompt) || /\bhindi\b/i.test(prompt)) return "Hindi";
  return "English";
}

function inferContentType(prompt: string, explicit?: string): string {
  if (explicit) return explicit;
  const p = prompt.toLowerCase();
  if (p.includes("documentary") || p.includes("10 min") || p.includes("15 min")) return "documentary";
  if (p.includes("short") || p.includes("reel") || p.includes("tiktok")) return "short_reel";
  if (p.includes("carousel") || p.includes("slides")) return "carousel";
  if (p.includes("thumbnail")) return "thumbnail";
  if (p.includes("image") || p.includes("poster")) return "ai_image";
  if (p.includes("linkedin")) return "linkedin_post";
  return "long_video";
}

function inferDurationSec(contentType: string, prompt: string, explicit?: number): number {
  if (explicit && explicit > 0) return explicit;
  const m = prompt.match(/(\d+)\s*(?:min|minute)/i);
  if (m) return Math.min(1800, Math.max(60, Number(m[1]) * 60));
  if (contentType === "short_reel") return 45;
  if (contentType === "documentary") return 600;
  if (contentType === "long_video") return 480;
  return 30;
}

function localizedHookAndScript(topic: string, language: string): { hook: string; script: string; recs: string[] } {
  if (language === "Telugu") {
    return {
      hook: `మీరు రోజువారీ కంటెంట్ తయారీని వేగవంతం చేయాలనుకుంటే, "${topic}" గురించి ఈ ముఖ్యమైన వివరాలు తప్పక తెలుసుకోండి!`,
      script:
        `[00:00 - Hook]\nనమస్కారం క్రియేటర్స్! ఈరోజు మనం "${topic}" గురించి సులభమైన తెలుగులో పూర్తిగా తెలుసుకుందాం.\n\n` +
        `[00:25 - Core Breakdown]\n1. అసలు సమస్య ఏమిటి మరియు దీన్ని ఎలా సులభంగా పరిష్కరించాలి.\n` +
        `2. ప్రాక్టికల్ స్టెప్స్ మరియు ఉదాహరణలు.\n\n` +
        `[01:10 - Call to Action]\nఈ వీడియో మీకు ఉపయోగపడితే లైక్ చేసి ఛానల్‌ను సబ్‌స్క్రైబ్ చేసుకోండి.`,
      recs: [
        "Use clear Telugu on-screen callouts alongside natural Telugu narration.",
        "Export a 16:9 master first, then repurpose 2 vertical Shorts highlights.",
        "Verify Telugu font shaping in Subtitle Studio before final render.",
      ],
    };
  }
  if (language === "Hindi") {
    return {
      hook: `अगर आप "${topic}" को आसान भाषा में समझना और इस्तेमाल करना चाहते हैं, तो यह वीडियो अंत तक ज़रूर देखें!`,
      script:
        `[00:00 - Hook]\nनमस्ते क्रिएटर्स! आज हम बात करेंगे "${topic}" के बारे में, वह भी बिल्कुल आसान हिंदी में।\n\n` +
        `[00:25 - Core Breakdown]\n1. मुख्य कॉन्सेप्ट और इसके रियल-वर्ल्ड उपयोग।\n` +
        `2. स्टेप-बाय-स्टेप वर्कफ़्लो और ज़रूरी टिप्स।\n\n` +
        `[01:10 - Call to Action]\nअगर यह गाइड पसंद आया हो तो वीडियो को लाइक और शेयर करना न भूलें।`,
      recs: [
        "Pair Devanagari kinetic captions with crisp B-roll scene transitions.",
        "Keep opening hook under 6 seconds for higher viewer retention.",
        "Generate a matching YouTube thumbnail with high-contrast Hindi title.",
      ],
    };
  }
  return {
    hook: `Most creators overlook this when tackling "${topic}" — here is the exact step-by-step breakdown.`,
    script:
      `[00:00 - Hook]\nStop guessing and look at how "${topic}" works in practice.\n\n` +
      `[00:20 - Core Breakdown]\n1. Set the core objective and audience outcome.\n` +
      `2. Walk through real examples with clean visual pacing.\n\n` +
      `[00:55 - Call to Action]\nSave this workflow and try the template in your next project.`,
    recs: [
      "Include concrete visual examples and clean chapter markers.",
      "Keep narration pacing matched to scene duration before voiceover generation.",
      "Derive 2–3 short vertical clips and a carousel summary from the same visual master.",
    ],
  };
}

export async function generateMockProductionPlan(input: ProductionPlanInput): Promise<ProductionPlan> {
  // Brief realistic delay so loading/retry states can be tested locally.
  await new Promise((r) => setTimeout(r, 350));

  const cleanTopic = input.prompt.trim() || "CreatorFlowAI Content Production";
  const language = detectLanguageChoice(cleanTopic, input.language);
  const contentType = inferContentType(cleanTopic, input.contentType);
  const durationSec = inferDurationSec(contentType, cleanTopic, input.durationSec);
  const platform =
    input.platform ||
    (contentType === "short_reel" ? "instagram" : contentType === "carousel" ? "instagram" : contentType === "linkedin_post" ? "linkedin" : "youtube");
  const aspectRatio: ProductionPlan["aspectRatio"] =
    contentType === "short_reel"
      ? "9:16"
      : contentType === "carousel"
        ? "4:5"
        : contentType === "ai_image"
          ? "1:1"
          : "16:9";
  const durationLabel =
    contentType === "carousel"
      ? "7 slides"
      : contentType === "ai_image" || contentType === "thumbnail"
        ? "Single asset"
        : durationSec >= 60
          ? `${Math.round(durationSec / 60)} min`
          : `${durationSec}s`;

  const est = estimateProjectCredits({
    contentType,
    lengthSec: durationSec,
    slideCount: 7,
    language,
  });

  const { hook, script, recs } = localizedHookAndScript(cleanTopic.slice(0, 90), language);
  const titleBase = input.projectTitle?.trim() || cleanTopic.replace(/\s+/g, " ").slice(0, 64);

  return {
    id: `plan_${Date.now().toString(36)}`,
    title: titleBase,
    topic: cleanTopic,
    contentType,
    platform,
    language,
    durationLabel,
    durationSec,
    aspectRatio,
    style: input.style || "cinematic",
    audience: input.audience?.trim() || `${language} creators & learners`,
    summary: `Structured ${language} ${contentType.replace(/_/g, " ")} blueprint prepared with FlowWriter Mock (0 credits charged).`,
    hook,
    scriptPreview: script,
    sceneCount: est.scenes,
    recommendations: recs,
    estimatedOutputs:
      contentType === "carousel"
        ? ["7 Branded Carousel Slides", "Platform Caption + Hashtags", "PDF & PNG Export Ready"]
        : contentType === "thumbnail" || contentType === "ai_image"
          ? ["High-res Visual Concept", "Aspect-Matched Asset", "Title & Copy Variants"]
          : [
              `1 ${contentType === "short_reel" ? "Vertical Short" : "Master Video"} (${durationLabel})`,
              `${est.scenes} Planned Storyboard Scenes`,
              `${language} Narration Script + Captions`,
              "SEO Title, Description & Tags",
            ],
    steps: [
      { id: "strategy", label: "Topic & Audience Framing", status: "ready", detail: `${platform} · ${language}` },
      { id: "script", label: "Script & Hook Outline", status: "ready", detail: "Draft hook + 3 beats prepared" },
      { id: "storyboard", label: "Storyboard & Scene Breakdown", status: "pending", detail: `~${est.scenes} scenes estimated` },
      { id: "assets", label: "Visuals & Voiceover", status: "pending", detail: "Awaiting user approval before generation" },
      { id: "export", label: "Edit, Subtitles & Export", status: "pending", detail: "FlowRender / Studio pipeline" },
    ],
    creditBreakdown: {
      script: 1,
      visuals: est.scenes,
      voiceover: est.voice,
      total: est.total,
    },
    providerId: "flowwriter-mock",
    isMock: true,
    generatedAt: new Date().toISOString(),
  };
}

export function generateMockScriptDraft(opts: {
  topic: string;
  language: string;
  contentType: string;
  durationSec: number;
}): string {
  const lang = detectLanguageChoice(opts.topic, opts.language);
  const { script } = localizedHookAndScript(opts.topic || "Your Topic", lang);
  return `${script}\n\n[Mock FlowWriter Draft · ${lang} · ~${opts.durationSec}s · 0 credits used]`;
}
