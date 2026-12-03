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
import { mkdir, stat, writeFile, rm } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { tmpdir } from "node:os";
import type { FlowRenderSpec } from "./flow-editor";
import { mixAndExportAudio } from "./flow-audio.server";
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

function escapeFfmpegFilterPath(rawPath: string): string {
  // Windows path escaping for FFmpeg libass filter option (`ass='C\:/path/sub.ass'`)
  return resolve(rawPath).replace(/\\/g, "/").replace(/:/g, "\\:");
}

function buildOverlayAssContent(
  overlays: FlowRenderSpec["overlays"],
  width: number,
  height: number,
  language: FlowRenderSpec["language"],
): string {
  const fontFamily =
    language === "te" ? "Noto Sans Telugu" : language === "hi" ? "Noto Sans Devanagari" : "Noto Sans";
  const fmt = (sec: number) => {
    const ms = Math.max(0, Math.round(sec * 1000));
    const h = Math.floor(ms / 3_600_000);
    const m = Math.floor((ms % 3_600_000) / 60_000);
    const s = Math.floor((ms % 60_000) / 1000);
    const cs = Math.floor((ms % 1000) / 10);
    return `${h}:${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}.${String(cs).padStart(2, "0")}`;
  };
  const header = [
    "[Script Info]",
    "ScriptType: v4.00+",
    `PlayResX: ${width}`,
    `PlayResY: ${height}`,
    "WrapStyle: 0",
    "ScaledBorderAndShadow: yes",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: Brand,${fontFamily},26,&H00FFFFFF,&H00FFFFFF,&H00140D0B,&H80000000,-1,0,0,0,100,100,0,0,3,2,0,8,24,24,22,1`,
    `Style: Watermark,${fontFamily},22,&H88FFFFFF,&H88FFFFFF,&H880B0D14,&H00000000,0,0,0,0,100,100,0,0,1,1,0,9,24,24,22,1`,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];
  const lines = overlays.map((ov) => {
    const styleName = ov.isWatermark ? "Watermark" : "Brand";
    const px = Math.round((ov.xPct / 100) * width);
    const py = Math.round((ov.yPct / 100) * height);
    const safeText = ov.text.replace(/\r?\n/g, "\\N");
    return `Dialogue: 1,${fmt(ov.startSec)},${fmt(ov.endSec)},${styleName},,0,0,0,,{\\pos(${px},${py})}${safeText}`;
  });
  return [...header, ...lines].join("\n").concat("\n");
}

/**
 * Full Phase 05 multi-scene / multi-track FFmpeg composition renderer.
 * Supports:
 *  - Multi-scene image/video inputs with `xfade` / `fade` transitions
 *  - Clean H.264/YUV420P scaling/padding to 16:9 / 9:16 / 1:1 / 4:5 (480p / 720p / 1080p)
 *  - Overlay / watermark & ASS subtitle burn-in (EN / TE / HI UTF-8 safe)
 *  - Multi-track mixed audio with BGM ducking (or silent master mode when `isRawVisualMaster`)
 *  - Mandatory FFprobe validation before returning
 */
export async function renderFlowEditorComposition(input: {
  spec: FlowRenderSpec;
  outputPath: string;
  subtitleAssPath?: string;
}): Promise<{ outputPath: string; probe: ProbeResult }> {
  const { spec } = input;
  if (spec.scenes.length === 0) {
    throw new Error("invalid_input: FlowEditor composition requires at least one visual scene.");
  }
  for (const sc of spec.scenes) {
    if (!existsSync(resolve(sc.sourcePath))) {
      throw new Error(`Visual asset missing: ${sc.sourcePath}`);
    }
  }

  const outPath = resolve(input.outputPath);
  await mkdir(dirname(outPath), { recursive: true });
  const ffmpegBin = await resolveFfmpegBin();
  const tempWorkDir = join(tmpdir(), `cf_render_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  await mkdir(tempWorkDir, { recursive: true });

  try {
    // Stage 1: Mix multi-track audio cleanly if audio clips exist (and not raw visual master)
    let mixedAudioPath: string | null = null;
    if (!spec.isRawVisualMaster && spec.audioClips.length > 0) {
      mixedAudioPath = join(tempWorkDir, "mixed_audio.wav");
      await mixAndExportAudio({
        clips: spec.audioClips.map((a) => ({
          id: a.clipId,
          kind: a.trackKind,
          path: a.sourcePath,
          startSec: a.startSec,
          trimStartSec: a.trimStartSec,
          durationSec: a.durationSec,
          volume: a.volume,
          fadeInSec: a.fadeInSec,
          fadeOutSec: a.fadeOutSec,
          duckUnderSpeech: a.duckUnderSpeech,
        })),
        outputPath: mixedAudioPath,
        format: "wav",
        totalDurationSec: spec.totalDurationSec,
        normalizeLoudness: true,
        targetLufs: -16,
      });
    }

    // Stage 2: Write temporary ASS overlay file for watermark/brand text if present
    let overlayAssPath: string | null = null;
    if (spec.overlays.length > 0) {
      overlayAssPath = join(tempWorkDir, "overlays.ass");
      await writeFile(
        overlayAssPath,
        buildOverlayAssContent(spec.overlays, spec.width, spec.height, spec.language),
        "utf8",
      );
    }

    // Stage 3: Build visual filter_complex across all scenes (scale, fps, optional xfade)
    const args: string[] = ["-hide_banner", "-loglevel", "error", "-y"];
    const filters: string[] = [];

    spec.scenes.forEach((sc, idx) => {
      if (sc.sourceKind === "image") {
        args.push("-loop", "1", "-t", sc.durationSec.toFixed(3), "-i", resolve(sc.sourcePath));
      } else {
        if (sc.trimStartSec > 0) args.push("-ss", sc.trimStartSec.toFixed(3));
        args.push("-t", sc.durationSec.toFixed(3), "-i", resolve(sc.sourcePath));
      }

      const speedFactor = sc.transform.speed && sc.transform.speed !== 1 ? `,setpts=${(1 / sc.transform.speed).toFixed(3)}*PTS` : "";
      filters.push(
        `[${idx}:v]scale=${spec.width}:${spec.height}:force_original_aspect_ratio=decrease,` +
          `pad=${spec.width}:${spec.height}:(ow-iw)/2:(oh-ih)/2:color=#0B0D14,` +
          `fps=${spec.fps},setsar=1,format=yuv420p${speedFactor}[v${idx}]`,
      );
    });

    let currentVideoLabel = "[v0]";
    let timelineCursorSec = spec.scenes[0].durationSec;
    for (let i = 1; i < spec.scenes.length; i++) {
      const prevScene = spec.scenes[i - 1];
      const nextScene = spec.scenes[i];
      const transDur =
        prevScene.transitionOut.type === "cross_dissolve" || prevScene.transitionOut.type === "fade_out"
          ? Math.min(0.6, Math.max(0.25, prevScene.transitionOut.durationSec || 0.4), prevScene.durationSec * 0.4, nextScene.durationSec * 0.4)
          : 0;
      const outLabel = i === spec.scenes.length - 1 ? "[vseq]" : `[vx${i}]`;

      if (transDur > 0.05) {
        const offset = Math.max(0.05, timelineCursorSec - transDur);
        filters.push(
          `${currentVideoLabel}[v${i}]xfade=transition=fade:duration=${transDur.toFixed(3)}:offset=${offset.toFixed(3)}${outLabel}`,
        );
        timelineCursorSec = offset + nextScene.durationSec;
      } else {
        filters.push(`${currentVideoLabel}[v${i}]concat=n=2:v=1:a=0${outLabel}`);
        timelineCursorSec += nextScene.durationSec;
      }
      currentVideoLabel = outLabel;
    }

    if (spec.scenes.length === 1) {
      filters.push(`[v0]null[vseq]`);
      currentVideoLabel = "[vseq]";
    }

    // Optional overlay ASS & Subtitle ASS burn-in
    if (overlayAssPath) {
      filters.push(`${currentVideoLabel}ass='${escapeFfmpegFilterPath(overlayAssPath)}'[vov]`);
      currentVideoLabel = "[vov]";
    }
    if (!spec.isRawVisualMaster && input.subtitleAssPath && existsSync(resolve(input.subtitleAssPath))) {
      filters.push(`${currentVideoLabel}ass='${escapeFfmpegFilterPath(input.subtitleAssPath)}'[vsub]`);
      currentVideoLabel = "[vsub]";
    }
    filters.push(`${currentVideoLabel}format=yuv420p[vfinal]`);

    // Audio input stream
    const audioInputIdx = spec.scenes.length;
    if (mixedAudioPath) {
      args.push("-i", mixedAudioPath);
    } else {
      args.push(
        "-f",
        "lavfi",
        "-t",
        timelineCursorSec.toFixed(3),
        "-i",
        "anullsrc=channel_layout=stereo:sample_rate=44100",
      );
    }

    args.push(
      "-filter_complex",
      filters.join(";"),
      "-map",
      "[vfinal]",
      "-map",
      `${audioInputIdx}:a`,
      "-c:v",
      "libx264",
      "-preset",
      "veryfast",
      "-crf",
      "23",
      "-pix_fmt",
      "yuv420p",
      "-c:a",
      "aac",
      "-b:a",
      "128k",
      "-ar",
      "44100",
      "-shortest",
      "-movflags",
      "+faststart",
      outPath,
    );

    await runBinary(ffmpegBin, args, 180_000);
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
  } finally {
    await rm(tempWorkDir, { recursive: true, force: true }).catch(() => {});
  }
}

/**
 * Node/Server rasterizer for GraphicsDocument slides using FFmpeg `color` + `libass`
 * so thumbnails and carousel slides export as verified PNG / JPEG files cleanly in CLI tests
 * and server renders (supporting EN / TE / HI UTF-8 typography via ASS styles).
 */
export async function rasterizeGraphicsSlideWithFfmpeg(input: {
  width: number;
  height: number;
  backgroundHex: string;
  titleText: string;
  subtitleText: string;
  badgeText?: string;
  language: "en" | "te" | "hi";
  outputPath: string;
}): Promise<{ outputPath: string; byteSize: number; width: number; height: number }> {
  const outPath = resolve(input.outputPath);
  await mkdir(dirname(outPath), { recursive: true });
  const ffmpegBin = await resolveFfmpegBin();
  const tempWorkDir = join(tmpdir(), `cf_gfx_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  await mkdir(tempWorkDir, { recursive: true });

  try {
    const fontFamily =
      input.language === "te"
        ? "Noto Sans Telugu"
        : input.language === "hi"
          ? "Noto Sans Devanagari"
          : "Noto Sans";
    const assPath = join(tempWorkDir, "slide.ass");
    const headlineSize = Math.round(input.height * 0.088);
    const subSize = Math.round(input.height * 0.044);
    const badgeSize = Math.round(input.height * 0.032);

    const assContent = [
      "[Script Info]",
      "ScriptType: v4.00+",
      `PlayResX: ${input.width}`,
      `PlayResY: ${input.height}`,
      "WrapStyle: 1",
      "",
      "[V4+ Styles]",
      "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
      `Style: Title,${fontFamily},${headlineSize},&H00FFFFFF,&H00FFFFFF,&H00140D0B,&H00000000,-1,0,0,0,100,100,0,0,1,4,0,4,72,72,30,1`,
      `Style: Sub,${fontFamily},${subSize},&H008AE6FD,&H00FFFFFF,&H00140D0B,&H00000000,-1,0,0,0,100,100,0,0,1,2,0,4,72,72,30,1`,
      `Style: Badge,${fontFamily},${badgeSize},&H00FFFFFF,&H00FFFFFF,&H00140D0B,&H001673F9,-1,0,0,0,100,100,0,0,3,6,0,7,72,72,64,1`,
      "",
      "[Events]",
      "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
      input.badgeText
        ? `Dialogue: 0,0:00:00.00,0:00:02.00,Badge,,0,0,0,,{\\pos(72,${Math.round(input.height * 0.14)})}${input.badgeText.replace(/\r?\n/g, " ")}`
        : "",
      `Dialogue: 1,0:00:00.00,0:00:02.00,Title,,0,0,0,,{\\pos(72,${Math.round(input.height * 0.48)})}${input.titleText.replace(/\r?\n/g, "\\N")}`,
      `Dialogue: 2,0:00:00.00,0:00:02.00,Sub,,0,0,0,,{\\pos(72,${Math.round(input.height * 0.78)})}${input.subtitleText.replace(/\r?\n/g, "\\N")}`,
    ]
      .filter(Boolean)
      .join("\n");

    await writeFile(assPath, assContent, "utf8");
    const colorHex = input.backgroundHex.startsWith("#") ? input.backgroundHex : `#${input.backgroundHex}`;

    await runBinary(
      ffmpegBin,
      [
        "-hide_banner",
        "-loglevel",
        "error",
        "-y",
        "-f",
        "lavfi",
        "-i",
        `color=c=${colorHex}:s=${input.width}x${input.height}:d=1`,
        "-vf",
        `ass='${escapeFfmpegFilterPath(assPath)}'`,
        "-frames:v",
        "1",
        outPath,
      ],
      30_000,
    );

    const probe = await probeMediaFile(outPath);
    return {
      outputPath: outPath,
      byteSize: probe.byteSize,
      width: probe.width || input.width,
      height: probe.height || input.height,
    };
  } finally {
    await rm(tempWorkDir, { recursive: true, force: true }).catch(() => {});
  }
}

// ---------------------------------------------------------------------------
// Phase 13 §16 — Distinct Preview vs Final Presets, Worker Health & Telemetry
// ---------------------------------------------------------------------------

export type RenderQualityPresetId = "preview_fast" | "final_master";

export const RENDER_ENCODING_PRESETS: Record<
  RenderQualityPresetId,
  {
    id: RenderQualityPresetId;
    label: string;
    maxHeight: number;
    crf: number;
    preset: string;
    reducedQualityForSpeed: boolean;
    userDisclosureNote: string;
  }
> = {
  preview_fast: {
    id: "preview_fast",
    label: "Preview Render (480p Fast Draft)",
    maxHeight: 480,
    crf: 28,
    preset: "veryfast",
    reducedQualityForSpeed: true,
    userDisclosureNote: "Preview mode lowers resolution to 480p and uses fast compression for rapid review; switch to Final Master before publishing.",
  },
  final_master: {
    id: "final_master",
    label: "Final Master (Up to 1080p High Quality)",
    maxHeight: 1080,
    crf: 18,
    preset: "medium",
    reducedQualityForSpeed: false,
    userDisclosureNote: "Final export renders at full selected composition resolution and lossless-grade audio/video preset.",
  },
};

export function assessRenderWorkerDeployment(env: {
  vercelRuntime: boolean;
  renderWorkerUrl?: string;
  renderWorkerToken?: string;
  localFfmpegAvailable: boolean;
}): {
  productionReady: boolean;
  executionTarget: "remote_worker" | "local_ffmpeg" | "blocked_no_worker";
  launchBlockerReason: string | null;
} {
  const hasRemote = Boolean(
    env.renderWorkerUrl?.startsWith("https://") && env.renderWorkerToken && env.renderWorkerToken.length >= 16,
  );
  if (hasRemote) {
    return { productionReady: true, executionTarget: "remote_worker", launchBlockerReason: null };
  }
  if (env.vercelRuntime) {
    return {
      productionReady: false,
      executionTarget: "blocked_no_worker",
      launchBlockerReason:
        "Vercel production requires an external Node + FFmpeg container worker (RENDER_WORKER_URL + RENDER_WORKER_TOKEN); local dev FFmpeg cannot run production video renders.",
    };
  }
  return {
    productionReady: false,
    executionTarget: env.localFfmpegAvailable ? "local_ffmpeg" : "blocked_no_worker",
    launchBlockerReason:
      "Local FFmpeg executes dev renders only. Provision external RENDER_WORKER_URL + RENDER_WORKER_TOKEN before commercial Vercel launch.",
  };
}
