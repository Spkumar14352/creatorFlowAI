/**
 * Phase 06A — API-First Production Strategy & Native-Ready Engine Mapping (§3, §5–10, §14).
 *
 * Truthfulness & Governance:
 *  - Declares explicit engine availability indicators without ever leaking secret values.
 *  - Maps every logical engine to its active API-first provider, deterministic runtime,
 *    and future deferred native model target.
 *  - Distinguishes verified TELUGU / HINDI / ENGLISH capabilities from unsupported/missing integrations.
 */

export type EngineAvailabilityIndicator =
  | "Available through configured API"
  | "Native processing available"
  | "Configuration required"
  | "Deferred native model"
  | "Temporarily unavailable"
  | "Mock only"
  | "Planned";

export type EngineProviderMappingSpec = {
  logicalEngineId: string;
  logicalEngineName: string;
  role: "ai_inference" | "deterministic_media" | "orchestration";
  apiFirstProvider: string | null;
  apiModels: string[];
  requiredEnvKeys: string[];
  optionalEnvKeys?: string[];
  vercelCompatible: boolean;
  vercelNotes: string;
  deterministicFallbackAvailable: boolean;
  deferredNativeModelId: string | null;
  deferredNativeStatus: "Deferred — Future Native Infrastructure" | "Not applicable (deterministic TS/FFmpeg)";
  supportedLanguages: { en: boolean; te: boolean; hi: boolean; notes: string };
  verifiedPricingSource: string;
  billingUnit: string;
  studioIntegrations: string[];
};

export const ENGINE_PROVIDER_MAPPING_06A: readonly EngineProviderMappingSpec[] = [
  {
    logicalEngineId: "flow-writer",
    logicalEngineName: "FlowWriter",
    role: "ai_inference",
    apiFirstProvider: "OpenRouter",
    apiModels: ["google/gemini-2.5-flash", "openai/gpt-5.5 (mapped to google/gemini-2.5-flash by DEFAULT_MODEL_MAP unless AI_MODEL_MAP overrides)"],
    requiredEnvKeys: ["OPENROUTER_API_KEY"],
    optionalEnvKeys: ["AI_MODEL_MAP"],
    vercelCompatible: true,
    vercelNotes: "Server-side fetch in src/lib/ai-provider.ts & ai-gateway.server.ts.",
    deterministicFallbackAvailable: false,
    deferredNativeModelId: "ollama:qwen2.5:1.5b / ollama:qwen2.5:7b",
    deferredNativeStatus: "Deferred — Future Native Infrastructure",
    supportedLanguages: { en: true, te: true, hi: true, notes: "EN/TE/HI script & JSON generation verified via Gemini 2.5 Flash on OpenRouter." },
    verifiedPricingSource: "credit-costs.ts + OpenRouter list pricing",
    billingUnit: "input_tokens / output_tokens",
    studioIntegrations: ["/script-editor", "/documentary", "/create", "/assistant", "/seo", "/repurpose", "/agents"],
  },
  {
    logicalEngineId: "flow-research",
    logicalEngineName: "FlowResearch",
    role: "ai_inference",
    apiFirstProvider: "OpenRouter + Optional YouTube Data API v3",
    apiModels: ["google/gemini-2.5-flash", "YouTube Data API v3 (search.list + videos.list when YOUTUBE_API_KEY set)"],
    requiredEnvKeys: ["OPENROUTER_API_KEY"],
    optionalEnvKeys: ["YOUTUBE_API_KEY"],
    vercelCompatible: true,
    vercelNotes: "Calls HTTPS APIs server-side; local note synthesis runs deterministically at INR 0.",
    deterministicFallbackAvailable: true,
    deferredNativeModelId: "ollama:qwen2.5:1.5b",
    deferredNativeStatus: "Deferred — Future Native Infrastructure",
    supportedLanguages: { en: true, te: true, hi: true, notes: "Telugu script detection active in youtube-research.server.ts; offline organizer labels unverified items." },
    verifiedPricingSource: "OpenRouter pricing + YouTube Data API quota (100 units/run free tier)",
    billingUnit: "input_tokens / flat_action",
    studioIntegrations: ["/research", "/documentary", "/series"],
  },
  {
    logicalEngineId: "flow-translate",
    logicalEngineName: "FlowTranslate",
    role: "ai_inference",
    apiFirstProvider: "OpenRouter",
    apiModels: ["google/gemini-2.5-flash"],
    requiredEnvKeys: ["OPENROUTER_API_KEY"],
    vercelCompatible: true,
    vercelNotes: "Glossary-protected translation wrapper server-side; preserves technical terms.",
    deterministicFallbackAvailable: false,
    deferredNativeModelId: "ollama:qwen2.5:7b",
    deferredNativeStatus: "Deferred — Future Native Infrastructure",
    supportedLanguages: { en: true, te: true, hi: true, notes: "Supports EN <-> Telugu and EN <-> Hindi via OpenRouter." },
    verifiedPricingSource: "OpenRouter token pricing",
    billingUnit: "input_tokens / output_tokens",
    studioIntegrations: ["/timeline", "/subtitles", "/script-editor"],
  },
  {
    logicalEngineId: "flow-image",
    logicalEngineName: "FlowImage",
    role: "ai_inference",
    apiFirstProvider: "fal.ai",
    apiModels: ["fal-ai/flux/schnell", "fal-ai/nano-banana", "fal-ai/nano-banana/edit", "fal-ai/flux-2-pro", "fal-ai/recraft/v4/text-to-image"],
    requiredEnvKeys: ["FAL_KEY"],
    optionalEnvKeys: ["PIXABAY_API_KEY"],
    vercelCompatible: true,
    vercelNotes: "Server-side HTTPS queue in /api/generate-image & fal.server.ts.",
    deterministicFallbackAvailable: true,
    deferredNativeModelId: "bfl:flux.1-schnell",
    deferredNativeStatus: "Deferred — Future Native Infrastructure",
    supportedLanguages: { en: true, te: false, hi: false, notes: "English prompts; deterministic Canvas/SVG crop/resize/text overlay supports Unicode EN/TE/HI." },
    verifiedPricingSource: "src/lib/model-catalog.ts (fal.ai checked Nov 2026 + 2x markup / $0.0108 floor)",
    billingUnit: "image",
    studioIntegrations: ["/images", "/storyboard", "/model-studio"],
  },
  {
    logicalEngineId: "flow-motion",
    logicalEngineName: "FlowMotion",
    role: "ai_inference",
    apiFirstProvider: "fal.ai",
    apiModels: ["bytedance/seedance-2.0/fast/text-to-video", "bytedance/seedance-2.0/text-to-video", "bytedance/seedance-2.5/text-to-video", "kling-video v3 pro", "veo3.1/fast"],
    requiredEnvKeys: ["FAL_KEY"],
    vercelCompatible: true,
    vercelNotes: "Async queue+poll (/api/generate-video-clip + /api/video-clip-status) fits Vercel timeouts cleanly.",
    deterministicFallbackAvailable: false,
    deferredNativeModelId: "wan-ai:wan2.2-ti2v-5b",
    deferredNativeStatus: "Deferred — Future Native Infrastructure",
    supportedLanguages: { en: true, te: false, hi: false, notes: "English visual prompts; localized audio muxed downstream via FlowRender." },
    verifiedPricingSource: "src/lib/model-catalog.ts & src/lib/motion-clips.ts",
    billingUnit: "video_second",
    studioIntegrations: ["/videos", "/storyboard", "/model-studio", "/promo-videos"],
  },
  {
    logicalEngineId: "flow-character",
    logicalEngineName: "FlowCharacter",
    role: "ai_inference",
    apiFirstProvider: "fal.ai (Reference Image Edit)",
    apiModels: ["fal-ai/nano-banana/edit (referenceImages + identity prompt guard)"],
    requiredEnvKeys: ["FAL_KEY"],
    vercelCompatible: true,
    vercelNotes: "Reference-based consistency uses /api/generate-image referenceImages array.",
    deterministicFallbackAvailable: false,
    deferredNativeModelId: "ComfyUI PuLID/IP-Adapter (Planned future)",
    deferredNativeStatus: "Deferred — Future Native Infrastructure",
    supportedLanguages: { en: true, te: false, hi: false, notes: "Identity descriptions in English; usable across EN/TE/HI projects." },
    verifiedPricingSource: "src/lib/credit-costs.ts (image edit credits)",
    billingUnit: "image",
    studioIntegrations: ["/characters", "/storyboard", "/images"],
  },
  {
    logicalEngineId: "flow-voice",
    logicalEngineName: "FlowVoice",
    role: "ai_inference",
    apiFirstProvider: "fal.ai (ElevenLabs Turbo v2.5 / v3)",
    apiModels: ["fal-ai/elevenlabs/tts/turbo-v2.5", "fal-ai/elevenlabs/tts/eleven-v3", "fal-ai/minimax/speech-2.8-hd"],
    requiredEnvKeys: ["FAL_KEY"],
    vercelCompatible: true,
    vercelNotes: "Server-side /api/tts returns audio/mpeg; client queues max 3 concurrent with retry.",
    deterministicFallbackAvailable: true,
    deferredNativeModelId: "ai4bharat:indic-parler-tts",
    deferredNativeStatus: "Deferred — Future Native Infrastructure",
    supportedLanguages: { en: true, te: true, hi: true, notes: "Telugu & Hindi routed via Eleven v3 in /api/tts; English via Turbo v2.5." },
    verifiedPricingSource: "src/lib/tts-pricing.ts & src/lib/model-catalog.ts",
    billingUnit: "audio_char",
    studioIntegrations: ["/audio-studio", "/videos", "/documentary", "/timeline"],
  },
  {
    logicalEngineId: "flow-subtitle",
    logicalEngineName: "FlowSubtitle",
    role: "deterministic_media",
    apiFirstProvider: "No external STT API configured (Auto-STT requires STT_PROVIDER)",
    apiModels: ["Deterministic SRT/VTT/ASS parser & overlap repair (active)", "STT_PROVIDER (unconfigured)"],
    requiredEnvKeys: [],
    optionalEnvKeys: ["STT_PROVIDER"],
    vercelCompatible: true,
    vercelNotes: "Deterministic SRT/VTT/ASS editing & timing validation run natively in JS/TS everywhere; FFmpeg burn-in needs render worker on Vercel.",
    deterministicFallbackAvailable: true,
    deferredNativeModelId: "faster-whisper:small",
    deferredNativeStatus: "Deferred — Future Native Infrastructure",
    supportedLanguages: { en: true, te: true, hi: true, notes: "Unicode EN/TE/HI subtitle editing verified; automated speech transcription requires STT configuration." },
    verifiedPricingSource: "INR 0 deterministic editing",
    billingUnit: "flat_action",
    studioIntegrations: ["/subtitles", "/timeline", "/videos"],
  },
  {
    logicalEngineId: "flow-editor",
    logicalEngineName: "FlowEditor",
    role: "deterministic_media",
    apiFirstProvider: null,
    apiModels: ["Deterministic timeline state, trim, split, reorder, undo/redo"],
    requiredEnvKeys: [],
    vercelCompatible: true,
    vercelNotes: "Pure TypeScript timeline state engine runs in browser/Vercel without AI calls.",
    deterministicFallbackAvailable: true,
    deferredNativeModelId: null,
    deferredNativeStatus: "Not applicable (deterministic TS/FFmpeg)",
    supportedLanguages: { en: true, te: true, hi: true, notes: "Language-agnostic multi-track editor." },
    verifiedPricingSource: "INR 0 deterministic editing",
    billingUnit: "flat_action",
    studioIntegrations: ["/timeline", "/studio/$rawId", "/videos"],
  },
  {
    logicalEngineId: "flow-render",
    logicalEngineName: "FlowRender",
    role: "deterministic_media",
    apiFirstProvider: "Local FFmpeg CLI (Dev) / Dedicated Render Worker (Vercel Prod)",
    apiModels: ["FFmpeg 9.0 H.264/AAC CPU composition & FFprobe validation"],
    requiredEnvKeys: [],
    optionalEnvKeys: ["RENDER_WORKER_URL", "RENDER_WORKER_TOKEN"],
    vercelCompatible: false,
    vercelNotes: "CRITICAL: Vercel serverless timeouts/disk limits cannot run long FFmpeg renders reliably; offload to dedicated HTTP render worker (RENDER_WORKER_URL) in production.",
    deterministicFallbackAvailable: true,
    deferredNativeModelId: null,
    deferredNativeStatus: "Not applicable (deterministic TS/FFmpeg)",
    supportedLanguages: { en: true, te: true, hi: true, notes: "Handles EN/TE/HI audio muxing & UTF-8 libass subtitle burn-in." },
    verifiedPricingSource: "INR 0 local CPU / Dedicated Worker infra cost",
    billingUnit: "render_job",
    studioIntegrations: ["/timeline", "/studio/$rawId", "/videos", "/subtitles"],
  },
  {
    logicalEngineId: "flow-audio",
    logicalEngineName: "FlowAudio",
    role: "deterministic_media",
    apiFirstProvider: null,
    apiModels: ["Web Audio / Pure PCM WAV synthesis + FFmpeg ducking & LUFS normalization"],
    requiredEnvKeys: [],
    vercelCompatible: true,
    vercelNotes: "Client PCM/WebAudio runs in-browser; FFmpeg server mix requires dedicated worker on Vercel.",
    deterministicFallbackAvailable: true,
    deferredNativeModelId: null,
    deferredNativeStatus: "Not applicable (deterministic TS/FFmpeg)",
    supportedLanguages: { en: true, te: true, hi: true, notes: "Audio-track agnostic + EN/TE/HI narration ducking." },
    verifiedPricingSource: "INR 0 deterministic processing",
    billingUnit: "audio_second",
    studioIntegrations: ["/audio-studio", "/timeline"],
  },
  {
    logicalEngineId: "flow-thumbnail",
    logicalEngineName: "FlowThumbnail",
    role: "deterministic_media",
    apiFirstProvider: null,
    apiModels: ["Deterministic SVG/Canvas multi-layer compositor + Brand Kit tokens"],
    requiredEnvKeys: [],
    vercelCompatible: true,
    vercelNotes: "Runs natively in browser/SVG with zero server binary dependencies.",
    deterministicFallbackAvailable: true,
    deferredNativeModelId: null,
    deferredNativeStatus: "Not applicable (deterministic TS/FFmpeg)",
    supportedLanguages: { en: true, te: true, hi: true, notes: "Full Unicode EN/TE/HI text overlay rendering." },
    verifiedPricingSource: "INR 0 deterministic rendering",
    billingUnit: "image",
    studioIntegrations: ["/thumbnails", "/templates"],
  },
  {
    logicalEngineId: "flow-carousel",
    logicalEngineName: "FlowCarousel",
    role: "deterministic_media",
    apiFirstProvider: null,
    apiModels: ["Deterministic multi-slide PNG/PDF/ZIP compositor"],
    requiredEnvKeys: [],
    vercelCompatible: true,
    vercelNotes: "Runs cleanly in browser using jsPDF + Canvas/SVG layers.",
    deterministicFallbackAvailable: true,
    deferredNativeModelId: null,
    deferredNativeStatus: "Not applicable (deterministic TS/FFmpeg)",
    supportedLanguages: { en: true, te: true, hi: true, notes: "Unicode EN/TE/HI slide composition." },
    verifiedPricingSource: "INR 0 deterministic export",
    billingUnit: "flat_action",
    studioIntegrations: ["/carousels", "/series"],
  },
  {
    logicalEngineId: "flow-automation",
    logicalEngineName: "FlowAutomation",
    role: "orchestration",
    apiFirstProvider: null,
    apiModels: ["DAG Workflow Orchestrator V2 (Workflows A–J) + Content Series Scheduler"],
    requiredEnvKeys: [],
    vercelCompatible: true,
    vercelNotes: "Clean TypeScript DAG state & timezone scheduling compatible with Vercel/Supabase.",
    deterministicFallbackAvailable: true,
    deferredNativeModelId: null,
    deferredNativeStatus: "Not applicable (deterministic TS/FFmpeg)",
    supportedLanguages: { en: true, te: true, hi: true, notes: "Multilingual series scheduling & approval locks." },
    verifiedPricingSource: "INR 0 orchestration logic",
    billingUnit: "flat_action",
    studioIntegrations: ["/series", "/agents"],
  },
  {
    logicalEngineId: "flow-publish",
    logicalEngineName: "FlowPublish",
    role: "orchestration",
    apiFirstProvider: "Publish Kit / Approval-Locked Social Scheduler",
    apiModels: ["social-publish.server.ts + publish-kit.functions.ts"],
    requiredEnvKeys: ["CRON_SECRET"],
    vercelCompatible: true,
    vercelNotes: "Requires Vercel Cron + CRON_SECRET + connected OAuth social app tokens; mock Publish Kit works offline.",
    deterministicFallbackAvailable: true,
    deferredNativeModelId: null,
    deferredNativeStatus: "Not applicable (deterministic TS/FFmpeg)",
    supportedLanguages: { en: true, te: true, hi: true, notes: "EN/TE/HI captions & SEO metadata packages." },
    verifiedPricingSource: "publish-kit (1–2 credits when live AI used)",
    billingUnit: "flat_action",
    studioIntegrations: ["/connections", "/calendar", "/series"],
  },
];

export type EvaluatedEngineAvailability = EngineProviderMappingSpec & {
  indicator: EngineAvailabilityIndicator;
  missingEnvKeys: string[];
  details: string;
};

export function evaluateApiFirstEngineAvailability(params: {
  envPresent: Record<string, boolean>;
  ffmpegAvailable: boolean;
  isVercelRuntime?: boolean;
}): EvaluatedEngineAvailability[] {
  return ENGINE_PROVIDER_MAPPING_06A.map((spec) => {
    const missingEnvKeys = spec.requiredEnvKeys.filter((k) => !params.envPresent[k]);

    if (spec.logicalEngineId === "flow-render") {
      if (params.isVercelRuntime) {
        const hasWorker = Boolean(params.envPresent.RENDER_WORKER_URL && params.envPresent.RENDER_WORKER_TOKEN);
        return {
          ...spec,
          missingEnvKeys: hasWorker ? [] : ["RENDER_WORKER_URL", "RENDER_WORKER_TOKEN"],
          indicator: hasWorker ? "Available through configured API" : "Configuration required",
          details: hasWorker
            ? "Dedicated off-Vercel FFmpeg render worker configured."
            : "Vercel functions cannot run long FFmpeg renders directly; set RENDER_WORKER_URL & RENDER_WORKER_TOKEN.",
        };
      }
      return {
        ...spec,
        missingEnvKeys: [],
        indicator: params.ffmpegAvailable ? "Native processing available" : "Temporarily unavailable",
        details: params.ffmpegAvailable
          ? "Local CPU FFmpeg 9.0 & FFprobe ready for deterministic composition (remote worker recommended for Vercel prod)."
          : "FFmpeg binary unavailable on this host.",
      };
    }

    if (spec.logicalEngineId === "flow-subtitle") {
      const hasStt = Boolean(params.envPresent.STT_PROVIDER);
      return {
        ...spec,
        missingEnvKeys: hasStt ? [] : ["STT_PROVIDER"],
        indicator: "Native processing available",
        details: hasStt
          ? "Deterministic SRT/VTT/ASS editing native; STT provider configured."
          : "Deterministic SRT/VTT/ASS editing & EN/TE/HI timing repair available natively; automatic audio-to-text STT requires STT_PROVIDER (faster-whisper:small is Deferred — Future Native Infrastructure).",
      };
    }

    if (spec.role === "deterministic_media" || (spec.role === "orchestration" && spec.requiredEnvKeys.length === 0)) {
      return {
        ...spec,
        missingEnvKeys: [],
        indicator: "Native processing available",
        details: `${spec.logicalEngineName} runs natively in TypeScript/Browser with INR 0 external API spend.`,
      };
    }

    if (spec.requiredEnvKeys.length > 0 && missingEnvKeys.length === 0) {
      return {
        ...spec,
        missingEnvKeys: [],
        indicator: "Available through configured API",
        details: `API-first route active via ${spec.apiFirstProvider}. Deferred native model: ${spec.deferredNativeModelId ?? "N/A"}.`,
      };
    }

    return {
      ...spec,
      missingEnvKeys,
      indicator: "Configuration required",
      details: `Missing required server env key(s): ${missingEnvKeys.join(", ")}.`,
    };
  });
}
