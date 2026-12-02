/**
 * Engine Adapters: Mock Providers + Normalized Error Mapper + External Wrapper Contracts (§7, §10).
 *
 * - Default Phase 03 tests execute `MockEngineAdapter` (`0` spend, deterministic output).
 * - Preserves existing external integrations (`src/lib/ai-provider.ts` & `src/lib/fal.server.ts`)
 *   without initiating real billable API requests unless explicitly enabled & configured.
 */
import type {
  AvailabilityCheckResult,
  CapabilityRequest,
  CommonEngineAdapter,
  EngineCostQuote,
  EngineJobStatusResult,
  EngineJobSubmission,
  EngineMetadata,
  EngineOutputPayload,
  EngineUsageRecord,
  InputValidationResult,
  NormalizedEngineError,
} from "./contracts";
import { estimateProductionCost } from "./cost-estimator";

export function normalizeProviderError(err: unknown, provider?: string): NormalizedEngineError {
  if (err && typeof err === "object" && "code" in err && "retryable" in err) {
    return err as NormalizedEngineError;
  }
  const msg = err instanceof Error ? err.message : String(err ?? "Unknown engine error");
  const lower = msg.toLowerCase();

  if (lower.includes("429") || lower.includes("rate limit")) {
    return { code: "rate_limited", message: msg, retryable: true, provider, rawStatus: 429 };
  }
  if (lower.includes("timeout") || lower.includes("timed out") || lower.includes("aborted")) {
    return {
      code: "timeout",
      message: msg,
      retryable: false,
      uncertainCompletion: true,
      provider,
    };
  }
  if (lower.includes("uncertain")) {
    return {
      code: "uncertain_completion",
      message: msg,
      retryable: false,
      uncertainCompletion: true,
      provider,
    };
  }
  if (lower.includes("not configured") || lower.includes("missing fal_key") || lower.includes("openrouter_api_key")) {
    return { code: "provider_not_configured", message: msg, retryable: false, provider };
  }
  if (lower.includes("insufficient_credits") || lower.includes("insufficient credits")) {
    return { code: "insufficient_credits", message: msg, retryable: false, provider };
  }
  if (lower.includes("cancel")) {
    return { code: "cancelled", message: msg, retryable: false, provider };
  }
  return { code: "provider_error", message: msg.slice(0, 400), retryable: true, provider };
}

type StoredMockJob = {
  submission: EngineJobSubmission;
  request: CapabilityRequest;
  simulation?: "fail" | "uncertain";
  cancelled: boolean;
  output?: EngineOutputPayload;
};

/**
 * Safe deterministic Mock Engine Adapter implementing the full `CommonEngineAdapter` contract.
 * Used during development and automated Phase 03 testing (`INR 0` spend).
 */
export class MockEngineAdapter implements CommonEngineAdapter<CapabilityRequest> {
  readonly metadata: EngineMetadata;
  private jobs = new Map<string, StoredMockJob>();

  constructor(metadata: EngineMetadata) {
    this.metadata = metadata;
  }

  discoverCapabilities() {
    return [...this.metadata.supportedCapabilities];
  }

  validateInput(input: CapabilityRequest): InputValidationResult {
    const errors: string[] = [];
    if (input.kind === "text") {
      if (!input.prompt || input.prompt.trim().length < 2) errors.push("Prompt must be at least 2 characters.");
    } else if (input.kind === "image" || input.kind === "video") {
      if (!input.prompt || input.prompt.trim().length < 2) errors.push("Prompt must be at least 2 characters.");
      if (input.kind === "video" && (input.durationSec <= 0 || input.durationSec > (this.metadata.maxDurationSec ?? 60))) {
        errors.push(`Duration must be between 1s and ${this.metadata.maxDurationSec ?? 60}s.`);
      }
    } else if (input.kind === "audio") {
      if (!input.text || input.text.trim().length === 0) errors.push("Audio script text cannot be empty.");
    } else if (input.kind === "render") {
      if (!input.outputPath || input.inputs.length === 0) errors.push("Render requires inputs and outputPath.");
    }
    return { valid: errors.length === 0, errors };
  }

  checkAvailability(ctx: {
    envPresent: Record<string, boolean>;
    hasNvidiaGpu: boolean;
    availableVramGb: number;
    hasFfmpeg: boolean;
    allowMockFallback?: boolean;
  }): AvailabilityCheckResult {
    if (this.metadata.implementationStatus === "mock_only" || ctx.allowMockFallback) {
      return { available: true, status: "available" };
    }
    return {
      available: false,
      status: "unavailable",
      reason: "Mock adapter is inactive because allowMockFallback is disabled.",
    };
  }

  estimateCost(input: CapabilityRequest): EngineCostQuote {
    const quote = estimateProductionCost({
      modelId: this.metadata.model,
      productionMode: "native",
      durationSec: input.kind === "video" || input.kind === "render" ? input.durationSec : undefined,
      isDraftOnly: this.metadata.implementationStatus === "mock_only",
    });
    return {
      pricingKnown: quote.pricingStatus === "known",
      estimatedProviderUsd: quote.estimatedProviderUsd,
      estimatedComputeUsd: quote.estimatedComputeUsd,
      estimatedCredits: quote.userCreditCost,
      billingUnit: quote.billingUnit,
      reason: quote.reason,
    };
  }

  async submitJob(
    input: CapabilityRequest,
    opts: { idempotencyKey: string; simulation?: "fail" | "uncertain" },
  ): Promise<EngineJobSubmission> {
    const v = this.validateInput(input);
    if (!v.valid) {
      throw normalizeProviderError(new Error(`invalid_input: ${v.errors.join("; ")}`), this.metadata.provider);
    }

    const existing = [...this.jobs.values()].find(
      (j) => j.submission.providerJobId === `mock:${opts.idempotencyKey}`,
    );
    if (existing) return existing.submission;

    const jobId = `engjob_${crypto.randomUUID()}`;
    const submission: EngineJobSubmission = {
      jobId,
      engineId: this.metadata.id,
      providerJobId: `mock:${opts.idempotencyKey}`,
      status: "queued",
      submittedAt: new Date().toISOString(),
    };

    this.jobs.set(jobId, {
      submission,
      request: input,
      simulation: opts.simulation,
      cancelled: false,
    });
    return submission;
  }

  async getJobStatus(jobId: string): Promise<EngineJobStatusResult> {
    const rec = this.jobs.get(jobId);
    if (!rec) {
      return {
        jobId,
        status: "failed",
        progress: null,
        error: { code: "invalid_input", message: "Job not found", retryable: false },
      };
    }
    if (rec.cancelled) {
      return { jobId, status: "cancelled", progress: null, stageLabel: "Cancelled" };
    }
    if (rec.simulation === "fail") {
      return {
        jobId,
        status: "failed",
        progress: null,
        stageLabel: "Simulated failure",
        error: { code: "provider_error", message: "Simulated transient mock engine failure", retryable: true, provider: this.metadata.provider },
      };
    }
    if (rec.simulation === "uncertain") {
      return {
        jobId,
        status: "failed",
        progress: null,
        stageLabel: "Timeout with uncertain completion",
        error: {
          code: "uncertain_completion",
          message: "Provider request timed out; completion uncertain (auto-retry blocked to protect credits).",
          retryable: false,
          uncertainCompletion: true,
          provider: this.metadata.provider,
        },
      };
    }

    return {
      jobId,
      status: "completed",
      progress: null, // Truthful: mock step completes in-process; avoid fabricated intermediate %
      stageLabel: "Completed (Mock)",
    };
  }

  async getJobOutput(jobId: string): Promise<EngineOutputPayload> {
    const rec = this.jobs.get(jobId);
    if (!rec) throw normalizeProviderError(new Error("Job not found"), this.metadata.provider);
    if (rec.cancelled) throw normalizeProviderError(new Error("Job was cancelled"), this.metadata.provider);
    if (rec.simulation === "fail") {
      throw {
        code: "provider_error",
        message: "Simulated transient mock engine failure",
        retryable: true,
        provider: this.metadata.provider,
      } satisfies NormalizedEngineError;
    }
    if (rec.simulation === "uncertain") {
      throw {
        code: "uncertain_completion",
        message: "Uncertain external completion; manual verification required before retry.",
        retryable: false,
        uncertainCompletion: true,
        provider: this.metadata.provider,
      } satisfies NormalizedEngineError;
    }

    const req = rec.request;
    if (req.kind === "text") {
      return {
        kind: "text",
        text: `[MOCK ${this.metadata.name} · ${req.language.toUpperCase()}] ${req.prompt.slice(0, 140)}`,
        structuredJson: {
          engineId: this.metadata.id,
          language: req.language,
          mockNotice: "Offline mock response — zero paid AI API calls executed.",
        },
        mimeType: "application/json",
        byteSize: 256,
        isMock: true,
      };
    }
    if (req.kind === "image") {
      return {
        kind: "image",
        assetPaths: [`renders/mock/${jobId}.png`],
        mimeType: "image/png",
        byteSize: 4096,
        width: req.width ?? 1024,
        height: req.height ?? 1024,
        isMock: true,
      };
    }
    if (req.kind === "audio") {
      return {
        kind: "audio",
        assetPaths: [`renders/mock/${jobId}.mp3`],
        mimeType: "audio/mpeg",
        byteSize: 8192,
        durationSec: req.durationSec ?? 12,
        isMock: true,
      };
    }
    return {
      kind: req.kind,
      assetPaths: [`renders/mock/${jobId}.mp4`],
      mimeType: "video/mp4",
      byteSize: 16384,
      width: 1280,
      height: 720,
      durationSec: req.kind === "video" || req.kind === "render" ? (req.durationSec ?? 5) : 5,
      isMock: true,
    };
  }

  async cancelJob(jobId: string): Promise<{ cancelled: boolean; reason?: string }> {
    const rec = this.jobs.get(jobId);
    if (!rec) return { cancelled: false, reason: "Job not found" };
    rec.cancelled = true;
    rec.submission.status = "cancelled";
    return { cancelled: true };
  }

  normalizeError(err: unknown): NormalizedEngineError {
    return normalizeProviderError(err, this.metadata.provider);
  }

  recordUsage(_jobId: string, actualUnits: number, creditsSettled: number): EngineUsageRecord {
    return {
      engineId: this.metadata.id,
      provider: this.metadata.provider,
      model: this.metadata.model,
      billingUnit: "flat_action",
      unitsConsumed: actualUnits,
      actualProviderUsd: 0,
      actualComputeUsd: 0,
      creditsSettled,
      recordedAt: new Date().toISOString(),
      isMock: true,
    };
  }
}
