/**
 * Phase 06 — FlowImage Self-Hosted Image Generation & ComfyUI Allowlist Adapter (§15).
 *
 * Security & Resource Rules:
 *  - Only allowlisted, server-defined workflow IDs are permitted (never arbitrary user JSON graphs).
 *  - FLUX.1-dev (non-commercial) is blocked in Commercial SaaS mode; FLUX.1-schnell (Apache 2.0) requires >=16GB VRAM.
 */
import { checkModelLicensePermission, getManagedModelById } from "./model-manager";

export type FlowImageOperation =
  | "text_to_image"
  | "image_to_image"
  | "reference_guided"
  | "inpainting"
  | "outpainting"
  | "upscaling"
  | "variation";

export type FlowImageGenerationRequest = {
  modelId: string; // e.g. "bfl:flux.1-schnell"
  workflowTemplateId: "flux_schnell_txt2img_v1" | "flux_schnell_img2img_v1" | "sdxl_ref_consistency_v1";
  operation: FlowImageOperation;
  prompt: string;
  negativePrompt?: string;
  width: number;
  height: number;
  steps: number;
  seed?: number;
  guidanceScale?: number;
  referenceImageUrls?: string[];
  commercialSaasMode?: boolean;
};

export const COMFYUI_ALLOWED_WORKFLOWS = new Set<FlowImageGenerationRequest["workflowTemplateId"]>([
  "flux_schnell_txt2img_v1",
  "flux_schnell_img2img_v1",
  "sdxl_ref_consistency_v1",
]);

export function validateFlowImageRequest(
  req: FlowImageGenerationRequest,
  host: { hasNvidiaCuda: boolean; dedicatedVramGb: number; comfyUiReachable: boolean },
): { valid: boolean; errors: string[]; reasonCode?: "hardware_insufficient" | "license_restricted" | "runtime_unavailable" | "invalid_input" } {
  const errors: string[] = [];
  if (!COMFYUI_ALLOWED_WORKFLOWS.has(req.workflowTemplateId)) {
    return { valid: false, errors: [`Untrusted or unsupported workflow template "${req.workflowTemplateId}".`], reasonCode: "invalid_input" };
  }
  if (!req.prompt || req.prompt.trim().length < 3) {
    errors.push("Prompt must contain at least 3 characters.");
  }
  if (req.width < 256 || req.height < 256 || req.width > 2048 || req.height > 2048 || req.width % 8 !== 0 || req.height % 8 !== 0) {
    errors.push("Dimensions must be divisible by 8 and between 256 and 2048 pixels.");
  }
  if (req.steps < 1 || req.steps > 50) {
    errors.push("Inference steps must be between 1 and 50.");
  }
  if (errors.length > 0) return { valid: false, errors, reasonCode: "invalid_input" };

  const model = getManagedModelById(req.modelId);
  if (!model) {
    return { valid: false, errors: [`Unknown model "${req.modelId}".`], reasonCode: "invalid_input" };
  }
  const lic = checkModelLicensePermission(model, { commercialSaasMode: req.commercialSaasMode ?? true });
  if (!lic.permitted) {
    return { valid: false, errors: [lic.reason], reasonCode: "license_restricted" };
  }
  if (!host.hasNvidiaCuda || host.dedicatedVramGb < model.minVramGb) {
    return {
      valid: false,
      errors: [`${model.officialName} requires >=${model.minVramGb}GB CUDA VRAM (local host has ${host.dedicatedVramGb}GB).`],
      reasonCode: "hardware_insufficient",
    };
  }
  if (!host.comfyUiReachable) {
    return {
      valid: false,
      errors: ["ComfyUI worker is not running on loopback http://127.0.0.1:8188."],
      reasonCode: "runtime_unavailable",
    };
  }
  return { valid: true, errors: [] };
}
