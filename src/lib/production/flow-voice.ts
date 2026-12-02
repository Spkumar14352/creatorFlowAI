/**
 * Phase 06 — FlowVoice Multilingual Voiceover Adapter & Long-Form Segmentation (§13).
 *
 * Truthfulness & Safety Rules:
 *  - Indic Parler-TTS requires >=8GB VRAM CUDA GPU (unavailable on i7-1355U local host).
 *  - Custom voice cloning / impersonation is strictly blocked unless verified rights
 *    and consent (`consentVerified === true`) and an authorized runtime are present.
 *  - Splits long documentary/video scripts by sentence/scene cleanly so editing one
 *    sentence never forces re-generating an entire narration track.
 */

export type FlowVoiceLanguage = "te" | "hi" | "en";

export type FlowVoiceModelProfile = {
  id: string;
  label: string;
  runtime: "indic_parler_tts" | "piper_cpu_planned" | "elevenlabs_commercial";
  supportedLanguages: FlowVoiceLanguage[];
  supportsPitchControl: boolean;
  supportsEmotionControl: boolean;
  requiresGpuVramGb: number;
  installedLocally: boolean;
  license: string;
};

export type FlowVoiceSegment = {
  segmentIndex: number;
  id: string;
  sceneId?: string;
  language: FlowVoiceLanguage;
  text: string;
  estimatedDurationSec: number;
  status: "pending" | "synthesized" | "unavailable_runtime" | "failed";
  audioPath?: string;
};

export type FlowVoiceSynthesisRequest = {
  projectId: string;
  language: FlowVoiceLanguage;
  speakerId: string;
  speakingSpeed: number; // 0.7..1.4
  speakingStyle?: string;
  segments: Array<{ id: string; sceneId?: string; text: string }>;
  isCustomVoiceClone?: boolean;
  consentVerified?: boolean;
};

export const FLOW_VOICE_CATALOG: readonly FlowVoiceModelProfile[] = [
  {
    id: "ai4bharat:indic-parler-tts",
    label: "Indic Parler-TTS (Telugu / Hindi / English)",
    runtime: "indic_parler_tts",
    supportedLanguages: ["te", "hi", "en"],
    supportsPitchControl: false,
    supportsEmotionControl: true,
    requiresGpuVramGb: 8,
    installedLocally: false,
    license: "apache_2_0",
  },
];

export function validateVoiceSynthesisRequest(req: FlowVoiceSynthesisRequest): {
  valid: boolean;
  errors: string[];
} {
  const errors: string[] = [];
  if (req.isCustomVoiceClone && !req.consentVerified) {
    errors.push(
      "Voice safety block: Real-person voice cloning requires verified written consent and identity verification.",
    );
  }
  if (!["te", "hi", "en"].includes(req.language)) {
    errors.push(`Unsupported FlowVoice language "${req.language}".`);
  }
  if (req.segments.length === 0 || req.segments.every((s) => !s.text.trim())) {
    errors.push("At least one non-empty narration segment is required.");
  }
  return { valid: errors.length === 0, errors };
}

export function segmentLongNarrationScript(input: {
  script: string;
  language: FlowVoiceLanguage;
  sceneId?: string;
  maxCharsPerSegment?: number;
}): FlowVoiceSegment[] {
  const maxChars = Math.max(80, input.maxCharsPerSegment ?? 220);
  const rawSentences = input.script
    .replace(/\r\n/g, "\n")
    .split(/\n+|(?<=[.!?।])\s+/u)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let buf = "";
  for (const s of rawSentences) {
    if ((buf + " " + s).trim().length <= maxChars) {
      buf = (buf + " " + s).trim();
    } else {
      if (buf) chunks.push(buf);
      buf = s;
    }
  }
  if (buf) chunks.push(buf);

  const wpm = input.language === "en" ? 145 : 120;
  return chunks.map((text, idx) => {
    const words = Math.max(1, text.split(/\s+/).length);
    return {
      segmentIndex: idx,
      id: `vseg_${idx + 1}`,
      sceneId: input.sceneId,
      language: input.language,
      text,
      estimatedDurationSec: Number(Math.max(1.2, (words / wpm) * 60).toFixed(2)),
      status: "unavailable_runtime",
    };
  });
}

export function checkFlowVoiceExecutionAvailability(ctx: {
  hasNvidiaCuda: boolean;
  dedicatedVramGb: number;
  parlerInstalled: boolean;
}): { available: boolean; status: "available" | "requires_hardware" | "planned"; reason: string } {
  if (!ctx.hasNvidiaCuda || ctx.dedicatedVramGb < 8) {
    return {
      available: false,
      status: "requires_hardware",
      reason: "FlowVoice (Indic Parler-TTS) requires an >=8GB VRAM CUDA GPU worker (unavailable on current Intel CPU/iGPU host).",
    };
  }
  if (!ctx.parlerInstalled) {
    return {
      available: false,
      status: "planned",
      reason: "Indic Parler-TTS weights not installed on GPU worker; requires approval.",
    };
  }
  return { available: true, status: "available", reason: "FlowVoice GPU runtime ready." };
}
