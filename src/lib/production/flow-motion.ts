/**
 * Phase 06 — FlowMotion Self-Hosted AI Video Adapter & Economy Composition Fallback (§17).
 *
 * Truthfulness rules:
 *  - Wan 2.2 requires >=24GB VRAM CUDA GPU worker (unsupported locally).
 *  - Never mislabels FFmpeg image pan/zoom transitions as generative video AI inference.
 */
import { checkModelLicensePermission, getManagedModelById } from "./model-manager";

export type FlowMotionOperation = "text_to_video" | "image_to_video" | "reference_animation";

export type FlowMotionRequest = {
  modelId: string; // e.g. "wan-ai:wan2.2-ti2v-5b"
  operation: FlowMotionOperation;
  sceneId: string;
  prompt: string;
  referenceImagePath?: string;
  durationSec: number; // max 10s per clip
  width: number;
  height: number;
  fps: 16 | 24;
  steps: number;
  seed?: number;
  motionIntensity?: number; // 0..1
  commercialSaasMode?: boolean;
};

export type FlowMotionPlanOutcome =
  | {
      mode: "native_ai_video_worker";
      modelId: string;
      ready: true;
    }
  | {
      mode: "image_composition_fallback";
      ready: false;
      isGenerativeVideo: false;
      reason: string;
      recommendedCompositionNote: string;
    };

export function validateFlowMotionRequest(req: FlowMotionRequest): { valid: boolean; errors: string[] } {
  const errors: string[] = [];
  if (!req.prompt || req.prompt.trim().length < 4) errors.push("Video motion prompt must be >= 4 chars.");
  if (req.durationSec <= 0 || req.durationSec > 10) errors.push("Single scene AI clip duration must be 1s–10s.");
  if (req.operation === "image_to_video" && !req.referenceImagePath) {
    errors.push("image_to_video requires a reference image asset.");
  }
  if (req.width < 320 || req.height < 240 || req.width > 1280 || req.height > 1280) {
    errors.push("FlowMotion resolution constrained to <= 1280px per edge.");
  }
  return { valid: errors.length === 0, errors };
}

export function evaluateFlowMotionRouting(
  req: FlowMotionRequest,
  host: { hasNvidiaCuda: boolean; dedicatedVramGb: number; comfyUiReachable: boolean },
): FlowMotionPlanOutcome {
  const model = getManagedModelById(req.modelId);
  const licOk = model
    ? checkModelLicensePermission(model, { commercialSaasMode: req.commercialSaasMode ?? true }).permitted
    : false;

  if (!model || !licOk) {
    return {
      mode: "image_composition_fallback",
      ready: false,
      isGenerativeVideo: false,
      reason: `Model "${req.modelId}" blocked or unregistered.`,
      recommendedCompositionNote: "Using FlowRender Economy image-based composition (pan/zoom/xfade + audio/subs).",
    };
  }
  if (!host.hasNvidiaCuda || host.dedicatedVramGb < model.minVramGb || !host.comfyUiReachable) {
    return {
      mode: "image_composition_fallback",
      ready: false,
      isGenerativeVideo: false,
      reason: `${model.officialName} requires >=${model.minVramGb}GB CUDA VRAM GPU + ComfyUI (unavailable locally).`,
      recommendedCompositionNote: "Route to Economy image/footage composition via FlowRender — explicitly not generative video inference.",
    };
  }
  return { mode: "native_ai_video_worker", modelId: model.id, ready: true };
}
