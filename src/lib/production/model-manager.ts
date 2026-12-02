/**
 * Phase 06 — Centralized Model Manager & Verified License Registry (§8, §9).
 *
 * Truthfulness & License Compliance Rules:
 *  - Every open-weight model specifies its exact weight variant & license.
 *  - Qwen2.5-3B uses the Qwen Research License (non-commercial) and MUST NEVER
 *    be treated as commercial Apache 2.0 (unlike Qwen2.5-1.5B/7B/14B).
 *  - FLUX.1-dev is non-commercial; only Apache 2.0 FLUX.1-schnell or approved APIs
 *    are permitted for commercial production.
 *  - Open-weight third-party models are attributed cleanly — never claimed as
 *    exclusively owned CreatorFlowAI models.
 */
import type { EngineCategory } from "./contracts";

export type ModelLifecycleState =
  | "planned"
  | "deferred_native"
  | "available_for_installation"
  | "awaiting_approval"
  | "installed"
  | "loading"
  | "ready"
  | "busy"
  | "unavailable"
  | "failed"
  | "incompatible"
  | "license_restricted";

export const DEFERRED_NATIVE_STATUS_LABEL = "Deferred — Future Native Infrastructure";

export type ExactModelLicense =
  | "apache_2_0"
  | "mit"
  | "bsd_3"
  | "qwen_research_non_commercial"
  | "flux_dev_non_commercial"
  | "gpl_lgpl_subprocess"
  | "commercial_api_terms"
  | "internal_proprietary";

export type WorkloadSuitability =
  | "suitable_local_cpu"
  | "suitable_local_gpu"
  | "suitable_reduced_model"
  | "suitable_quantized"
  | "suitable_slow"
  | "requires_more_memory"
  | "requires_remote_gpu"
  | "unsupported"
  | "unverified";

export type ModelBenchmarkMetrics = {
  measuredAt: string;
  device: string;
  durationMs: number;
  tokensGenerated?: number;
  tokensPerSec?: number;
  peakRamMb?: number;
  peakVramMb?: number;
  audioDurationSec?: number;
  realTimeFactor?: number;
  notes: string;
};

export type ManagedModelRecord = {
  id: string;
  officialName: string;
  publisher: string;
  attributionNotice: string;
  version: string;
  revision: string;
  category: EngineCategory;
  engineId: string;
  officialDownloadSource: string;
  runtime: "ollama" | "llama_cpp" | "faster_whisper" | "diffusers" | "comfyui" | "ffmpeg_cli" | "internal_ts" | "commercial_api";
  license: ExactModelLicense;
  commercialAllowed: boolean;
  commercialRestrictions: string;
  weightSizeGb: number;
  downloadSizeGb: number;
  estimatedInstalledSizeGb: number;
  minRamGb: number;
  minVramGb: number;
  supportedHardware: Array<"cpu" | "cuda" | "directml" | "rocm" | "mps">;
  supportedLanguages: string[];
  supportedOutputFormats: string[];
  quantization: string;
  lifecycleState: ModelLifecycleState;
  runtimeCompatible: boolean;
  healthStatus: "healthy" | "degraded" | "offline" | "uninstalled" | "license_blocked";
  approvalRequiredForDownload: boolean;
  benchmark?: ModelBenchmarkMetrics;
  lastValidatedAt?: string;
};

export const MANAGED_MODEL_REGISTRY: readonly ManagedModelRecord[] = [
  // ── Installed Locally (License-Restricted Dev Evaluation Only) ──────────────
  {
    id: "ollama:qwen2.5:3b",
    officialName: "Qwen/Qwen2.5-3B-Instruct",
    publisher: "Alibaba Qwen Team",
    attributionNotice: "Built with Qwen (Alibaba Cloud) — Qwen Research License (non-commercial).",
    version: "2.5-3B",
    revision: "ollama-tag-357c53fb659c",
    category: "text_generation",
    engineId: "flow-writer",
    officialDownloadSource: "https://ollama.com/library/qwen2.5:3b",
    runtime: "ollama",
    license: "qwen_research_non_commercial",
    commercialAllowed: false,
    commercialRestrictions:
      "Qwen2.5-3B uses the Qwen Research License (research/non-commercial evaluation only). Blocked automatically in Commercial SaaS mode.",
    weightSizeGb: 1.9,
    downloadSizeGb: 1.9,
    estimatedInstalledSizeGb: 2.0,
    minRamGb: 4,
    minVramGb: 0,
    supportedHardware: ["cpu", "cuda"],
    supportedLanguages: ["en", "te", "hi"],
    supportedOutputFormats: ["text/plain", "application/json", "text/markdown"],
    quantization: "Q4_K_M",
    lifecycleState: "license_restricted",
    runtimeCompatible: true,
    healthStatus: "license_blocked",
    approvalRequiredForDownload: false,
    lastValidatedAt: "2026-12-02",
  },
  // ── Recommended Commercial Apache 2.0 / MIT Installation Proposals ─────────
  {
    id: "ollama:qwen2.5:1.5b",
    officialName: "Qwen/Qwen2.5-1.5B-Instruct",
    publisher: "Alibaba Qwen Team",
    attributionNotice: "Qwen2.5-1.5B-Instruct licensed under Apache License 2.0.",
    version: "2.5-1.5B",
    revision: "instruct-q4_K_M",
    category: "text_generation",
    engineId: "flow-writer",
    officialDownloadSource: "https://huggingface.co/Qwen/Qwen2.5-1.5B-Instruct-GGUF",
    runtime: "ollama",
    license: "apache_2_0",
    commercialAllowed: true,
    commercialRestrictions: "Apache 2.0 commercial use permitted with license notice preservation.",
    weightSizeGb: 1.0,
    downloadSizeGb: 1.0,
    estimatedInstalledSizeGb: 1.1,
    minRamGb: 4,
    minVramGb: 0,
    supportedHardware: ["cpu", "cuda"],
    supportedLanguages: ["en", "hi", "te"],
    supportedOutputFormats: ["text/plain", "application/json"],
    quantization: "Q4_K_M",
    lifecycleState: "deferred_native",
    runtimeCompatible: false,
    healthStatus: "offline",
    approvalRequiredForDownload: true,
  },
  {
    id: "ollama:qwen2.5:7b",
    officialName: "Qwen/Qwen2.5-7B-Instruct",
    publisher: "Alibaba Qwen Team",
    attributionNotice: "Qwen2.5-7B-Instruct licensed under Apache License 2.0.",
    version: "2.5-7B",
    revision: "instruct-q4_K_M",
    category: "text_generation",
    engineId: "flow-writer",
    officialDownloadSource: "https://huggingface.co/Qwen/Qwen2.5-7B-Instruct-GGUF",
    runtime: "ollama",
    license: "apache_2_0",
    commercialAllowed: true,
    commercialRestrictions: "Deferred — Future Native Infrastructure. Apache 2.0 commercial use permitted when dedicated worker is provisioned.",
    weightSizeGb: 4.7,
    downloadSizeGb: 4.7,
    estimatedInstalledSizeGb: 5.0,
    minRamGb: 8,
    minVramGb: 6,
    supportedHardware: ["cpu", "cuda"],
    supportedLanguages: ["en", "hi", "te"],
    supportedOutputFormats: ["text/plain", "application/json", "text/markdown"],
    quantization: "Q4_K_M",
    lifecycleState: "deferred_native",
    runtimeCompatible: false,
    healthStatus: "offline",
    approvalRequiredForDownload: true,
  },
  {
    id: "faster-whisper:small",
    officialName: "Systran/faster-whisper-small",
    publisher: "OpenAI Whisper / SYSTRAN",
    attributionNotice: "OpenAI Whisper + CTranslate2 licensed under MIT.",
    version: "small",
    revision: "ct2-int8",
    category: "transcription",
    engineId: "flow-subtitle",
    officialDownloadSource: "https://huggingface.co/Systran/faster-whisper-small",
    runtime: "faster_whisper",
    license: "mit",
    commercialAllowed: true,
    commercialRestrictions: "Deferred — Future Native Infrastructure. MIT License commercial use permitted when remote/local worker is approved.",
    weightSizeGb: 0.48,
    downloadSizeGb: 0.5,
    estimatedInstalledSizeGb: 1.4,
    minRamGb: 4,
    minVramGb: 0,
    supportedHardware: ["cpu", "cuda"],
    supportedLanguages: ["en", "te", "hi"],
    supportedOutputFormats: ["text/vtt", "application/x-subrip", "application/json"],
    quantization: "int8",
    lifecycleState: "deferred_native",
    runtimeCompatible: false,
    healthStatus: "offline",
    approvalRequiredForDownload: true,
  },
  {
    id: "ai4bharat:indic-parler-tts",
    officialName: "ai4bharat/indic-parler-tts",
    publisher: "AI4Bharat (IIT Madras)",
    attributionNotice: "Indic Parler-TTS licensed under Apache License 2.0.",
    version: "1.0",
    revision: "main",
    category: "voiceover_generation",
    engineId: "flow-voice",
    officialDownloadSource: "https://huggingface.co/ai4bharat/indic-parler-tts",
    runtime: "diffusers",
    license: "apache_2_0",
    commercialAllowed: true,
    commercialRestrictions: "Deferred — Future Native Infrastructure. Requires >=8GB VRAM GPU & voice-consent compliance.",
    weightSizeGb: 3.6,
    downloadSizeGb: 3.6,
    estimatedInstalledSizeGb: 6.5,
    minRamGb: 16,
    minVramGb: 8,
    supportedHardware: ["cuda"],
    supportedLanguages: ["te", "hi", "en"],
    supportedOutputFormats: ["audio/wav"],
    quantization: "fp16",
    lifecycleState: "deferred_native",
    runtimeCompatible: false,
    healthStatus: "offline",
    approvalRequiredForDownload: true,
  },
  {
    id: "bfl:flux.1-schnell",
    officialName: "black-forest-labs/FLUX.1-schnell",
    publisher: "Black Forest Labs",
    attributionNotice: "FLUX.1-schnell open weights licensed under Apache License 2.0.",
    version: "1.0-schnell",
    revision: "safetensors",
    category: "image_generation",
    engineId: "flow-image",
    officialDownloadSource: "https://huggingface.co/black-forest-labs/FLUX.1-schnell",
    runtime: "comfyui",
    license: "apache_2_0",
    commercialAllowed: true,
    commercialRestrictions: "Deferred — Future Native Infrastructure. Apache 2.0 commercial weights (requires >=16GB VRAM).",
    weightSizeGb: 23.8,
    downloadSizeGb: 23.8,
    estimatedInstalledSizeGb: 26.0,
    minRamGb: 32,
    minVramGb: 16,
    supportedHardware: ["cuda"],
    supportedLanguages: ["en"],
    supportedOutputFormats: ["image/png", "image/webp"],
    quantization: "fp8 / bf16",
    lifecycleState: "deferred_native",
    runtimeCompatible: false,
    healthStatus: "offline",
    approvalRequiredForDownload: true,
  },
  {
    id: "bfl:flux.1-dev-blocked",
    officialName: "black-forest-labs/FLUX.1-dev",
    publisher: "Black Forest Labs",
    attributionNotice: "FLUX.1-dev Non-Commercial License — NOT allowed for commercial SaaS.",
    version: "1.0-dev",
    revision: "safetensors",
    category: "image_generation",
    engineId: "flow-image",
    officialDownloadSource: "https://huggingface.co/black-forest-labs/FLUX.1-dev",
    runtime: "comfyui",
    license: "flux_dev_non_commercial",
    commercialAllowed: false,
    commercialRestrictions: "Non-commercial weights prohibited for commercial SaaS production.",
    weightSizeGb: 23.8,
    downloadSizeGb: 23.8,
    estimatedInstalledSizeGb: 26.0,
    minRamGb: 32,
    minVramGb: 16,
    supportedHardware: ["cuda"],
    supportedLanguages: ["en"],
    supportedOutputFormats: ["image/png"],
    quantization: "bf16",
    lifecycleState: "license_restricted",
    runtimeCompatible: false,
    healthStatus: "license_blocked",
    approvalRequiredForDownload: true,
  },
  {
    id: "wan-ai:wan2.2-ti2v-5b",
    officialName: "Wan-AI/Wan2.2-TI2V-5B",
    publisher: "Alibaba Wan Team",
    attributionNotice: "Wan 2.2 licensed under Apache License 2.0.",
    version: "2.2-TI2V-5B",
    revision: "safetensors",
    category: "video_generation",
    engineId: "flow-motion",
    officialDownloadSource: "https://huggingface.co/Wan-AI/Wan2.2-TI2V-5B",
    runtime: "comfyui",
    license: "apache_2_0",
    commercialAllowed: true,
    commercialRestrictions: "Deferred — Future Native Infrastructure. Apache 2.0 commercial use permitted; requires >=24GB VRAM remote GPU worker.",
    weightSizeGb: 18.0,
    downloadSizeGb: 18.0,
    estimatedInstalledSizeGb: 22.0,
    minRamGb: 64,
    minVramGb: 24,
    supportedHardware: ["cuda"],
    supportedLanguages: ["en"],
    supportedOutputFormats: ["video/mp4"],
    quantization: "bf16",
    lifecycleState: "deferred_native",
    runtimeCompatible: false,
    healthStatus: "offline",
    approvalRequiredForDownload: true,
  },
  {
    id: "creatorflow:ffmpeg-9-cpu",
    officialName: "FFmpeg 9.0 + libass / libx264",
    publisher: "FFmpeg Project (Gyan Windows build)",
    attributionNotice: "Executed as isolated subprocess via spawn(bin, args); GPL/LGPL binary notices preserved.",
    version: "9.0-full_build",
    revision: "win64-gyan",
    category: "video_rendering",
    engineId: "flow-render",
    officialDownloadSource: "https://www.gyan.dev/ffmpeg/builds/",
    runtime: "ffmpeg_cli",
    license: "gpl_lgpl_subprocess",
    commercialAllowed: true,
    commercialRestrictions: "Subprocess invocation isolated; ship FFmpeg license attribution if redistributing binary.",
    weightSizeGb: 0.14,
    downloadSizeGb: 0.14,
    estimatedInstalledSizeGb: 0.14,
    minRamGb: 1,
    minVramGb: 0,
    supportedHardware: ["cpu"],
    supportedLanguages: ["en", "te", "hi"],
    supportedOutputFormats: ["video/mp4", "audio/wav", "audio/mp3", "audio/aac", "image/png"],
    quantization: "deterministic_cpu",
    lifecycleState: "ready",
    runtimeCompatible: true,
    healthStatus: "healthy",
    approvalRequiredForDownload: false,
    lastValidatedAt: "2026-12-02",
  },
];

export type LicenseComplianceDecision = {
  permitted: boolean;
  reason: string;
  license: ExactModelLicense;
  isNonCommercialEvaluationOnly: boolean;
};

export function checkModelLicensePermission(
  model: ManagedModelRecord,
  context: { commercialSaasMode: boolean; allowNonCommercialDevEval?: boolean },
): LicenseComplianceDecision {
  if (model.commercialAllowed) {
    return {
      permitted: true,
      reason: `${model.officialName} (${model.license}) is permitted for commercial production.`,
      license: model.license,
      isNonCommercialEvaluationOnly: false,
    };
  }
  if (!context.commercialSaasMode && context.allowNonCommercialDevEval) {
    return {
      permitted: true,
      reason: `${model.officialName} allowed ONLY for local non-commercial dev evaluation (${model.license}).`,
      license: model.license,
      isNonCommercialEvaluationOnly: true,
    };
  }
  return {
    permitted: false,
    reason: `Blocked by License Guard: ${model.commercialRestrictions}`,
    license: model.license,
    isNonCommercialEvaluationOnly: true,
  };
}

export function getManagedModelById(id: string): ManagedModelRecord | undefined {
  return MANAGED_MODEL_REGISTRY.find((m) => m.id === id);
}

export function listInstallationProposals(): Array<{
  modelId: string;
  officialName: string;
  source: string;
  license: ExactModelLicense;
  downloadSizeGb: number;
  estimatedDiskGb: number;
  minRamGb: number;
  minVramGb: number;
  runtime: string;
  targetHost: "local_cpu_after_c_cleanup" | "remote_gpu_worker";
  benefit: string;
  estimatedExternalApiCost: string;
}> {
  return MANAGED_MODEL_REGISTRY.filter((m) => m.approvalRequiredForDownload && m.commercialAllowed).map((m) => ({
    modelId: m.id,
    officialName: m.officialName,
    source: m.officialDownloadSource,
    license: m.license,
    downloadSizeGb: m.downloadSizeGb,
    estimatedDiskGb: m.estimatedInstalledSizeGb,
    minRamGb: m.minRamGb,
    minVramGb: m.minVramGb,
    runtime: m.runtime,
    targetHost: m.minVramGb > 0 ? "remote_gpu_worker" : "local_cpu_after_c_cleanup",
    benefit: `${m.engineId} (${m.supportedLanguages.join("/")}) commercial open-weight inference`,
    estimatedExternalApiCost: "INR 0 external API fees; hardware/storage compute cost applies",
  }));
}
