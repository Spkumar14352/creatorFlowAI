/**
 * Phase 06 — FlowSubtitle Native Speech Recognition (Whisper / faster-whisper) (§14).
 *
 * Server-only (`*.server.ts`). Truthfulness rule:
 *  - Extracts audio via FFmpeg `spawn(bin, args)` into safe temp WAV (16kHz mono).
 *  - Discovers local `faster-whisper` Python availability cleanly.
 *  - NEVER fabricates fake word-level or segment timestamps when STT is missing.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { exportSrt, exportVtt, type SubtitleCue, type SubtitleLanguage } from "./flow-subtitle";
import { resolveFfmpegBin } from "./flow-render.server";

export type SttBenchmarkResult = {
  wordErrorRate: number; // 0..1+
  charErrorRate: number; // 0..1+
  referenceWords: number;
  hypothesisWords: number;
};

export type NativeSttRunResult =
  | {
      ok: true;
      engineId: "flow-subtitle";
      runtime: "faster-whisper";
      modelSize: string;
      language: SubtitleLanguage | "auto";
      durationMs: number;
      cues: SubtitleCue[];
      srt: string;
      vtt: string;
    }
  | {
      ok: false;
      engineId: "flow-subtitle";
      code: "runtime_not_installed" | "invalid_input" | "execution_failed";
      reason: string;
      extractedAudioPath?: string;
    };

function execProcess(bin: string, args: string[], timeoutMs = 120_000): Promise<{ ok: boolean; stdout: string; stderr: string }> {
  return new Promise((res) => {
    const child = spawn(bin, args, { stdio: ["ignore", "pipe", "pipe"], shell: false });
    let stdout = "";
    let stderr = "";
    child.stdout.on("data", (d: Buffer) => {
      stdout += d.toString();
    });
    child.stderr.on("data", (d: Buffer) => {
      stderr = (stderr + d.toString()).slice(-4000);
    });
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      res({ ok: false, stdout, stderr: `timeout after ${timeoutMs}ms` });
    }, timeoutMs);
    child.on("error", (err) => {
      clearTimeout(timer);
      res({ ok: false, stdout, stderr: err.message });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      res({ ok: code === 0, stdout, stderr });
    });
  });
}

export async function extractAudioTrackForStt(inputMediaPath: string, outWavPath: string): Promise<string> {
  const safeIn = resolve(inputMediaPath);
  if (!existsSync(safeIn)) throw new Error(`Media input missing: ${safeIn}`);
  const safeOut = resolve(outWavPath);
  await mkdir(dirname(safeOut), { recursive: true });
  const ffmpegBin = await resolveFfmpegBin();

  const res = await execProcess(ffmpegBin, [
    "-hide_banner",
    "-loglevel",
    "error",
    "-y",
    "-i",
    safeIn,
    "-vn",
    "-ac",
    "1",
    "-ar",
    "16000",
    "-c:a",
    "pcm_s16le",
    safeOut,
  ]);
  if (!res.ok) throw new Error(`Audio extraction failed: ${res.stderr}`);
  return safeOut;
}

export async function runNativeWhisperTranscription(input: {
  mediaPath: string;
  tempWavPath: string;
  language?: SubtitleLanguage | "auto";
  modelSize?: "tiny" | "base" | "small";
}): Promise<NativeSttRunResult> {
  if (!existsSync(resolve(input.mediaPath))) {
    return { ok: false, engineId: "flow-subtitle", code: "invalid_input", reason: `File not found: ${input.mediaPath}` };
  }

  const pyBin = process.platform === "win32" ? "python.exe" : "python3";
  const pkgProbe = await execProcess(pyBin, [
    "-c",
    "import importlib.util; print('1' if importlib.util.find_spec('faster_whisper') else '0')",
  ]);

  const extractedWav = await extractAudioTrackForStt(input.mediaPath, input.tempWavPath);
  if (!pkgProbe.ok || pkgProbe.stdout.trim() !== "1") {
    return {
      ok: false,
      engineId: "flow-subtitle",
      code: "runtime_not_installed",
      reason:
        "Python package `faster-whisper` is not installed locally (clean Python 3.15 base runtime; C:/ disk full). Approve isolated venv install first.",
      extractedAudioPath: extractedWav,
    };
  }

  const modelSize = input.modelSize ?? "small";
  const langArg = input.language && input.language !== "auto" ? input.language : "";
  const pyScript = [
    "import json, sys",
    "from faster_whisper import WhisperModel",
    "model = WhisperModel(sys.argv[1], device='cpu', compute_type='int8')",
    "kw = {'word_timestamps': True}",
    "if sys.argv[3]: kw['language'] = sys.argv[3]",
    "segs, _ = model.transcribe(sys.argv[2], **kw)",
    "out = [{'startMs': int(s.start*1000), 'endMs': int(s.end*1000), 'text': s.text.strip()} for s in segs if s.text.strip()]",
    "print(json.dumps(out))",
  ].join("\n");

  const started = performance.now();
  const run = await execProcess(pyBin, ["-c", pyScript, modelSize, extractedWav, langArg], 180_000);
  if (!run.ok) {
    return {
      ok: false,
      engineId: "flow-subtitle",
      code: "execution_failed",
      reason: run.stderr || "faster-whisper execution error",
      extractedAudioPath: extractedWav,
    };
  }

  const rawCues = JSON.parse(run.stdout.trim()) as Array<{ startMs: number; endMs: number; text: string }>;
  const cues: SubtitleCue[] = rawCues.map((c, idx) => ({
    id: `stt_${idx + 1}_${c.startMs}`,
    index: idx + 1,
    startMs: c.startMs,
    endMs: Math.max(c.startMs + 200, c.endMs),
    text: c.text,
  }));

  return {
    ok: true,
    engineId: "flow-subtitle",
    runtime: "faster-whisper",
    modelSize,
    language: input.language ?? "auto",
    durationMs: Math.round(performance.now() - started),
    cues,
    srt: exportSrt(cues),
    vtt: exportVtt(cues),
  };
}

function levenshtein<T>(a: T[], b: T[]): number {
  const dp: number[] = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    let prev = i - 1;
    dp[0] = i;
    for (let j = 1; j <= b.length; j++) {
      const temp = dp[j];
      dp[j] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[j], dp[j - 1]);
      prev = temp;
    }
  }
  return dp[b.length];
}

export function computeSttAccuracyMetrics(referenceText: string, hypothesisText: string): SttBenchmarkResult {
  const norm = (s: string) =>
    s
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s]/gu, "")
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  const refWords = norm(referenceText);
  const hypWords = norm(hypothesisText);
  const refChars = [...referenceText.trim()];
  const hypChars = [...hypothesisText.trim()];

  const wordDist = levenshtein(refWords, hypWords);
  const charDist = levenshtein(refChars, hypChars);
  return {
    wordErrorRate: Number((wordDist / Math.max(1, refWords.length)).toFixed(4)),
    charErrorRate: Number((charDist / Math.max(1, refChars.length)).toFixed(4)),
    referenceWords: refWords.length,
    hypothesisWords: hypWords.length,
  };
}
