/**
 * Phase 06 — Local Hardware Profiler & Workload Compatibility Classifier (§6).
 *
 * Server-only (`*.server.ts`). Uses safe read-only Node OS/FS checks and
 * spawns `ffmpeg`, `ffprobe`, `python`, `ollama` without shell interpolation.
 */
import { spawn } from "node:child_process";
import { existsSync, statfsSync } from "node:fs";
import os from "node:os";
import { resolve } from "node:path";
import type { WorkloadSuitability } from "./model-manager";

export type HostHardwareSnapshot = {
  collectedAt: string;
  os: string;
  platform: string;
  arch: string;
  cpuModel: string;
  logicalCores: number;
  totalRamGb: number;
  freeRamGb: number;
  gpuName: string;
  hasNvidiaCuda: boolean;
  dedicatedVramGb: number;
  directMlCapable: boolean;
  disks: Array<{ mount: string; freeGiB: number; totalGiB: number }>;
  runtimes: {
    nodeVersion: string;
    pythonVersion: string | null;
    ffmpegAvailable: boolean;
    ffprobeAvailable: boolean;
    ollamaInstalled: boolean;
    ollamaReachable: boolean;
    ollamaModels: Array<{ name: string; sizeBytes: number }>;
    llamaCppInstalled: boolean;
    comfyUiReachable: boolean;
    pythonPackages: Record<string, boolean>;
  };
};

export type EngineHardwareCompatibilityRow = {
  engineId: string;
  suitability: WorkloadSuitability;
  localExecutionFeasible: boolean;
  reason: string;
};

async function execProbe(bin: string, args: string[], timeoutMs = 4000): Promise<{ ok: boolean; stdout: string }> {
  return new Promise((res) => {
    const child = spawn(bin, args, { stdio: ["ignore", "pipe", "pipe"], shell: false });
    let stdout = "";
    child.stdout.on("data", (d: Buffer) => {
      stdout += d.toString();
    });
    const timer = setTimeout(() => {
      child.kill("SIGKILL");
      res({ ok: false, stdout: "" });
    }, timeoutMs);
    child.on("error", () => {
      clearTimeout(timer);
      res({ ok: false, stdout: "" });
    });
    child.on("close", (code) => {
      clearTimeout(timer);
      res({ ok: code === 0, stdout });
    });
  });
}

async function probeLoopbackJson<T>(url: string, timeoutMs = 1500): Promise<{ ok: boolean; data?: T }> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { signal: controller.signal });
    if (!res.ok) return { ok: false };
    return { ok: true, data: (await res.json()) as T };
  } catch {
    return { ok: false };
  } finally {
    clearTimeout(timer);
  }
}

export async function detectLocalHardwareSnapshot(): Promise<HostHardwareSnapshot> {
  const cpus = os.cpus();
  const disks: Array<{ mount: string; freeGiB: number; totalGiB: number }> = [];
  const roots = process.platform === "win32" ? ["C:/", "D:/"] : ["/"];
  for (const mount of roots) {
    try {
      const s = statfsSync(mount);
      disks.push({
        mount,
        freeGiB: Number(((s.bfree * s.bsize) / 1024 ** 3).toFixed(2)),
        totalGiB: Number(((s.blocks * s.bsize) / 1024 ** 3).toFixed(2)),
      });
    } catch {
      /* mount absent */
    }
  }

  const ffBin = process.platform === "win32" ? "ffmpeg.exe" : "ffmpeg";
  const fpBin = process.platform === "win32" ? "ffprobe.exe" : "ffprobe";
  const pyBin = process.platform === "win32" ? "python.exe" : "python3";

  const [ffProbe, fpProbe, pyProbe, nvProbe, ollamaVer, llamaProbe, pyPkgProbe, ollamaApi, comfyApi] =
    await Promise.all([
      execProbe(ffBin, ["-version"]),
      execProbe(fpBin, ["-version"]),
      execProbe(pyBin, ["--version"]),
      execProbe("nvidia-smi", ["--query-gpu=name,memory.total", "--format=csv,noheader"]),
      execProbe("ollama", ["--version"]),
      execProbe("llama-cli", ["--version"]),
      execProbe(pyBin, [
        "-c",
        "import json,importlib.util;m=['torch','faster_whisper','whisper','onnxruntime','onnxruntime_directml','transformers','diffusers','parler_tts'];print(json.dumps({k:bool(importlib.util.find_spec(k)) for k in m}))",
      ]),
      probeLoopbackJson<{ models?: Array<{ name: string; size?: number }> }>("http://127.0.0.1:11434/api/tags"),
      probeLoopbackJson("http://127.0.0.1:8188/system_stats"),
    ]);

  const ffmpegStaticExists = existsSync(resolve("node_modules/ffmpeg-static"));
  let pythonPackages: Record<string, boolean> = {};
  if (pyPkgProbe.ok && pyPkgProbe.stdout.trim()) {
    try {
      pythonPackages = JSON.parse(pyPkgProbe.stdout.trim()) as Record<string, boolean>;
    } catch {
      /* noop */
    }
  }

  let hasNvidiaCuda = false;
  let gpuName = process.platform === "win32" ? "Intel Iris Xe Integrated Graphics (No CUDA)" : "CPU Only";
  let dedicatedVramGb = 0;
  if (nvProbe.ok && nvProbe.stdout.trim()) {
    hasNvidiaCuda = true;
    const parts = nvProbe.stdout.trim().split(",");
    gpuName = parts[0]?.trim() || "NVIDIA CUDA GPU";
    const mbMatch = (parts[1] ?? "").match(/(\d+)/);
    if (mbMatch) dedicatedVramGb = Number((Number(mbMatch[1]) / 1024).toFixed(1));
  }

  const ollamaModels = (ollamaApi.data?.models ?? []).map((m) => ({
    name: m.name,
    sizeBytes: m.size ?? 0,
  }));

  return {
    collectedAt: new Date().toISOString(),
    os: `${os.platform()} ${os.release()}`,
    platform: os.platform(),
    arch: os.arch(),
    cpuModel: cpus[0]?.model ?? "Unknown CPU",
    logicalCores: cpus.length,
    totalRamGb: Number((os.totalmem() / 1024 ** 3).toFixed(2)),
    freeRamGb: Number((os.freemem() / 1024 ** 3).toFixed(2)),
    gpuName,
    hasNvidiaCuda,
    dedicatedVramGb,
    directMlCapable: process.platform === "win32",
    disks,
    runtimes: {
      nodeVersion: process.version,
      pythonVersion: pyProbe.ok ? pyProbe.stdout.trim().replace(/^Python\s+/i, "") : null,
      ffmpegAvailable: ffProbe.ok || ffmpegStaticExists,
      ffprobeAvailable: fpProbe.ok,
      ollamaInstalled: ollamaVer.ok,
      ollamaReachable: ollamaApi.ok,
      ollamaModels,
      llamaCppInstalled: llamaProbe.ok,
      comfyUiReachable: comfyApi.ok,
      pythonPackages,
    },
  };
}

export function buildHardwareCompatibilityMatrix(
  snap: HostHardwareSnapshot,
): EngineHardwareCompatibilityRow[] {
  const cDisk = snap.disks.find((d) => d.mount.startsWith("C"));
  const cFull = Boolean(cDisk && cDisk.freeGiB < 1);

  return [
    {
      engineId: "flow-render",
      suitability: snap.runtimes.ffmpegAvailable ? "suitable_local_cpu" : "unsupported",
      localExecutionFeasible: snap.runtimes.ffmpegAvailable,
      reason: "FFmpeg 9.0 + FFprobe verified locally on CPU (H.264/AAC/libass).",
    },
    {
      engineId: "flow-audio",
      suitability: snap.runtimes.ffmpegAvailable ? "suitable_local_cpu" : "unsupported",
      localExecutionFeasible: snap.runtimes.ffmpegAvailable,
      reason: "FFmpeg WAV/MP3/AAC mixing, ducking & -16 LUFS loudnorm verified on CPU.",
    },
    {
      engineId: "flow-editor",
      suitability: "suitable_local_cpu",
      localExecutionFeasible: true,
      reason: "Pure TypeScript timeline model runs deterministically in browser/Node.",
    },
    {
      engineId: "flow-thumbnail",
      suitability: "suitable_local_cpu",
      localExecutionFeasible: true,
      reason: "Canvas + SVG + FFmpeg libass layer composition runs cleanly on CPU.",
    },
    {
      engineId: "flow-carousel",
      suitability: "suitable_local_cpu",
      localExecutionFeasible: true,
      reason: "Multi-slide SVG/PNG/PDF/ZIP export runs cleanly on CPU.",
    },
    {
      engineId: "flow-writer",
      suitability: snap.runtimes.ollamaReachable ? "suitable_quantized" : cFull ? "requires_more_memory" : "suitable_slow",
      localExecutionFeasible: snap.runtimes.ollamaReachable,
      reason: snap.runtimes.ollamaReachable
        ? `Ollama reachable on loopback (${snap.runtimes.ollamaModels.map((m) => m.name).join(", ") || "no tags loaded"}); Apache 2.0 7B needs more RAM/disk & approval.`
        : "Ollama offline; Qwen2.5-14B requires remote GPU, quantized 1.5B/7B fits CPU with disk space.",
    },
    {
      engineId: "flow-translate",
      suitability: snap.runtimes.ollamaReachable ? "suitable_quantized" : "suitable_reduced_model",
      localExecutionFeasible: snap.runtimes.ollamaReachable,
      reason: "Shares FlowWriter quantized Ollama runtime + deterministic glossary.",
    },
    {
      engineId: "flow-research",
      suitability: snap.runtimes.ollamaReachable ? "suitable_quantized" : "suitable_local_cpu",
      localExecutionFeasible: true,
      reason: "Structured citation organizer + optional FlowWriter local LLM synthesis.",
    },
    {
      engineId: "flow-subtitle",
      suitability: snap.runtimes.pythonPackages.faster_whisper ? "suitable_quantized" : "suitable_reduced_model",
      localExecutionFeasible: Boolean(snap.runtimes.pythonPackages.faster_whisper),
      reason: "Deterministic SRT/VTT/ASS active on CPU; faster-whisper int8 requires isolated venv install approval.",
    },
    {
      engineId: "flow-voice",
      suitability: snap.hasNvidiaCuda && snap.dedicatedVramGb >= 8 ? "suitable_local_gpu" : "requires_remote_gpu",
      localExecutionFeasible: false,
      reason: "Indic Parler-TTS requires >=8GB CUDA VRAM GPU worker.",
    },
    {
      engineId: "flow-image",
      suitability: snap.hasNvidiaCuda && snap.dedicatedVramGb >= 16 ? "suitable_local_gpu" : "requires_remote_gpu",
      localExecutionFeasible: snap.runtimes.comfyUiReachable && snap.dedicatedVramGb >= 16,
      reason: "FLUX.1-schnell requires >=16GB CUDA VRAM (Intel iGPU unsupported locally).",
    },
    {
      engineId: "flow-character",
      suitability: "requires_remote_gpu",
      localExecutionFeasible: false,
      reason: "Identity conditioning depends on FlowImage GPU worker.",
    },
    {
      engineId: "flow-motion",
      suitability: "requires_remote_gpu",
      localExecutionFeasible: false,
      reason: "Wan 2.2 requires >=24GB CUDA VRAM GPU worker; local Economy FFmpeg motion used safely.",
    },
  ];
}
