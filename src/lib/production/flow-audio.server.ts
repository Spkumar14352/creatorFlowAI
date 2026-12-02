/**
 * FlowAudio — Server-Only FFmpeg/FFprobe Audio Processing & Mixing Engine (§20, §22).
 *
 * Security & reliability rules:
 *  - Server-only (`*.server.ts`). Never imported by browser bundles.
 *  - Uses `spawn(bin, args)` with `shell: false` and explicit argument arrays.
 *  - Supports trim, normalize (`loudnorm`), fade-in/out, multi-track `amix`,
 *    BGM ducking under speech, WAV/MP3/AAC export, and FFprobe verification.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, stat, writeFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { buildSyntheticWavBytes } from "./flow-audio-client";
import { resolveFfmpegBin, resolveFfprobeBin } from "./flow-render.server";

export type AudioProbeResult = {
  formatName: string;
  durationSec: number;
  byteSize: number;
  audioCodec: string | null;
  sampleRate: number;
  channels: number;
};

export type FlowAudioInputClip = {
  id: string;
  kind: "voiceover" | "dialogue" | "music" | "sfx";
  path: string;
  startSec?: number;
  trimStartSec?: number;
  durationSec?: number;
  volume?: number; // 0..1.5
  fadeInSec?: number;
  fadeOutSec?: number;
  duckUnderSpeech?: boolean;
};

export type FlowAudioMixRequest = {
  clips: FlowAudioInputClip[];
  outputPath: string;
  format: "wav" | "mp3" | "aac";
  totalDurationSec?: number;
  normalizeLoudness?: boolean;
  targetLufs?: number; // default -16
  duckGain?: number; // default 0.35 when speech active
};

async function runBinary(bin: string, args: string[], timeoutMs = 120_000): Promise<{ stdout: string; stderr: string }> {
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
      reject(new Error(`Audio binary timeout (${timeoutMs}ms): ${bin}`));
    }, timeoutMs);
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      if (code === 0) resolvePromise({ stdout, stderr });
      else reject(new Error(`${bin} exited with ${code}: ${stderr.split("\n").slice(-5).join(" ")}`));
    });
  });
}

export async function probeAudioFile(filePath: string): Promise<AudioProbeResult> {
  const safePath = resolve(filePath);
  if (!existsSync(safePath)) throw new Error(`Audio file not found: ${safePath}`);
  const ffprobeBin = resolveFfprobeBin();
  const { stdout } = await runBinary(
    ffprobeBin,
    ["-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", safePath],
    30_000,
  );
  const parsed = JSON.parse(stdout) as {
    format?: { format_name?: string; duration?: string };
    streams?: Array<{
      codec_type?: string;
      codec_name?: string;
      sample_rate?: string;
      channels?: number;
    }>;
  };
  const aStream = parsed.streams?.find((s) => s.codec_type === "audio");
  const st = await stat(safePath);
  return {
    formatName: parsed.format?.format_name ?? "unknown",
    durationSec: Number(parsed.format?.duration ?? 0),
    byteSize: st.size,
    audioCodec: aStream?.codec_name ?? null,
    sampleRate: Number(aStream?.sample_rate ?? 0),
    channels: Number(aStream?.channels ?? 0),
  };
}

export async function createSyntheticStemWav(
  outputPath: string,
  options: {
    frequenciesHz: number[];
    durationSec: number;
    amplitude?: number;
    fadeInSec?: number;
    fadeOutSec?: number;
  },
): Promise<{ outputPath: string; probe: AudioProbeResult }> {
  const safePath = resolve(outputPath);
  await mkdir(dirname(safePath), { recursive: true });
  const bytes = buildSyntheticWavBytes(options);
  await writeFile(safePath, bytes);
  const probe = await probeAudioFile(safePath);
  return { outputPath: safePath, probe };
}

export async function mixAndExportAudio(req: FlowAudioMixRequest): Promise<{
  outputPath: string;
  probe: AudioProbeResult;
}> {
  if (req.clips.length === 0) {
    throw new Error("FlowAudio mix requires at least one input audio clip.");
  }
  for (const clip of req.clips) {
    if (!existsSync(resolve(clip.path))) {
      throw new Error(`Input audio file missing: ${clip.path}`);
    }
  }

  const outPath = resolve(req.outputPath);
  await mkdir(dirname(outPath), { recursive: true });
  const ffmpegBin = await resolveFfmpegBin();

  const args: string[] = ["-hide_banner", "-loglevel", "error", "-y"];
  const filterChains: string[] = [];
  const mixInputs: string[] = [];

  const speechIntervals = req.clips
    .filter((c) => c.kind === "voiceover" || c.kind === "dialogue")
    .map((c) => ({
      start: c.startSec ?? 0,
      end: (c.startSec ?? 0) + (c.durationSec ?? 4),
    }));

  req.clips.forEach((clip, idx) => {
    args.push("-i", resolve(clip.path));

    const trimStart = Math.max(0, clip.trimStartSec ?? 0);
    const dur = clip.durationSec && clip.durationSec > 0 ? clip.durationSec : undefined;
    const baseVol = clip.volume ?? 1;
    const fadeIn = Math.max(0, clip.fadeInSec ?? 0);
    const fadeOut = Math.max(0, clip.fadeOutSec ?? 0);
    const delayMs = Math.max(0, Math.round((clip.startSec ?? 0) * 1000));

    const stages: string[] = [
      "aformat=sample_fmts=fltp:sample_rates=44100:channel_layouts=stereo",
    ];
    if (dur !== undefined) {
      stages.push(`atrim=start=${trimStart}:duration=${dur}`, "asetpts=PTS-STARTPTS");
    } else if (trimStart > 0) {
      stages.push(`atrim=start=${trimStart}`, "asetpts=PTS-STARTPTS");
    }

    if (clip.kind === "music" && clip.duckUnderSpeech && speechIntervals.length > 0) {
      const duckFactor = Math.max(0.15, Math.min(0.8, req.duckGain ?? 0.35));
      const cond = speechIntervals.map((iv) => `between(t,${iv.start.toFixed(2)},${iv.end.toFixed(2)})`).join("+");
      stages.push(`volume='if(${cond},${(baseVol * duckFactor).toFixed(3)},${baseVol.toFixed(3)})':eval=frame`);
    } else if (Math.abs(baseVol - 1) > 0.001) {
      stages.push(`volume=${baseVol.toFixed(3)}`);
    }

    if (fadeIn > 0) {
      stages.push(`afade=t=in:st=0:d=${fadeIn.toFixed(3)}`);
    }
    if (fadeOut > 0 && dur && dur > fadeOut) {
      stages.push(`afade=t=out:st=${Math.max(0, dur - fadeOut).toFixed(3)}:d=${fadeOut.toFixed(3)}`);
    }
    if (delayMs > 0) {
      stages.push(`adelay=${delayMs}|${delayMs}`);
    }

    const label = `[a${idx}]`;
    filterChains.push(`[${idx}:a]${stages.join(",")}${label}`);
    mixInputs.push(label);
  });

  const mixStage =
    mixInputs.length === 1
      ? `${mixInputs[0]}anull[amixed]`
      : `${mixInputs.join("")}amix=inputs=${mixInputs.length}:duration=longest:dropout_transition=0:normalize=0[amixed]`;
  filterChains.push(mixStage);

  let finalLabel = "[amixed]";
  if (req.normalizeLoudness) {
    const lufs = req.targetLufs ?? -16;
    filterChains.push(`[amixed]loudnorm=I=${lufs}:TP=-1.5:LRA=11[anorm]`);
    finalLabel = "[anorm]";
  }

  if (req.totalDurationSec && req.totalDurationSec > 0) {
    filterChains.push(`${finalLabel}atrim=duration=${req.totalDurationSec.toFixed(3)}[aout]`);
    finalLabel = "[aout]";
  }

  args.push("-filter_complex", filterChains.join(";"), "-map", finalLabel);

  if (req.format === "wav") {
    args.push("-c:a", "pcm_s16le", "-ar", "44100", "-ac", "2");
  } else if (req.format === "mp3") {
    args.push("-c:a", "libmp3lame", "-b:a", "192k", "-ar", "44100", "-ac", "2");
  } else {
    args.push("-c:a", "aac", "-b:a", "160k", "-ar", "44100", "-ac", "2");
  }
  args.push(outPath);

  await runBinary(ffmpegBin, args, 120_000);
  const probe = await probeAudioFile(outPath);
  if (probe.byteSize <= 0 || probe.durationSec <= 0 || !probe.audioCodec) {
    throw new Error(`Invalid audio export produced at ${outPath}`);
  }
  return { outputPath: outPath, probe };
}
