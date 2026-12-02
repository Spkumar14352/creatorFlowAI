/**
 * Centralized Model & Capability Catalog (Client-safe).
 *
 * Unifies:
 *  - Existing fal.ai / OpenRouter catalog (`src/lib/model-catalog.ts`)
 *  - Phase 02 FlowWriter selector (`src/lib/engines/flow-writer.ts`)
 *  - Proposed Native Engines (explicitly marked `mock_only`, `requires_hardware`,
 *    `available` for FFmpeg CPU compose, or `planned`).
 *
 * Pricing guardrail (§11 / §16):
 *  - If pricing is unknown (`pricingKnown: false` or `unitPriceUsd === null`),
 *    estimators MUST mark cost unavailable — never treat missing price as 0.
 */
import {
  CREDIT_FLOOR_USD,
  MARKUP,
  MODEL_CATALOG as LEGACY_MEDIA_CATALOG,
} from "@/lib/model-catalog";
import type {
  BillingUnit,
  CommercialLicensingStatus,
  EngineCategory,
  EngineImplementationStatus,
  HardwareRequirements,
  SubscriptionTier,
} from "./contracts";

export type CatalogModelEntry = {
  id: string;
  displayName: string;
  provider: string;
  engineId: string;
  version: string;
  category: EngineCategory;
  operations: string[];
  languages: string[];
  resolutions: string[];
  maxDurationSec: number | null;
  maxInputBytes: number | null;
  billingUnit: BillingUnit;
  /** True only when unit pricing is configured or deterministic mock (0 external USD). */
  pricingKnown: boolean;
  /** USD per billingUnit; `null` when pricing is unknown. */
  unitPriceUsd: number | null;
  pricingEffectiveDate: string;
  availability: "available" | "mock_ready" | "requires_config" | "requires_hardware" | "planned";
  implementationStatus: EngineImplementationStatus;
  licensingStatus: CommercialLicensingStatus;
  hardwareRequirements: HardwareRequirements;
  tierEligibility: SubscriptionTier[];
  isExternalPaidApi: boolean;
  badge?: string;
  notes?: string;
};

const ALL_CORE_LANGS = ["en", "te", "hi"];

export const UNIFIED_MODEL_CATALOG: readonly CatalogModelEntry[] = [
  // ── Native & Mock Foundation Models ─────────────────────────────────────────
  {
    id: "flowwriter-mock",
    displayName: "FlowWriter (Mock Offline)",
    provider: "CreatorFlowAI Native Mock",
    engineId: "flow-writer",
    version: "phase03-mock-1",
    category: "text_generation",
    operations: ["scriptwriting", "production_plan", "seo_package", "captioning"],
    languages: ALL_CORE_LANGS,
    resolutions: [],
    maxDurationSec: null,
    maxInputBytes: 256_000,
    billingUnit: "flat_action",
    pricingKnown: true,
    unitPriceUsd: 0,
    pricingEffectiveDate: "2026-12-01",
    availability: "mock_ready",
    implementationStatus: "mock_only",
    licensingStatus: "internal_proprietary",
    hardwareRequirements: { requiresGpu: false, minVramGb: 0, minRamGb: 0.5, cpuOnlySupported: true },
    tierEligibility: ["free", "starter", "creator", "pro"],
    isExternalPaidApi: false,
    badge: "Mock · ₹0",
    notes: "Offline deterministic plan & script generator for EN/TE/HI dev testing.",
  },
  {
    id: "flowwriter-qwen-native",
    displayName: "FlowWriter Qwen 2.5 (Planned Native)",
    provider: "Self-Hosted Ollama / vLLM",
    engineId: "flow-writer",
    version: "qwen2.5-14b-instruct",
    category: "text_generation",
    operations: ["scriptwriting", "production_plan", "translation", "seo_package"],
    languages: ALL_CORE_LANGS,
    resolutions: [],
    maxDurationSec: null,
    maxInputBytes: 512_000,
    billingUnit: "gpu_second",
    pricingKnown: false, // Self-hosted compute cost varies by host; not zero!
    unitPriceUsd: null,
    pricingEffectiveDate: "2026-12-01",
    availability: "requires_hardware",
    implementationStatus: "requires_hardware",
    licensingStatus: "apache_2_0",
    hardwareRequirements: {
      requiresGpu: true,
      minVramGb: 16,
      minRamGb: 32,
      cpuOnlySupported: false,
      notes: "No NVIDIA CUDA GPU detected on local machine; requires remote GPU worker.",
    },
    tierEligibility: ["creator", "pro"],
    isExternalPaidApi: false,
    badge: "Requires GPU",
  },
  {
    id: "flowrender-ffmpeg-cpu",
    displayName: "FlowRender Local FFmpeg (CPU)",
    provider: "CreatorFlowAI FFmpeg",
    engineId: "flow-render",
    version: "ffmpeg-9.0 / libx264",
    category: "video_rendering",
    operations: ["compose_mp4", "transcode_h264", "mux_audio", "burn_subtitles"],
    languages: ALL_CORE_LANGS,
    resolutions: ["720p", "1080p"],
    maxDurationSec: 1800,
    maxInputBytes: 512 * 1024 * 1024,
    billingUnit: "render_job",
    pricingKnown: true,
    unitPriceUsd: 0.005, // Conservative compute allowance per render job
    pricingEffectiveDate: "2026-12-01",
    availability: "available",
    implementationStatus: "adapter_implemented",
    licensingStatus: "gpl_lgpl_binary",
    hardwareRequirements: {
      requiresGpu: false,
      minVramGb: 0,
      minRamGb: 2,
      cpuOnlySupported: true,
      requiresFfmpeg: true,
      notes: "Local CPU composition verified via FFmpeg + FFprobe.",
    },
    tierEligibility: ["free", "starter", "creator", "pro"],
    isExternalPaidApi: false,
    badge: "CPU Verified",
  },
  {
    id: "flowvoice-indic-parler",
    displayName: "FlowVoice Indic Parler-TTS (Planned Native)",
    provider: "AI4Bharat / HuggingFace Native",
    engineId: "flow-voice",
    version: "indic-parler-tts-v1",
    category: "voiceover_generation",
    operations: ["tts", "multilingual_narration"],
    languages: ALL_CORE_LANGS,
    resolutions: [],
    maxDurationSec: 300,
    maxInputBytes: 32_000,
    billingUnit: "audio_char",
    pricingKnown: false,
    unitPriceUsd: null,
    pricingEffectiveDate: "2026-12-01",
    availability: "requires_hardware",
    implementationStatus: "planned",
    licensingStatus: "apache_2_0",
    hardwareRequirements: {
      requiresGpu: true,
      minVramGb: 8,
      minRamGb: 16,
      cpuOnlySupported: false,
    },
    tierEligibility: ["starter", "creator", "pro"],
    isExternalPaidApi: false,
    badge: "Planned · EN/TE/HI",
  },
  {
    id: "flowimage-flux-local",
    displayName: "FlowImage FLUX.1 Schnell (Planned Self-Hosted)",
    provider: "ComfyUI / Diffusers Worker",
    engineId: "flow-image",
    version: "flux.1-schnell",
    category: "image_generation",
    operations: ["text_to_image", "reference_image"],
    languages: ["en"],
    resolutions: ["1024x1024", "1080x1920", "1920x1080"],
    maxDurationSec: null,
    maxInputBytes: 64_000,
    billingUnit: "image",
    pricingKnown: false,
    unitPriceUsd: null,
    pricingEffectiveDate: "2026-12-01",
    availability: "requires_hardware",
    implementationStatus: "requires_hardware",
    licensingStatus: "apache_2_0",
    hardwareRequirements: {
      requiresGpu: true,
      minVramGb: 16,
      minRamGb: 32,
      cpuOnlySupported: false,
    },
    tierEligibility: ["starter", "creator", "pro"],
    isExternalPaidApi: false,
    badge: "Requires GPU",
  },
  {
    id: "flowmotion-wan-2-2",
    displayName: "FlowMotion Wan 2.2 (Planned Native Video)",
    provider: "Self-Hosted GPU Video Worker",
    engineId: "flow-motion",
    version: "wan-2.2-ti2v-5b",
    category: "video_generation",
    operations: ["text_to_video", "image_to_video"],
    languages: ["en"],
    resolutions: ["720p"],
    maxDurationSec: 10,
    maxInputBytes: 128_000,
    billingUnit: "video_second",
    pricingKnown: false,
    unitPriceUsd: null,
    pricingEffectiveDate: "2026-12-01",
    availability: "requires_hardware",
    implementationStatus: "planned",
    licensingStatus: "apache_2_0",
    hardwareRequirements: {
      requiresGpu: true,
      minVramGb: 24,
      minRamGb: 64,
      cpuOnlySupported: false,
    },
    tierEligibility: ["creator", "pro"],
    isExternalPaidApi: false,
    badge: "Planned · 24GB VRAM",
  },
  {
    id: "flowsubtitle-whisper",
    displayName: "FlowSubtitle faster-whisper (Planned)",
    provider: "SYSTRAN faster-whisper",
    engineId: "flow-subtitle",
    version: "large-v3",
    category: "transcription",
    operations: ["stt", "srt_vtt_export", "word_timestamps"],
    languages: ALL_CORE_LANGS,
    resolutions: [],
    maxDurationSec: 3600,
    maxInputBytes: 256 * 1024 * 1024,
    billingUnit: "audio_second",
    pricingKnown: false,
    unitPriceUsd: null,
    pricingEffectiveDate: "2026-12-01",
    availability: "requires_config",
    implementationStatus: "planned",
    licensingStatus: "mit",
    hardwareRequirements: {
      requiresGpu: false,
      minVramGb: 4,
      minRamGb: 8,
      cpuOnlySupported: true,
      notes: "tiny/base models can run slowly on CPU; large-v3 requires GPU.",
    },
    tierEligibility: ["starter", "creator", "pro"],
    isExternalPaidApi: false,
    badge: "Planned STT",
  },

  // ── External Commercial Text Providers (OpenRouter) ─────────────────────────
  {
    id: "google/gemini-2.5-flash",
    displayName: "Gemini 2.5 Flash (OpenRouter)",
    provider: "OpenRouter",
    engineId: "external-openrouter",
    version: "2.5-flash",
    category: "text_generation",
    operations: ["scriptwriting", "production_plan", "seo_writing", "research_summary", "translation"],
    languages: ALL_CORE_LANGS,
    resolutions: [],
    maxDurationSec: null,
    maxInputBytes: 512_000,
    billingUnit: "flat_action",
    pricingKnown: true,
    unitPriceUsd: 0.0054, // Aligned with 1 credit @ CREDIT_FLOOR_USD * MARKUP ceiling
    pricingEffectiveDate: "2026-11-01",
    availability: "requires_config",
    implementationStatus: "adapter_implemented",
    licensingStatus: "commercial_api_terms",
    hardwareRequirements: { requiresGpu: false, minVramGb: 0, minRamGb: 0, cpuOnlySupported: true },
    tierEligibility: ["free", "starter", "creator", "pro"],
    isExternalPaidApi: true,
    badge: "Fast · Low Cost",
  },
  {
    id: "anthropic/claude-sonnet-4",
    displayName: "Claude Sonnet 4 (OpenRouter)",
    provider: "OpenRouter",
    engineId: "external-openrouter",
    version: "sonnet-4",
    category: "scriptwriting",
    operations: ["scriptwriting", "documentary_research", "production_plan"],
    languages: ALL_CORE_LANGS,
    resolutions: [],
    maxDurationSec: null,
    maxInputBytes: 512_000,
    billingUnit: "output_tokens",
    pricingKnown: true,
    unitPriceUsd: 0.015, // per 1k output tokens estimate
    pricingEffectiveDate: "2026-11-01",
    availability: "requires_config",
    implementationStatus: "adapter_implemented",
    licensingStatus: "commercial_api_terms",
    hardwareRequirements: { requiresGpu: false, minVramGb: 0, minRamGb: 0, cpuOnlySupported: true },
    tierEligibility: ["creator", "pro"],
    isExternalPaidApi: true,
    badge: "Long-Form",
  },
  {
    id: "experimental/unpriced-preview",
    displayName: "Experimental Unpriced Preview Model",
    provider: "External Sandbox",
    engineId: "external-openrouter",
    version: "0.0.1",
    category: "text_generation",
    operations: ["scriptwriting"],
    languages: ["en"],
    resolutions: [],
    maxDurationSec: null,
    maxInputBytes: 64_000,
    billingUnit: "unknown",
    pricingKnown: false,
    unitPriceUsd: null,
    pricingEffectiveDate: "2026-12-01",
    availability: "requires_config",
    implementationStatus: "disabled",
    licensingStatus: "unverified",
    hardwareRequirements: { requiresGpu: false, minVramGb: 0, minRamGb: 0, cpuOnlySupported: true },
    tierEligibility: ["pro"],
    isExternalPaidApi: true,
    badge: "Price Unknown",
  },

  // ── External Commercial Media Providers mapped from src/lib/model-catalog.ts ─
  ...LEGACY_MEDIA_CATALOG.map((m): CatalogModelEntry => {
    const category: EngineCategory =
      m.kind === "video"
        ? "video_generation"
        : m.kind === "image"
          ? "image_generation"
          : "voiceover_generation";
    const sampleUsd = m.costUsd({ durationSec: 1, numImages: 1, textLength: 1000 });
    return {
      id: m.id,
      displayName: `${m.label} (${m.vendor})`,
      provider: `fal.ai (${m.vendor})`,
      engineId: `external-fal-${m.kind}`,
      version: m.endpoint,
      category,
      operations: m.kind === "image" ? ["text_to_image", "image_editing"] : [m.kind],
      languages: m.kind === "audio" ? ALL_CORE_LANGS : ["en"],
      resolutions: m.kind === "video" ? ["720p"] : m.kind === "image" ? ["1024x1024", "1080x1920"] : [],
      maxDurationSec: m.durations ? Math.max(...m.durations) : null,
      maxInputBytes: m.maxChars ? m.maxChars * 4 : 64_000,
      billingUnit: m.kind === "video" ? "video_second" : m.kind === "image" ? "image" : "audio_char",
      pricingKnown: Number.isFinite(sampleUsd) && sampleUsd > 0,
      unitPriceUsd: sampleUsd,
      pricingEffectiveDate: "2026-11-01",
      availability: "requires_config",
      implementationStatus: "adapter_implemented",
      licensingStatus: "commercial_api_terms",
      hardwareRequirements: { requiresGpu: false, minVramGb: 0, minRamGb: 0, cpuOnlySupported: true },
      tierEligibility: m.kind === "video" ? ["creator", "pro"] : ["free", "starter", "creator", "pro"],
      isExternalPaidApi: true,
      badge: m.badge,
      notes: m.description,
    };
  }),
];

export function listCatalogModels(filter?: {
  category?: EngineCategory;
  language?: string;
  includeUnavailable?: boolean;
}): CatalogModelEntry[] {
  return UNIFIED_MODEL_CATALOG.filter((entry) => {
    if (filter?.category && entry.category !== filter.category) return false;
    if (filter?.language && !entry.languages.includes(filter.language)) return false;
    if (filter?.includeUnavailable === false && entry.implementationStatus === "disabled") {
      return false;
    }
    return true;
  });
}

export function findCatalogModel(id: string): CatalogModelEntry | undefined {
  return UNIFIED_MODEL_CATALOG.find((m) => m.id === id);
}

export function creditsFromUsd(usd: number): number {
  return Math.max(1, Math.ceil((usd * MARKUP) / CREDIT_FLOOR_USD));
}
