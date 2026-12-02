/**
 * FlowRender Native FFmpeg/FFprobe Engine & Proof of Concept (§20, §22).
 *
 * Security & reliability rules:
 *  - Server-only (`*.server.ts`). Never imported by browser bundles.
 *  - Uses `spawn(bin, args)` with strict argument arrays — zero shell interpolation.
 *  - Validates rendered outputs via FFprobe (`-print_format json -show_format -show_streams`)
 *    and `validateMediaAssetCandidate` before returning success.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { stat } from "node:fs/promises";
import { resolve } from "node:path";
import type {
  AvailabilityCheckResult,
  CommonEngineAdapter,
  EngineCostQuote,
  EngineJobStatusResult,
  EngineJobSubmission,
  EngineOutputPayload,
  EngineUsageRecord,
  InputValidationResult,
  NormalizedEngineError,
  RenderEngineRequest,
} from "./contracts";
import { getEngineById } from "./engine-registry";
import { estimateProductionCost } from "./cost-estimator";
import { validateMediaAssetCandidate } from "./media-assets";
import { normalizeProviderError } from "./adapters";

export type ProbeResult = {
  formatName: string;
  durationSec: number;
  byteSize: number;
  videoCodec: string | null;
  width: number;
  height: number;
  audioCodec: string | null;
};

async function runBinary(bin: string, args: string[], timeoutMs: number): Promise<{ stdout: string; stderr: string }> {
  return new Promise((resolvePromise, reject) => {
    const child = spawn(bin, args, { stdio: ["ignore", "pipe", "pipe"], shell: false });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d: Buffer) => {
      stdout += d.toString();
    });
    child.stderr.on("data", (d: Buffer) => {
      stderr = (stderr + d.toString()).slice(-8000);
    });
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      reject(new Error(`Binary timeout after ${timeoutMs}ms: ${bin}`));
    }, timeoutMs);
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolvePromise({ stdout, stderr });
      else reject(new Error(`${bin} exited with code ${code}: ${stderr.split("\n").slice(-5).join(" ")}`));
    });
  });
}

export async function resolveFfmpegBin(): Promise<string> {
  if (process.env.FFMPEG_PATH && existsSync(process.env.FFMPEG_PATH)) {
    return process.env.FFMPEG_PATH;
  }
  try {
    const mod = (await import("ffmpeg-static")) as unknown as { default?: string | null } | string;
    const p = typeof mod === "string" ? mod : mod.default;
    if (p && existsSync(p)) return p;
  } catch {
    /* fallback to PATH */
  }
  return process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg";
}

export function resolveFfprobeBin(): string {
  if (process.env.FFPROBE_PATH && existsSync(process.env.FFPROBE_PATH)) {
    return process.env.FFPROBE_PATH;
  }
  return process.platform === "win32" ? "ffprobe.exe" : "ffprobe";
}

export async function probeMediaFile(filePath: string): Promise<ProbeResult> {
  const safePath = resolve(filePath);
  if (!existsSync(safePath)) {
    throw new Error(`Media file does not exist: ${safePath}`);
  }
  const ffprobeBin = resolveFfprobeBin();
  const { stdout } = await runBinary(
    ffprobeBin,
    ["-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", safePath],
    30_000,
  );
  const parsed = JSON.parse(stdout) as {
    format?: { format_name?: string; duration?: string; size?: string };
    streams?: Array<{ codec_type?: string; codec_name?: string; width?: number; height?: number }>;
  };
  const vStream = parsed.streams?.find((s) => s.codec_type === "video");
  const aStream = parsed.streams?.find((s) => s.codec_type === "audio");
  const st = await stat(safePath);

  return {
    formatName: parsed.format?.format_name ?? "unknown",
    durationSec: Number(parsed.format?.duration ?? 0),
    byteSize: st.size,
    videoCodec: vStream?.codec_name ?? null,
    width: vStream?.width ?? 0,
    height: vStream?.height ?? 0,
    audioCodec: aStream?.codec_name ?? null,
  };
}

/**
 * Generates local safe synthetic sample inputs (1 PNG still + 1 WAV tone)
 * inside `dir` for offline PoC verification without external/copyrighted downloads.
 */
export async function createLocalSampleAssets(
  ffmpegBin: string,
  imagePath: string,
  audioPath: string,
  width = 640,
  height = 360,
  durationSec = 2,
): Promise<void> {
  await runBinary(
    ffmpegBin,
    [
      "-hide_banner", "-loglevel", "error", "-y",
      "-f", "lavfi", "-i", `color=c=#7C3AED:s=${width}x${height}:d=1`,
      "-frames:v", "1",
      resolve(imagePath),
    ],
    30_000,
  );
  await runBinary(
    ffmpegBin,
    [
      "-hide_banner", "-loglevel", "error", "-y",
      "-f", "lavfi", "-i", `sine=frequency=440:duration=${durationSec}`,
      "-c:a", "pcm_s16le", "-ar", "44100", "-ac", "2",
      resolve(audioPath),
    ],
    30_000,
  );
}

export async function renderTimelineComposition(req: RenderEngineRequest): Promise<{
  outputPath: string;
  probe: ProbeResult;
}> {
  const imageOrVideo = req.inputs.find((i) => i.type === "image" || i.type === "video");
  const audio = req.inputs.find((i) => i.type === "audio");
  if (!imageOrVideo) {
    throw new Error("invalid_input: FlowRender requires at least one image or video input");
  }
  const ffmpegBin = await resolveFfmpegBin();
  const outPath = resolve(req.outputPath);
  const fps = req.fps ?? 24;
  const durationSec = Math.max(1, Math.min(300, req.durationSec ?? 2));
  const scalePad = `scale=${req.width}:${req.height}:force_original_aspect_ratio=decrease,pad=${req.width}:${req.height}:(ow-iw)/2:(oh-ih)/2:color=black,fps=${fps},format=yuv420p`;

  const args: string[] = ["-hide_banner", "-loglevel", "error", "-y"];
  if (imageOrVideo.type === "image") {
    args.push("-loop", "1", "-t", String(durationSec), "-i", resolve(imageOrVideo.path));
  } else {
    args.push("-t", String(durationSec), "-i", resolve(imageOrVideo.path));
  }

  if (audio) {
    args.push("-t", String(durationSec), "-i", resolve(audio.path));
  } else {
    args.push("-f", "lavfi", "-t", String(durationSec), "-i", "anullsrc=channel_layout=stereo:sample_rate=44100");
  }

  args.push(
    "-vf", scalePad,
    "-c:v", "libx264", "-preset", "veryfast", "-crf", "24", "-pix_fmt", "yuv420p",
    "-c:a", "aac", "-b:a", "128k", "-ar", "44100",
    "-shortest", "-movflags", "+faststart",
    outPath,
  );

  await runBinary(ffmpegBin, args, 120_000);
  const probe = await probeMediaFile(outPath);

  const assetCheck = validateMediaAssetCandidate({
    assetType: "final_render",
    mimeType: "video/mp4",
    byteSize: probe.byteSize,
    storagePath: outPath,
    width: probe.width,
    height: probe.height,
    durationSec: probe.durationSec,
  });
  if (!assetCheck.valid) {
    throw new Error(`output_invalid: ${assetCheck.errors.join("; ")}`);
  }

  return { outputPath: outPath, probe };
}

type StoredRenderJob = {
  submission: EngineJobSubmission;
  output?: EngineOutputPayload;
  error?: NormalizedEngineError;
  cancelled: boolean;
};

export class FlowRenderEngineAdapter implements CommonEngineAdapter<RenderEngineRequest> {
  readonly metadata = getEngineById("flow-render")!;
  private jobs = new Map<string, StoredRenderJob>();

  discoverCapabilities() {
    return [...this.metadata.supportedCapabilities];
  }

  validateInput(input: RenderEngineRequest): InputValidationResult {
    const errors: string[] = [];
    if (input.kind !== "render") errors.push("Expected render request.");
    if (input.width <= 0 || input.height <= 0) errors.push("Width and height must be positive.");
    if (input.inputs.length === 0) errors.push("At least one visual asset input is required.");
    for (const item of input.inputs) {
      if (!existsSync(resolve(item.path))) errors.push(`Input asset missing: ${item.path}`);
    }
    if (!input.outputPath) errors.push("Output path is required.");
    return { valid: errors.length === 0, errors };
  }

  checkAvailability(ctx: { hasFfmpeg: boolean }): AvailabilityCheckResult {
    return ctx.hasFfmpeg
      ? { available: true, status: "available" }
      : { available: false, status: "requires_configuration", reason: "FFmpeg binary unavailable." };
  }

  estimateCost(input: RenderEngineRequest): EngineCostQuote {
    const quote = estimateProductionCost({
      modelId: "flowrender-ffmpeg-cpu",
      productionMode: "native",
      durationSec: input.durationSec ?? 2,
    });
    return {
      pricingKnown: quote.pricingStatus === "known",
      estimatedProviderUsd: quote.estimatedProviderUsd,
      estimatedComputeUsd: quote.estimatedComputeUsd,
      estimatedCredits: quote.userCreditCost,
      billingUnit: quote.billingUnit,
    };
  }

  async submitJob(
    input: RenderEngineRequest,
    opts: { idempotencyKey: string },
  ): Promise<EngineJobSubmission> {
    const validation = this.validateInput(input);
    if (!validation.valid) {
      throw normalizeProviderError(new Error(`invalid_input: ${validation.errors.join("; ")}`), this.metadata.provider);
    }

    const jobId = `flowrender_${crypto.randomUUID()}`;
    const submission: EngineJobSubmission = {
      jobId,
      engineId: this.metadata.id,
      providerJobId: `local:${opts.idempotencyKey}`,
      status: "running",
      submittedAt: new Date().toISOString(),
    };
    const record: StoredRenderJob = { submission, cancelled: false };
    this.jobs.set(jobId, record);

    try {
      const rendered = await renderTimelineComposition(input);
      record.submission.status = "completed";
      record.output = {
        kind: "render",
        assetPaths: [rendered.outputPath],
        mimeType: "video/mp4",
        byteSize: rendered.probe.byteSize,
        width: rendered.probe.width,
        height: rendered.probe.height,
        durationSec: rendered.probe.durationSec,
        metadata: {
          videoCodec: rendered.probe.videoCodec,
          audioCodec: rendered.probe.audioCodec,
          formatName: rendered.probe.formatName,
        },
        isMock: false,
      };
    } catch (err) {
      record.submission.status = "failed";
      record.error = this.normalizeError(err);
    }

    return { ...record.submission };
  }

  async getJobStatus(jobId: string): Promise<EngineJobStatusResult> {
    const rec = this.jobs.get(jobId);
    if (!rec) {
      return { jobId, status: "failed", progress: null, error: { code: "invalid_input", message: "Render job not found", retryable: false } };
    }
    return {
      jobId,
      status: rec.submission.status,
      progress: rec.submission.status === "completed" ? 100 : null,
      stageLabel: rec.submission.status === "completed" ? "FFprobe Validated" : "FFmpeg Error",
      error: rec.error,
    };
  }

  async getJobOutput(jobId: string): Promise<EngineOutputPayload> {
    const rec = this.jobs.get(jobId);
    if (!rec || !rec.output) {
      throw rec?.error ?? { code: "output_invalid", message: "No validated render output", retryable: false };
    }
    return rec.output;
  }

  async cancelJob(jobId: string): Promise<{ cancelled: boolean; reason?: string }> {
    const rec = this.jobs.get(jobId);
    if (!rec) return { cancelled: false, reason: "Job not found" };
    if (rec.submission.status === "completed") return { cancelled: false, reason: "Already completed" };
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
      billingUnit: "render_job",
      unitsConsumed: actualUnits,
      actualProviderUsd: 0,
      actualComputeUsd: 0.005,
      creditsSettled,
      recordedAt: new Date().toISOString(),
      isMock: false,
    };
  }
}
