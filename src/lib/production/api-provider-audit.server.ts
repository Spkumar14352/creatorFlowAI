/**
 * Phase 06A — Server-Only AI Provider & Infrastructure Environment Audit (§4, §12, §13).
 *
 * Security Rules:
 *  - Evaluates ONLY `Boolean(process.env[key])` presence server-side.
 *  - NEVER reads, logs, slices, or returns secret credential values.
 */

export type ProviderAuditEntry = {
  providerName: string;
  adapterFiles: string[];
  requiredEnvKeys: string[];
  optionalEnvKeys: string[];
  configured: boolean;
  classification: "Required" | "Optional" | "Local-Only" | "Production-Only" | "Deferred";
  statusLabel: "Configured" | "Partially configured" | "Not configured" | "Deferred — Future Native Infrastructure";
  supportedOperations: string[];
  billingUnit: string;
  rateLimitsAndRetries: string;
  cancellationSupport: boolean;
  outputValidation: string;
};

function hasKey(name: string): boolean {
  const val = process.env[name];
  return typeof val === "string" && val.trim().length > 0;
}

export function getServerEnvPresenceMap(): Record<string, boolean> {
  const keys = [
    "VITE_SUPABASE_URL",
    "VITE_SUPABASE_PROJECT_ID",
    "VITE_SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_URL",
    "SUPABASE_PROJECT_ID",
    "SUPABASE_PUBLISHABLE_KEY",
    "SUPABASE_SERVICE_ROLE_KEY",
    "SUPABASE_SECRET_KEY",
    "OPENROUTER_API_KEY",
    "AI_MODEL_MAP",
    "FAL_KEY",
    "GEMINI_API_KEY",
    "PIXABAY_API_KEY",
    "YOUTUBE_API_KEY",
    "RAZORPAY_KEY_ID",
    "RAZORPAY_KEY_SECRET",
    "RAZORPAY_WEBHOOK_SECRET",
    "CRON_SECRET",
    "STT_PROVIDER",
    "VIDEO_RENDER_PROVIDER",
    "RENDER_WORKER_URL",
    "RENDER_WORKER_TOKEN",
    "NATIVE_AI_WORKER_URL",
    "USE_MOCK_AI",
    "LOVABLE_API_KEY",
  ];
  const map: Record<string, boolean> = {};
  for (const k of keys) map[k] = hasKey(k);
  return map;
}

export function auditExistingAiProviders(): {
  auditedAt: string;
  envPresent: Record<string, boolean>;
  supabaseStatus: {
    isIndependentlyManaged: boolean;
    hasPublicKeys: boolean;
    hasServiceRoleKey: boolean;
    hasSecretKeyFallback: boolean;
    notes: string;
  };
  providers: ProviderAuditEntry[];
} {
  const envPresent = getServerEnvPresenceMap();

  const hasSupabasePublic = envPresent.SUPABASE_URL && envPresent.SUPABASE_PUBLISHABLE_KEY;
  const hasServiceRole = envPresent.SUPABASE_SERVICE_ROLE_KEY;
  const hasSecretFallback = envPresent.SUPABASE_SECRET_KEY;

  const providers: ProviderAuditEntry[] = [
    {
      providerName: "OpenRouter (Text & Gemini-Compatible Gateway)",
      adapterFiles: ["src/lib/ai-provider.ts", "src/lib/ai-gateway.server.ts"],
      requiredEnvKeys: ["OPENROUTER_API_KEY"],
      optionalEnvKeys: ["AI_MODEL_MAP", "APP_URL"],
      configured: envPresent.OPENROUTER_API_KEY,
      classification: "Required",
      statusLabel: envPresent.OPENROUTER_API_KEY ? "Configured" : "Not configured",
      supportedOperations: ["Scriptwriting", "Research JSON", "SEO Package", "Publish Kit", "EN/TE/HI Translation", "Strategy", "Campaign Agents"],
      billingUnit: "input_tokens / output_tokens",
      rateLimitsAndRetries: "60s timeout, model override via DEFAULT_MODEL_MAP (openai/gpt-5.5 -> google/gemini-2.5-flash)",
      cancellationSupport: true,
      outputValidation: "Strict JSON / schema parse via Zod + parseStructuredJsonResponse",
    },
    {
      providerName: "fal.ai (Images, Video Clips & Multilingual TTS)",
      adapterFiles: ["src/lib/fal.server.ts", "src/routes/api/generate-image.ts", "src/routes/api/generate-video-clip.ts", "src/routes/api/tts.ts"],
      requiredEnvKeys: ["FAL_KEY"],
      optionalEnvKeys: [],
      configured: envPresent.FAL_KEY,
      classification: "Required",
      statusLabel: envPresent.FAL_KEY ? "Configured" : "Not configured",
      supportedOperations: ["Image generation & editing (flux/schnell, nano-banana)", "Async video clips (Seedance/Kling/Veo)", "TTS voiceover (ElevenLabs Turbo v2.5 & Eleven v3 EN/TE/HI)"],
      billingUnit: "image / video_second / audio_char",
      rateLimitsAndRetries: "Client TTS queue max 3 concurrent + 3 backoff retries; async queue+poll for video clips",
      cancellationSupport: true,
      outputValidation: "MP3/PNG/MP4 response validation + pre-charge credit refund on failure",
    },
    {
      providerName: "Google Gemini Direct API (GEMINI_API_KEY)",
      adapterFiles: ["None — Gemini models currently route via OpenRouter (google/gemini-2.5-flash)"],
      requiredEnvKeys: ["GEMINI_API_KEY"],
      optionalEnvKeys: [],
      configured: envPresent.GEMINI_API_KEY,
      classification: "Optional",
      statusLabel: envPresent.GEMINI_API_KEY ? "Configured" : "Not configured",
      supportedOperations: ["Currently served through OpenRouter google/gemini-2.5-flash rather than direct SDK"],
      billingUnit: "input_tokens / output_tokens",
      rateLimitsAndRetries: "Managed via OpenRouter when OPENROUTER_API_KEY is active",
      cancellationSupport: true,
      outputValidation: "N/A",
    },
    {
      providerName: "Pixabay Stock Media",
      adapterFiles: ["src/lib/stock-media.server.ts", "src/lib/stock-media.functions.ts"],
      requiredEnvKeys: ["PIXABAY_API_KEY"],
      optionalEnvKeys: [],
      configured: envPresent.PIXABAY_API_KEY,
      classification: "Optional",
      statusLabel: envPresent.PIXABAY_API_KEY ? "Configured" : "Not configured",
      supportedOperations: ["Free stock photo & video search (24h Supabase cache + library import)"],
      billingUnit: "flat_action (0 user credits)",
      rateLimitsAndRetries: "30 searches/min, 60 imports/hr enforced per user",
      cancellationSupport: false,
      outputValidation: "Allowed hosts (pixabay.com / cdn.pixabay.com) + size limit (20MB img / 80MB video)",
    },
    {
      providerName: "YouTube Data API v3 (Live Research Evidence)",
      adapterFiles: ["src/lib/youtube-research.server.ts"],
      requiredEnvKeys: ["YOUTUBE_API_KEY"],
      optionalEnvKeys: [],
      configured: envPresent.YOUTUBE_API_KEY,
      classification: "Optional",
      statusLabel: envPresent.YOUTUBE_API_KEY ? "Configured" : "Not configured",
      supportedOperations: ["Live trending video lookup for Research Engine (EN/TE/HI script language detection)"],
      billingUnit: "API quota (~100 units/run; 10,000/day free)",
      rateLimitsAndRetries: "8s AbortSignal timeout; falls back cleanly to null when unset",
      cancellationSupport: true,
      outputValidation: "Sanitized snippet + metadata fields",
    },
    {
      providerName: "Dedicated Speech-to-Text (STT) API",
      adapterFiles: ["src/lib/providers/registry.server.ts (transcription: none)"],
      requiredEnvKeys: ["STT_PROVIDER"],
      optionalEnvKeys: [],
      configured: envPresent.STT_PROVIDER,
      classification: "Optional",
      statusLabel: "Not configured",
      supportedOperations: ["Auto-transcription unavailable until wired; manual SRT/VTT/ASS editing native in FlowSubtitle"],
      billingUnit: "audio_second",
      rateLimitsAndRetries: "N/A",
      cancellationSupport: false,
      outputValidation: "SRT/VTT/ASS timestamp overlap & Unicode EN/TE/HI validator active",
    },
    {
      providerName: "Dedicated Video Render Worker (Off-Vercel FFmpeg)",
      adapterFiles: ["src/lib/transcode.server.ts", "src/lib/production/flow-render.server.ts"],
      requiredEnvKeys: ["RENDER_WORKER_URL", "RENDER_WORKER_TOKEN"],
      optionalEnvKeys: [],
      configured: envPresent.RENDER_WORKER_URL && envPresent.RENDER_WORKER_TOKEN,
      classification: "Production-Only",
      statusLabel: envPresent.RENDER_WORKER_URL && envPresent.RENDER_WORKER_TOKEN ? "Configured" : "Not configured",
      supportedOperations: ["Local FFmpeg 9.0 works in dev; Vercel production requires external HTTP render worker for >10s FFmpeg jobs"],
      billingUnit: "render_job",
      rateLimitsAndRetries: "Serverless function timeout-safe when offloaded",
      cancellationSupport: true,
      outputValidation: "FFprobe duration/stream/non-zero byte verification",
    },
    {
      providerName: "Local Native Inference Workers (Ollama / ComfyUI / Python)",
      adapterFiles: ["workers/native-worker.mjs", "workers/python-ai-worker/worker.py"],
      requiredEnvKeys: [],
      optionalEnvKeys: ["NATIVE_AI_WORKER_URL"],
      configured: false,
      classification: "Deferred",
      statusLabel: "Deferred — Future Native Infrastructure",
      supportedOperations: ["Qwen 2.5, Faster Whisper, Indic Parler-TTS, FLUX.1-schnell, Wan 2.2 deferred per owner API-first decision"],
      billingUnit: "gpu_second / cpu_second",
      rateLimitsAndRetries: "Loopback-only dev worker architecture preserved cleanly for future migration",
      cancellationSupport: true,
      outputValidation: "validateMediaAssetCandidate + License Guard",
    },
  ];

  return {
    auditedAt: new Date().toISOString(),
    envPresent,
    supabaseStatus: {
      isIndependentlyManaged: true,
      hasPublicKeys: hasSupabasePublic,
      hasServiceRoleKey: hasServiceRole,
      hasSecretKeyFallback: hasSecretFallback,
      notes: hasServiceRole
        ? "Standalone Supabase configured cleanly (public + server service_role keys present in .env / .env.local without Lovable Cloud dependency)."
        : "Public Supabase keys configured; add SUPABASE_SERVICE_ROLE_KEY in .env.local / Vercel env vars for privileged RPCs.",
    },
    providers,
  };
}
