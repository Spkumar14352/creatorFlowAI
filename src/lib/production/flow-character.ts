/**
 * Phase 06 — FlowCharacter Identity & Reference Consistency Spec (§16).
 *
 * Truthfulness rules:
 *  - Preserves character Bible identity traits, versions, reference images,
 *    and multi-angle generation plans (front, side, 3/4, expressions, scenes).
 *  - NEVER fabricates character similarity percentages.
 */
import type { FlowImageGenerationRequest } from "./flow-image";

export type CharacterReferencePose = "front" | "side" | "three_quarter" | "happy" | "serious" | "in_scene";

export type FlowCharacterConsistencyPlan = {
  characterId: string;
  characterName: string;
  version: number;
  baseAppearancePrompt: string;
  clothingLock: string;
  approvedReferenceAssetIds: string[];
  shotPlans: Array<{
    pose: CharacterReferencePose;
    imageRequest: FlowImageGenerationRequest;
  }>;
  trainingStatus: "reference_conditioning_only" | "lora_requires_separate_approval";
  similarityMetricNote: string;
};

export function buildCharacterMultiAnglePlan(input: {
  characterId: string;
  characterName: string;
  version: number;
  appearance: string;
  clothing: string;
  referenceUrls: string[];
  seed?: number;
}): FlowCharacterConsistencyPlan {
  const seed = input.seed ?? 42010;
  const poses: Array<{ pose: CharacterReferencePose; framing: string }> = [
    { pose: "front", framing: "centered front portrait, neutral studio lighting" },
    { pose: "side", framing: "90-degree side profile portrait, clean rim light" },
    { pose: "three_quarter", framing: "three-quarter view editorial framing, calm studio background" },
    { pose: "happy", framing: "warm natural smile, front three-quarter view" },
    { pose: "in_scene", framing: "medium wide cinematic shot working at creative studio desk" },
  ];

  return {
    characterId: input.characterId,
    characterName: input.characterName,
    version: input.version,
    baseAppearancePrompt: input.appearance,
    clothingLock: input.clothing,
    approvedReferenceAssetIds: input.referenceUrls,
    trainingStatus: "reference_conditioning_only",
    similarityMetricNote:
      "Consistency validated by human visual review and reference provenance — synthetic % similarity scores are omitted.",
    shotPlans: poses.map((p, idx) => ({
      pose: p.pose,
      imageRequest: {
        modelId: "bfl:flux.1-schnell",
        workflowTemplateId: "sdxl_ref_consistency_v1",
        operation: "reference_guided",
        prompt: `${input.characterName}, ${input.appearance}, wearing ${input.clothing}, ${p.framing}, consistent character features`,
        negativePrompt: "deformed, mismatched clothing, extra limbs, text watermark",
        width: 1024,
        height: 1024,
        steps: 8,
        seed: seed + idx,
        referenceImageUrls: input.referenceUrls,
        commercialSaasMode: true,
      },
    })),
  };
}
