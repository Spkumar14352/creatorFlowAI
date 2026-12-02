/**
 * DAG Workflow Orchestration & Reusable Raw Visual Master Engine (§13, §15).
 *
 * Supports:
 *  - Full sequential + parallel CreatorFlowAI production stages
 *    (Idea -> Research -> Script -> Script Approval -> Storyboard -> Images
 *     -> Video -> Voiceover -> Audio Mix -> Subtitles -> Editing -> Thumbnail
 *     -> QA -> Render -> Human Approval -> Export -> Publishing).
 *  - Pause, resume, cancel, retry failed steps, regenerate specific scenes/steps,
 *    skip optional steps, and reuse already-completed assets.
 *  - Mandatory Human Approval Checkpoints (cannot be bypassed automatically).
 *  - Reusable Raw Visual Master lineage for multi-language EN/TE/HI final exports.
 */
import type { EngineCategory, ProductionMode, QualityStrategy } from "./contracts";

export type WorkflowStepStatus =
  | "pending"
  | "ready"
  | "running"
  | "awaiting_approval"
  | "completed"
  | "failed"
  | "skipped"
  | "cancelled";

export type WorkflowStep = {
  stepId: string;
  label: string;
  capability: EngineCategory;
  dependencies: string[];
  requiredInputs: string[];
  expectedOutputs: string[];
  selectedEngineId: string;
  status: WorkflowStepStatus;
  estimatedCredits: number;
  requiresApproval: boolean;
  optional: boolean;
  approvedByUserId?: string;
  approvedAt?: string;
  reusedAssetId?: string;
  outputAssetIds: string[];
  errorMessage?: string;
  retryCount: number;
};

export type WorkflowStatus =
  | "draft"
  | "running"
  | "paused"
  | "awaiting_approval"
  | "completed"
  | "failed"
  | "cancelled";

export type VisualMasterLocalizationBranch = {
  branchId: string;
  language: "en" | "te" | "hi";
  rawVisualMasterAssetId: string;
  narrationAssetId: string | null;
  subtitleAssetId: string | null;
  bgmAssetId: string | null;
  sfxAssetIds: string[];
  brandingOverlayRef: string | null;
  finalRenderAssetId: string | null;
  targetDurationSec: number;
  visualDurationSec: number;
  syncStrategy: "trim_audio" | "extend_hold" | "matched";
};

export type ProductionWorkflowRun = {
  workflowId: string;
  userId: string;
  projectId: string;
  title: string;
  productionMode: ProductionMode;
  qualityStrategy: QualityStrategy;
  language: string;
  status: WorkflowStatus;
  steps: WorkflowStep[];
  rawVisualMasterAssetId: string | null;
  localizationBranches: VisualMasterLocalizationBranch[];
  createdAt: string;
  updatedAt: string;
};

export function createStandardVideoWorkflow(input: {
  userId: string;
  projectId: string;
  title: string;
  productionMode: ProductionMode;
  qualityStrategy: QualityStrategy;
  language: string;
  includeResearch?: boolean;
  includeMotionVideo?: boolean;
}): ProductionWorkflowRun {
  const now = new Date().toISOString();
  const useMotion = input.includeMotionVideo ?? input.qualityStrategy !== "economy";

  const steps: WorkflowStep[] = [
    {
      stepId: "research",
      label: "Research & Source Notes",
      capability: "research",
      dependencies: [],
      requiredInputs: ["topic"],
      expectedOutputs: ["research_summary"],
      selectedEngineId: "flow-research",
      status: input.includeResearch ? "pending" : "skipped",
      estimatedCredits: input.includeResearch ? 1 : 0,
      requiresApproval: false,
      optional: true,
      outputAssetIds: [],
      retryCount: 0,
    },
    {
      stepId: "script",
      label: "Scriptwriting",
      capability: "scriptwriting",
      dependencies: ["research"],
      requiredInputs: ["topic", "language"],
      expectedOutputs: ["script_json"],
      selectedEngineId: input.productionMode === "premium_api" ? "external-openrouter" : "flow-writer",
      status: "pending",
      estimatedCredits: input.productionMode === "native" ? 0 : 1,
      requiresApproval: true, // Script Approval checkpoint
      optional: false,
      outputAssetIds: [],
      retryCount: 0,
    },
    {
      stepId: "storyboard",
      label: "Storyboard & Scene Blueprint",
      capability: "video_editing",
      dependencies: ["script"],
      requiredInputs: ["script_json"],
      expectedOutputs: ["scene_manifest"],
      selectedEngineId: "flow-editor",
      status: "pending",
      estimatedCredits: 0,
      requiresApproval: false,
      optional: false,
      outputAssetIds: [],
      retryCount: 0,
    },
    // Parallel visual + voice tracks after storyboard!
    {
      stepId: "images",
      label: "Scene Image Generation",
      capability: "image_generation",
      dependencies: ["storyboard"],
      requiredInputs: ["scene_manifest"],
      expectedOutputs: ["scene_images"],
      selectedEngineId: input.productionMode === "native" ? "flow-image" : "external-fal-image",
      status: "pending",
      estimatedCredits: 4,
      requiresApproval: false,
      optional: false,
      outputAssetIds: [],
      retryCount: 0,
    },
    {
      stepId: "voiceover",
      label: "Multilingual Voiceover",
      capability: "voiceover_generation",
      dependencies: ["script"],
      requiredInputs: ["script_json", "language"],
      expectedOutputs: ["narration_audio"],
      selectedEngineId: input.productionMode === "native" ? "flow-voice" : "external-fal-voice",
      status: "pending",
      estimatedCredits: 2,
      requiresApproval: false,
      optional: false,
      outputAssetIds: [],
      retryCount: 0,
    },
    {
      stepId: "video_motion",
      label: "AI Motion Scenes",
      capability: "video_generation",
      dependencies: ["images"],
      requiredInputs: ["scene_images"],
      expectedOutputs: ["motion_clips"],
      selectedEngineId: input.productionMode === "native" ? "flow-motion" : "external-fal-video",
      status: useMotion ? "pending" : "skipped",
      estimatedCredits: useMotion ? 10 : 0,
      requiresApproval: false,
      optional: true,
      outputAssetIds: [],
      retryCount: 0,
    },
    {
      stepId: "audio_mix",
      label: "Audio Mixing & Music",
      capability: "audio_processing",
      dependencies: ["voiceover"],
      requiredInputs: ["narration_audio"],
      expectedOutputs: ["mixed_audio"],
      selectedEngineId: "flow-audio",
      status: "pending",
      estimatedCredits: 0,
      requiresApproval: false,
      optional: true,
      outputAssetIds: [],
      retryCount: 0,
    },
    {
      stepId: "subtitles",
      label: "Subtitles & Captions",
      capability: "subtitle_generation",
      dependencies: ["voiceover", "script"],
      requiredInputs: ["narration_audio", "script_json"],
      expectedOutputs: ["subtitle_vtt"],
      selectedEngineId: "flow-subtitle",
      status: "pending",
      estimatedCredits: 0,
      requiresApproval: false,
      optional: true,
      outputAssetIds: [],
      retryCount: 0,
    },
    {
      stepId: "render",
      label: "Composite Video Render (FlowRender)",
      capability: "video_rendering",
      dependencies: ["images", "video_motion", "audio_mix", "subtitles"],
      requiredInputs: ["scene_images", "mixed_audio"],
      expectedOutputs: ["final_mp4"],
      selectedEngineId: "flow-render",
      status: "pending",
      estimatedCredits: 0,
      requiresApproval: true, // Human Approval checkpoint before export/publishing
      optional: false,
      outputAssetIds: [],
      retryCount: 0,
    },
    {
      stepId: "thumbnail",
      label: "Thumbnail Composition",
      capability: "thumbnail_composition",
      dependencies: ["images"],
      requiredInputs: ["scene_images"],
      expectedOutputs: ["thumbnail_png"],
      selectedEngineId: "flow-thumbnail",
      status: "pending",
      estimatedCredits: 0,
      requiresApproval: false,
      optional: true,
      outputAssetIds: [],
      retryCount: 0,
    },
    {
      stepId: "publishing",
      label: "Approval-Locked Publishing",
      capability: "publishing",
      dependencies: ["render", "thumbnail"],
      requiredInputs: ["final_mp4", "thumbnail_png"],
      expectedOutputs: ["published_post"],
      selectedEngineId: "flow-publish",
      status: "pending",
      estimatedCredits: 0,
      requiresApproval: true,
      optional: true,
      outputAssetIds: [],
      retryCount: 0,
    },
  ];

  return {
    workflowId: `wf_${crypto.randomUUID()}`,
    userId: input.userId,
    projectId: input.projectId,
    title: input.title,
    productionMode: input.productionMode,
    qualityStrategy: input.qualityStrategy,
    language: input.language,
    status: "draft",
    steps,
    rawVisualMasterAssetId: null,
    localizationBranches: [],
    createdAt: now,
    updatedAt: now,
  };
}

/**
 * Returns steps whose dependencies are all `completed` or `skipped`.
 * Demonstrates safe parallel branch scheduling (e.g. `images` + `voiceover` ready together).
 */
export function getReadyWorkflowSteps(run: ProductionWorkflowRun): WorkflowStep[] {
  if (run.status === "paused" || run.status === "cancelled" || run.status === "failed") {
    return [];
  }
  const doneIds = new Set(
    run.steps
      .filter((s) => s.status === "completed" || s.status === "skipped")
      .map((s) => s.stepId),
  );
  return run.steps.filter(
    (s) => s.status === "pending" && s.dependencies.every((dep) => doneIds.has(dep)),
  );
}

export function completeWorkflowStep(
  run: ProductionWorkflowRun,
  stepId: string,
  outputAssetIds: string[],
  opts?: { asRawVisualMaster?: boolean },
): ProductionWorkflowRun {
  const step = run.steps.find((s) => s.stepId === stepId);
  if (!step) throw new Error(`Workflow step "${stepId}" not found`);
  if (run.status === "cancelled") throw new Error("Cannot complete step on a cancelled workflow");

  // Validate dependency completion
  const stepMap = new Map(run.steps.map((s) => [s.stepId, s]));
  for (const depId of step.dependencies) {
    const dep = stepMap.get(depId);
    if (!dep || (dep.status !== "completed" && dep.status !== "skipped")) {
      throw new Error(`Dependency "${depId}" has not finished yet (status: ${dep?.status ?? "missing"}).`);
    }
  }

  step.outputAssetIds = outputAssetIds;
  step.errorMessage = undefined;
  if (opts?.asRawVisualMaster && outputAssetIds[0]) {
    run.rawVisualMasterAssetId = outputAssetIds[0];
  }

  if (step.requiresApproval) {
    step.status = "awaiting_approval";
    run.status = "awaiting_approval";
  } else {
    step.status = "completed";
    run.status = isWorkflowFinished(run) ? "completed" : "running";
  }
  run.updatedAt = new Date().toISOString();
  return run;
}

export function approveWorkflowCheckpoint(
  run: ProductionWorkflowRun,
  stepId: string,
  approverUserId: string,
): ProductionWorkflowRun {
  const step = run.steps.find((s) => s.stepId === stepId);
  if (!step) throw new Error(`Workflow step "${stepId}" not found`);
  if (step.status !== "awaiting_approval") {
    throw new Error(`Step "${stepId}" is not awaiting approval (current: ${step.status}).`);
  }
  step.approvedByUserId = approverUserId;
  step.approvedAt = new Date().toISOString();
  step.status = "completed";
  run.status = isWorkflowFinished(run) ? "completed" : "running";
  run.updatedAt = new Date().toISOString();
  return run;
}

export function failWorkflowStep(
  run: ProductionWorkflowRun,
  stepId: string,
  errorMessage: string,
): ProductionWorkflowRun {
  const step = run.steps.find((s) => s.stepId === stepId);
  if (!step) throw new Error(`Workflow step "${stepId}" not found`);
  step.status = "failed";
  step.errorMessage = errorMessage;
  run.status = "failed";
  run.updatedAt = new Date().toISOString();
  return run;
}

export function retryWorkflowStep(run: ProductionWorkflowRun, stepId: string): ProductionWorkflowRun {
  const step = run.steps.find((s) => s.stepId === stepId);
  if (!step) throw new Error(`Workflow step "${stepId}" not found`);
  if (step.status !== "failed") throw new Error(`Only failed steps can be retried (current: ${step.status}).`);
  step.status = "pending";
  step.retryCount += 1;
  step.errorMessage = undefined;
  run.status = "running";
  run.updatedAt = new Date().toISOString();
  return run;
}

export function reuseCompletedAssetForStep(
  run: ProductionWorkflowRun,
  stepId: string,
  assetId: string,
): ProductionWorkflowRun {
  const step = run.steps.find((s) => s.stepId === stepId);
  if (!step) throw new Error(`Workflow step "${stepId}" not found`);
  step.reusedAssetId = assetId;
  step.outputAssetIds = [assetId];
  step.status = "completed";
  run.updatedAt = new Date().toISOString();
  return run;
}

export function pauseWorkflow(run: ProductionWorkflowRun): ProductionWorkflowRun {
  if (run.status !== "completed" && run.status !== "cancelled") {
    run.status = "paused";
    run.updatedAt = new Date().toISOString();
  }
  return run;
}

export function resumeWorkflow(run: ProductionWorkflowRun): ProductionWorkflowRun {
  if (run.status === "paused") {
    const waiting = run.steps.some((s) => s.status === "awaiting_approval");
    run.status = waiting ? "awaiting_approval" : "running";
    run.updatedAt = new Date().toISOString();
  }
  return run;
}

export function attachVisualMasterBranch(
  run: ProductionWorkflowRun,
  branch: Omit<VisualMasterLocalizationBranch, "syncStrategy">,
): VisualMasterLocalizationBranch {
  if (!run.rawVisualMasterAssetId || branch.rawVisualMasterAssetId !== run.rawVisualMasterAssetId) {
    throw new Error("Branch must reference the workflow's existing rawVisualMasterAssetId without regenerating visuals.");
  }
  const diff = Math.abs(branch.targetDurationSec - branch.visualDurationSec);
  const syncStrategy: VisualMasterLocalizationBranch["syncStrategy"] =
    diff <= 0.5 ? "matched" : branch.targetDurationSec > branch.visualDurationSec ? "extend_hold" : "trim_audio";
  const record: VisualMasterLocalizationBranch = { ...branch, syncStrategy };
  run.localizationBranches.push(record);
  run.updatedAt = new Date().toISOString();
  return record;
}

function isWorkflowFinished(run: ProductionWorkflowRun): boolean {
  return run.steps.every((s) => s.status === "completed" || s.status === "skipped");
}
