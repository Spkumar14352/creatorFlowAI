/**
 * Phase 03 Core Production Engine & Workflow Contracts.
 *
 * Client-safe types and capability-specific interfaces (no secrets or server
 * imports). Preserves separation between ProductionMode (how engines are
 * sourced/paid) and QualityStrategy (Economy vs Hybrid Pro vs Full Cinematic).
 */

export type ProductionMode = "native" | "smart_hybrid" | "premium_api";

export type QualityStrategy = "economy" | "hybrid_pro" | "full_cinematic";

export type SubscriptionTier = "free" | "starter" | "creator" | "pro";

export type EngineCategory =
  | "text_generation"
  | "research"
  | "scriptwriting"
  | "image_generation"
  | "image_editing"
  | "video_generation"
  | "character_consistency"
  | "voiceover_generation"
  | "audio_processing"
  | "music_sfx"
  | "transcription"
  | "subtitle_generation"
  | "translation"
  | "video_editing"
  | "video_rendering"
  | "thumbnail_composition"
  | "carousel_composition"
  | "workflow_automation"
  | "publishing";

export type EngineAvailabilityStatus =
  | "available"
  | "degraded"
  | "unavailable"
  | "requires_configuration"
  | "requires_hardware";

export type EngineImplementationStatus =
  | "available"
  | "existing_unverified"
  | "adapter_implemented"
  | "mock_only"
  | "requires_configuration"
  | "requires_hardware"
  | "planned"
  | "disabled";

export type CommercialLicensingStatus =
  | "apache_2_0"
  | "mit"
  | "bsd_3"
  | "gpl_lgpl_binary"
  | "open_weights_commercial_ok"
  | "open_weights_non_commercial_restricted"
  | "commercial_api_terms"
  | "internal_proprietary"
  | "unverified";

export type BillingUnit =
  | "input_tokens"
  | "output_tokens"
  | "image"
  | "video_second"
  | "audio_char"
  | "audio_second"
  | "gpu_second"
  | "cpu_second"
  | "storage_mb"
  | "transfer_mb"
  | "render_job"
  | "flat_action"
  | "unknown";

export type HardwareRequirements = {
  requiresGpu: boolean;
  minVramGb: number;
  minRamGb: number;
  cpuOnlySupported: boolean;
  requiresFfmpeg?: boolean;
  notes?: string;
};

export type EngineMetadata = {
  id: string;
  name: string;
  category: EngineCategory;
  provider: string;
  model: string;
  modelVersion: string;
  supportedCapabilities: EngineCategory[];
  supportedLanguages: string[];
  inputFormats: string[];
  outputFormats: string[];
  maxResolution?: string;
  maxDurationSec?: number;
  resourceRequirements: HardwareRequirements;
  supportsCostEstimation: boolean;
  supportsCancellation: boolean;
  supportsRetry: boolean;
  availabilityStatus: EngineAvailabilityStatus;
  implementationStatus: EngineImplementationStatus;
  licensingStatus: CommercialLicensingStatus;
  isExternalPaidApi: boolean;
  isNativeEngine: boolean;
  envKeysRequired: string[];
  minTier: SubscriptionTier;
  notes?: string;
};

export type AvailabilityCheckResult = {
  available: boolean;
  status: EngineAvailabilityStatus;
  reason?: string;
  missingEnvKeys?: string[];
  hardwareGap?: string;
};

export type InputValidationResult = {
  valid: boolean;
  errors: string[];
};

export type EngineCostQuote = {
  pricingKnown: boolean;
  estimatedProviderUsd: number | null;
  estimatedComputeUsd: number | null;
  estimatedCredits: number | null;
  billingUnit: BillingUnit;
  reason?: string;
};

export type NormalizedEngineErrorCode =
  | "invalid_input"
  | "provider_not_configured"
  | "hardware_insufficient"
  | "unauthorized_fallback"
  | "subscription_restricted"
  | "budget_exceeded"
  | "insufficient_credits"
  | "rate_limited"
  | "timeout"
  | "cancelled"
  | "uncertain_completion"
  | "provider_error"
  | "output_invalid";

export type NormalizedEngineError = {
  code: NormalizedEngineErrorCode;
  message: string;
  retryable: boolean;
  uncertainCompletion?: boolean;
  provider?: string;
  rawStatus?: number;
};

export type TextEngineRequest = {
  kind: "text";
  prompt: string;
  systemPrompt?: string;
  language: string;
  maxTokens?: number;
  temperature?: number;
  jsonMode?: boolean;
};

export type ImageEngineRequest = {
  kind: "image";
  prompt: string;
  aspectRatio: "16:9" | "9:16" | "1:1" | "4:5";
  width?: number;
  height?: number;
  count?: number;
  referenceImageUrls?: string[];
  operation?: "generate" | "edit" | "upscale" | "bg_remove" | "inpaint";
};

export type VideoEngineRequest = {
  kind: "video";
  prompt: string;
  durationSec: number;
  aspectRatio: "16:9" | "9:16" | "1:1";
  resolution?: "720p" | "1080p";
  referenceImageUrl?: string;
};

export type AudioEngineRequest = {
  kind: "audio";
  text: string;
  language: string;
  voiceId?: string;
  speed?: number;
  operation?: "tts" | "stt" | "mix" | "normalize";
  durationSec?: number;
};

export type RenderEngineRequest = {
  kind: "render";
  projectId?: string;
  width: number;
  height: number;
  fps?: number;
  durationSec?: number;
  inputs: Array<{ type: "image" | "video" | "audio" | "subtitle"; path: string }>;
  outputPath: string;
  codec?: "h264" | "h265";
};

export type CapabilityRequest =
  | TextEngineRequest
  | ImageEngineRequest
  | VideoEngineRequest
  | AudioEngineRequest
  | RenderEngineRequest;

export type EngineJobSubmission = {
  jobId: string;
  engineId: string;
  providerJobId: string | null;
  status: "queued" | "running" | "completed" | "failed" | "cancelled";
  submittedAt: string;
};

export type EngineJobStatusResult = {
  jobId: string;
  status: "queued" | "running" | "completed" | "failed" | "cancelled";
  progress: number | null; // null = indeterminate; never fabricate percentages
  stageLabel?: string;
  error?: NormalizedEngineError;
};

export type EngineOutputPayload = {
  kind: CapabilityRequest["kind"];
  text?: string;
  structuredJson?: Record<string, unknown>;
  assetPaths?: string[];
  mimeType?: string;
  byteSize?: number;
  width?: number;
  height?: number;
  durationSec?: number;
  metadata?: Record<string, unknown>;
  isMock: boolean;
};

export type EngineUsageRecord = {
  engineId: string;
  provider: string;
  model: string;
  billingUnit: BillingUnit;
  unitsConsumed: number;
  actualProviderUsd: number | null;
  actualComputeUsd: number | null;
  creditsSettled: number;
  recordedAt: string;
  isMock: boolean;
};

export interface CommonEngineAdapter<TReq extends CapabilityRequest = CapabilityRequest> {
  readonly metadata: EngineMetadata;
  discoverCapabilities(): EngineCategory[];
  validateInput(input: TReq): InputValidationResult;
  checkAvailability(ctx: {
    envPresent: Record<string, boolean>;
    hasNvidiaGpu: boolean;
    availableVramGb: number;
    hasFfmpeg: boolean;
    allowMockFallback?: boolean;
  }): AvailabilityCheckResult;
  estimateCost(input: TReq): EngineCostQuote;
  submitJob(input: TReq, opts: { idempotencyKey: string; simulation?: "fail" | "uncertain" }): Promise<EngineJobSubmission>;
  getJobStatus(jobId: string): Promise<EngineJobStatusResult>;
  getJobOutput(jobId: string): Promise<EngineOutputPayload>;
  cancelJob(jobId: string): Promise<{ cancelled: boolean; reason?: string }>;
  normalizeError(err: unknown): NormalizedEngineError;
  recordUsage(jobId: string, actualUnits: number, creditsSettled: number): EngineUsageRecord;
}
