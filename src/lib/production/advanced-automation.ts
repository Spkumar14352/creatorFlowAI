/**
 * Phase 15 — Advanced AI Orchestrator, Intelligent Content Factory, Topic-to-30-Episode Planner,
 * Workflow Dry-Run Modes (Manual/Assisted/Autopilot), Multilingual Visual Master Reuse,
 * Deterministic Content Repurposing, and Emergency Shutdown Controls (§§7–16, §§31–34).
 *
 * Security & Cost Invariants:
 *  - Prevents privilege escalation, shell execution, unbudgeted execution, and auto-publishing.
 *  - Autopilot MUST present a verified dry-run summary & obtain explicit approval before activating.
 *  - Deterministic repurposing & Visual Master localization cost 0 AI generation credits.
 *  - Emergency shutdown immediately stops all subsequent task launches while preserving financial/asset history.
 */

import {
  AGENT_REGISTRY_25,
  validateAgentPermissions,
  type AgentRegistryEntry,
} from "./agent-control-center";
import { validateWorkflowDefinition, type PrebuiltWorkflowTemplate } from "./flow-automation-v2";
import { addClip, createTimelineComposition, type TimelineComposition } from "./flow-editor";
import { sanitizeExternalVaultText, type VaultResource } from "./virtual-vault";

// ---------------------------------------------------------------------------
// §7–§8 Structured Agent Task Delegation & DAG Orchestrator
// ---------------------------------------------------------------------------

export type WorkflowExecutionMode = "manual" | "assisted" | "autopilot";

export type AgentTaskStatus =
  | "pending"
  | "running"
  | "awaiting_approval"
  | "completed"
  | "failed"
  | "blocked_budget"
  | "blocked_privilege"
  | "paused_emergency"
  | "cancelled";

export type AgentTaskContract = {
  taskId: string;
  workflowId: string;
  agentCode: string;
  workspaceId: string;
  projectId: string;
  dependsOnTaskIds: string[];
  inputRefs: string[];
  expectedOutputSchema: string;
  allowedTools: string[];
  allowedDataScope: "workspace_scoped";
  selectedEngine: string;
  selectedProvider: string;
  maxBudgetCredits: number;
  timeoutMs: number;
  retryLimit: number;
  requiresApproval: boolean;
  outputRefs: string[];
  status: AgentTaskStatus;
};

export type OrchestrationWorkflowRun = {
  workflowId: string;
  workspaceId: string;
  projectId: string;
  mode: WorkflowExecutionMode;
  maxBudgetCredits: number;
  spentBudgetCredits: number;
  status: "dry_run_ready" | "running" | "paused_approval" | "paused_emergency" | "completed" | "cancelled";
  tasks: AgentTaskContract[];
  auditLog: string[];
  createdAtIso: string;
};

// ---------------------------------------------------------------------------
// §33 Emergency Controls Controller
// ---------------------------------------------------------------------------

export function createAutomationEmergencyController() {
  let globalAutomationPaused = false;
  let publishingPaused = false;
  let commentAutomationDisabled = false;
  const pausedWorkflowIds = new Set<string>();
  const disabledAgentCodes = new Set<string>();
  const disabledProviders = new Set<string>();
  const disabledModelIds = new Set<string>();
  const revokedResourceRuleIds = new Set<string>();
  const adminActionLog: Array<{ action: string; target: string; atIso: string }> = [];

  function log(action: string, target: string) {
    adminActionLog.unshift({ action, target, atIso: new Date().toISOString() });
  }

  return {
    pauseAllAutomation: (paused: boolean) => {
      globalAutomationPaused = paused;
      log(paused ? "pause_all_automation" : "resume_all_automation", "global");
    },
    pauseWorkflow: (workflowId: string) => {
      pausedWorkflowIds.add(workflowId);
      log("pause_workflow", workflowId);
    },
    resumeWorkflow: (workflowId: string) => {
      pausedWorkflowIds.delete(workflowId);
      log("resume_workflow", workflowId);
    },
    disableAgent: (agentCode: string) => {
      disabledAgentCodes.add(agentCode);
      log("disable_agent", agentCode);
    },
    disableProvider: (provider: string) => {
      disabledProviders.add(provider.toLowerCase());
      log("disable_provider", provider);
    },
    disableModel: (modelId: string) => {
      disabledModelIds.add(modelId);
      log("disable_model", modelId);
    },
    pauseScheduledPublishing: (paused: boolean) => {
      publishingPaused = paused;
      log(paused ? "pause_publishing" : "resume_publishing", "global");
    },
    disableCommentAutomation: (disabled: boolean) => {
      commentAutomationDisabled = disabled;
      log(disabled ? "disable_comments" : "enable_comments", "global");
    },
    revokeResourceRule: (ruleId: string) => {
      revokedResourceRuleIds.add(ruleId);
      log("revoke_resource_rule", ruleId);
    },
    canRunTask: (input: { workflowId: string; agentCode: string; provider: string; modelId?: string }) => {
      if (globalAutomationPaused) return { allowed: false as const, reason: "Global automation emergency pause is active." };
      if (pausedWorkflowIds.has(input.workflowId)) return { allowed: false as const, reason: `Workflow "${input.workflowId}" is paused.` };
      if (disabledAgentCodes.has(input.agentCode)) return { allowed: false as const, reason: `Agent "${input.agentCode}" is disabled.` };
      if (disabledProviders.has(input.provider.toLowerCase())) return { allowed: false as const, reason: `Provider "${input.provider}" is disabled.` };
      if (input.modelId && disabledModelIds.has(input.modelId)) return { allowed: false as const, reason: `Model "${input.modelId}" is disabled.` };
      return { allowed: true as const };
    },
    isPublishingPaused: () => publishingPaused || globalAutomationPaused,
    isCommentAutomationDisabled: () => commentAutomationDisabled || globalAutomationPaused,
    isRuleRevoked: (ruleId: string) => revokedResourceRuleIds.has(ruleId),
    getAuditLog: () => [...adminActionLog],
  };
}

export type WorkflowDryRunSummary = {
  valid: boolean;
  errors: string[];
  mode: WorkflowExecutionMode;
  plannedTasks: Array<{ taskId: string; label: string; agentCode: string; engineId: string; estCredits: number; approvalGate: boolean }>;
  selectedProviders: string[];
  estimatedMaxCredits: number;
  requiredPermissions: string[];
  expectedOutputs: string[];
  approvalCheckpoints: string[];
  requiresExplicitAuthorizationForAutopilot: boolean;
};

export function simulateWorkflowDryRun(input: {
  template: PrebuiltWorkflowTemplate;
  mode: WorkflowExecutionMode;
  availableCredits: number;
}): WorkflowDryRunSummary {
  const dag = validateWorkflowDefinition(input.template.nodes, input.template.maxBudgetCredits);
  const errors = [...dag.errors];
  const agentMap = new Map<string, AgentRegistryEntry>(AGENT_REGISTRY_25.map((a) => [a.code, a]));

  const plannedTasks = input.template.nodes.map((n) => {
    const ag = agentMap.get(n.agentId);
    return {
      taskId: n.nodeId,
      label: n.label,
      agentCode: n.agentId,
      engineId: n.engineId,
      estCredits: n.estimatedCredits,
      approvalGate: n.requiresHumanApproval || Boolean(ag?.requiresHumanApprovalOnOutput),
    };
  });

  const totalEst = plannedTasks.reduce((s, t) => s + t.estCredits, 0);
  if (totalEst > input.availableCredits) {
    errors.push(`Estimated max cost (${totalEst} credits) exceeds available balance (${input.availableCredits}).`);
  }

  return {
    valid: errors.length === 0,
    errors,
    mode: input.mode,
    plannedTasks,
    selectedProviders: [...new Set(input.template.nodes.map((n) => n.engineId))],
    estimatedMaxCredits: totalEst,
    requiredPermissions: ["read_project", "write_draft", "queue_media_job"],
    expectedOutputs: plannedTasks.map((t) => `${t.taskId}_output`),
    approvalCheckpoints: plannedTasks.filter((t) => t.approvalGate).map((t) => t.label),
    requiresExplicitAuthorizationForAutopilot: input.mode === "autopilot",
  };
}

export function createAdvancedOrchestrator(
  emergency: ReturnType<typeof createAutomationEmergencyController> = createAutomationEmergencyController(),
) {
  const runs = new Map<string, OrchestrationWorkflowRun>();

  function startRun(input: {
    workflowId: string;
    workspaceId: string;
    projectId: string;
    template: PrebuiltWorkflowTemplate;
    mode: WorkflowExecutionMode;
    maxBudgetCredits: number;
    autopilotExplicitlyAuthorized?: boolean;
  }): { ok: true; run: OrchestrationWorkflowRun } | { ok: false; error: string } {
    if (input.mode === "autopilot" && !input.autopilotExplicitlyAuthorized) {
      return { ok: false, error: "Autopilot mode requires explicit dry-run authorization before activation." };
    }
    const dry = simulateWorkflowDryRun({
      template: input.template,
      mode: input.mode,
      availableCredits: input.maxBudgetCredits,
    });
    if (!dry.valid) {
      return { ok: false, error: dry.errors.join("; ") };
    }

    const agentMap = new Map(AGENT_REGISTRY_25.map((a) => [a.code, a]));
    const tasks: AgentTaskContract[] = [];

    for (const node of input.template.nodes) {
      const ag = agentMap.get(node.agentId);
      const priv = validateAgentPermissions(ag?.permissions ?? []);
      if (!priv.allowed) return { ok: false, error: priv.violation ?? "Forbidden agent privilege." };

      tasks.push({
        taskId: `${input.workflowId}::${node.nodeId}`,
        workflowId: input.workflowId,
        agentCode: node.agentId,
        workspaceId: input.workspaceId,
        projectId: input.projectId,
        dependsOnTaskIds: node.dependsOn.map((d) => `${input.workflowId}::${d}`),
        inputRefs: node.dependsOn.length ? node.dependsOn.map((d) => `${d}_artifact`) : ["project_brief"],
        expectedOutputSchema: `${node.engineId}_v2_json`,
        allowedTools: [...(ag?.permissions ?? ["read_project"])],
        allowedDataScope: "workspace_scoped",
        selectedEngine: node.engineId,
        selectedProvider: ag?.defaultModel ?? "deterministic",
        maxBudgetCredits: node.estimatedCredits,
        timeoutMs: 60_000,
        retryLimit: ag?.maxRetries ?? 1,
        requiresApproval: node.requiresHumanApproval || Boolean(ag?.requiresHumanApprovalOnOutput),
        outputRefs: [],
        status: "pending",
      });
    }

    const run: OrchestrationWorkflowRun = {
      workflowId: input.workflowId,
      workspaceId: input.workspaceId,
      projectId: input.projectId,
      mode: input.mode,
      maxBudgetCredits: input.maxBudgetCredits,
      spentBudgetCredits: 0,
      status: "running",
      tasks,
      auditLog: [`Started ${input.mode} workflow (${tasks.length} DAG tasks)`],
      createdAtIso: new Date().toISOString(),
    };
    runs.set(input.workflowId, run);
    return { ok: true, run };
  }

  function advanceNextWave(input: {
    workflowId: string;
    requestingWorkspaceId: string;
    humanApprovedTaskIds?: string[];
  }): OrchestrationWorkflowRun {
    const run = runs.get(input.workflowId);
    if (!run) throw new Error(`Workflow run not found: ${input.workflowId}`);
    if (run.workspaceId !== input.requestingWorkspaceId) {
      throw new Error("SECURITY: Cross-workspace workflow access denied.");
    }
    if (run.status === "cancelled") return run;

    const approvedSet = new Set(input.humanApprovedTaskIds ?? []);
    const completedIds = new Set(run.tasks.filter((t) => t.status === "completed").map((t) => t.taskId));

    for (const task of run.tasks) {
      if (task.status === "completed" || task.status === "cancelled") continue;

      if (task.status === "awaiting_approval" && !approvedSet.has(task.taskId)) {
        run.status = "paused_approval";
        continue;
      }

      const depsReady = task.dependsOnTaskIds.every((d) => completedIds.has(d));
      if (!depsReady) continue;

      const emCheck = emergency.canRunTask({
        workflowId: run.workflowId,
        agentCode: task.agentCode,
        provider: task.selectedProvider,
      });
      if (!emCheck.allowed) {
        task.status = "paused_emergency";
        run.status = "paused_emergency";
        run.auditLog.push(`Paused ${task.taskId}: ${emCheck.reason}`);
        continue;
      }

      if (run.spentBudgetCredits + task.maxBudgetCredits > run.maxBudgetCredits) {
        task.status = "blocked_budget";
        run.auditLog.push(`Blocked ${task.taskId}: exceeds max budget (${run.maxBudgetCredits})`);
        continue;
      }

      if (task.requiresApproval && !approvedSet.has(task.taskId)) {
        task.status = "awaiting_approval";
        run.status = "paused_approval";
        run.auditLog.push(`Paused at human approval gate: ${task.taskId}`);
        continue;
      }

      task.status = "completed";
      task.outputRefs = [`${task.taskId}::verified_artifact`];
      run.spentBudgetCredits += task.maxBudgetCredits;
      run.auditLog.push(`Completed ${task.taskId} (${task.selectedEngine})`);
      completedIds.add(task.taskId);
    }

    if (run.tasks.every((t) => t.status === "completed")) {
      run.status = "completed";
    } else if (run.tasks.some((t) => t.status === "paused_emergency")) {
      run.status = "paused_emergency";
    }
    return run;
  }

  return { startRun, advanceNextWave, getRun: (id: string) => runs.get(id) ?? null };
}

// ---------------------------------------------------------------------------
// §§9–11 Intelligent Content Factory & 30-Episode Vault/Topic Series Planner
// ---------------------------------------------------------------------------

export type ContentFactoryConfig = {
  factoryId: string;
  userId: string;
  name: string;
  niche: string;
  targetAudience: string;
  languages: Array<"en" | "te" | "hi">;
  platforms: string[];
  episodeDurationSec: number;
  episodeCount: number;
  mode: WorkflowExecutionMode;
  maxCreditsPerEpisode: number;
  dailySpendingLimitUsd: number;
  monthlySpendingLimitUsd: number;
  autoGenerateEpisodes: false; // Strictly editable draft plan only (§10)
};

export type PlannedEpisodeProjectDraft = {
  episodeNumber: number;
  draftProjectId: string;
  idempotencyKey: string;
  title: string;
  sourceUrl: string | null;
  sourceLicense: string | null;
  sourceProvenance: string;
  scriptOutline: string[];
  storyboardShots: number;
  thumbnailConcept: string;
  estimatedCredits: number;
  approvalStatus: "pending_user_review" | "approved_to_queue";
};

export function planContentFactoryEpisodes(input: {
  config: ContentFactoryConfig;
  topicOrVaultResources: Array<
    Pick<VaultResource, "resourceId" | "title" | "url" | "type" | "repoMetadata">
  >;
}): { config: ContentFactoryConfig; totalEstimatedCredits: number; episodes: PlannedEpisodeProjectDraft[] } {
  const count = Math.max(1, Math.min(30, input.config.episodeCount));
  const episodes: PlannedEpisodeProjectDraft[] = [];
  const seenKeys = new Set<string>();

  for (let i = 0; i < count; i += 1) {
    const res = input.topicOrVaultResources[i % Math.max(1, input.topicOrVaultResources.length)];
    const cleanTitle = res ? sanitizeExternalVaultText(res.title).slice(0, 90) : `${input.config.niche} Episode ${i + 1}`;
    const idem = `${input.config.factoryId}::ep_${i + 1}`;
    if (seenKeys.has(idem)) continue;
    seenKeys.add(idem);

    episodes.push({
      episodeNumber: i + 1,
      draftProjectId: `proj_${input.config.factoryId}_ep${(i + 1).toString().padStart(2, "0")}`,
      idempotencyKey: idem,
      title: `Ep ${(i + 1).toString().padStart(2, "0")}: ${cleanTitle}`,
      sourceUrl: res?.url ?? null,
      sourceLicense: res?.repoMetadata?.licenseHint ?? "Verify official license before commercial reuse",
      sourceProvenance: res ? `Virtual Vault (${res.type})` : `Topic Plan (${input.config.niche})`,
      scriptOutline: [
        `Hook: Practical problem solved by ${cleanTitle}`,
        "Step-by-step demonstration using verified workflow",
        "Limitations, attribution & Call-to-Action (TOOLS resource link)",
      ],
      storyboardShots: 5,
      thumbnailConcept: `High-contrast split visual featuring "${cleanTitle.slice(0, 28)}"`,
      estimatedCredits: Math.min(input.config.maxCreditsPerEpisode, 6),
      approvalStatus: "pending_user_review",
    });
  }

  return {
    config: { ...input.config, autoGenerateEpisodes: false },
    totalEstimatedCredits: episodes.reduce((s, e) => s + e.estimatedCredits, 0),
    episodes,
  };
}

// ---------------------------------------------------------------------------
// §§15–16 Multilingual Master Reuse & Deterministic Content Repurposing
// ---------------------------------------------------------------------------

export function buildMultilingualMasterVariants(input: {
  masterVisualAssetId: string;
  projectId: string;
  baseDurationMs: number;
  languageAudioDurationsMs: Partial<Record<"en" | "te" | "hi", number>>;
}): Array<{
  language: "en" | "te" | "hi";
  timeline: TimelineComposition;
  adjustedDurationMs: number;
  reusesMasterVisualAssetId: string;
  extraVisualRenderCredits: 0;
  humanLanguageReviewRequired: true;
}> {
  const langs: Array<"en" | "te" | "hi"> = ["en", "te", "hi"];
  return langs.map((lang) => {
    const dur = Math.max(2000, Math.round(input.languageAudioDurationsMs[lang] ?? input.baseDurationMs));
    let comp = createTimelineComposition({
      id: `cmp_${input.projectId}_${lang}`,
      projectId: input.projectId,
      title: `${input.projectId} [${lang.toUpperCase()} Track]`,
      rawVisualMasterId: input.masterVisualAssetId,
      language: lang,
    });
    const vid = comp.tracks.find((t) => t.kind === "video")!;
    const vo = comp.tracks.find((t) => t.kind === "voiceover")!;
    comp = addClip(comp, {
      id: `master_vis_${lang}`,
      trackId: vid.id,
      kind: "video",
      label: "Locked Raw Visual Master",
      sourceAssetId: input.masterVisualAssetId,
      sourceKind: "video",
      sourcePath: `/vault/masters/${input.masterVisualAssetId}.mp4`,
      startMs: 0,
      durationMs: dur,
    });
    comp = addClip(comp, {
      id: `vo_${lang}`,
      trackId: vo.id,
      kind: "voiceover",
      label: `${lang.toUpperCase()} Voiceover`,
      sourceKind: "audio",
      sourcePath: `/audio/${input.projectId}_${lang}.wav`,
      startMs: 0,
      durationMs: dur,
      language: lang,
    });
    return {
      language: lang,
      timeline: comp,
      adjustedDurationMs: dur,
      reusesMasterVisualAssetId: input.masterVisualAssetId,
      extraVisualRenderCredits: 0,
      humanLanguageReviewRequired: true,
    };
  });
}

export function repurposeLongFormProject(input: {
  sourceProjectId: string;
  sourceTitle: string;
  highlightStartSec: number;
  highlightEndSec: number;
  importantVisualSubjectCentered: boolean;
}) {
  const clipDuration = Math.max(5, input.highlightEndSec - input.highlightStartSec);
  const framingWarning = input.importantVisualSubjectCentered
    ? null
    : "Review 9:16 safe-zone crop manually before exporting so off-center visuals are not clipped.";

  return {
    sourceProjectId: input.sourceProjectId,
    usesPaidAiGeneration: false as const,
    extraAiCredits: 0 as const,
    framingWarning,
    derivatives: [
      { kind: "youtube_short", aspectRatio: "9:16", startSec: input.highlightStartSec, durationSec: Math.min(58, clipDuration), approvalRequired: true },
      { kind: "instagram_reel", aspectRatio: "9:16", startSec: input.highlightStartSec, durationSec: Math.min(58, clipDuration), approvalRequired: true },
      { kind: "facebook_reel", aspectRatio: "9:16", startSec: input.highlightStartSec, durationSec: Math.min(58, clipDuration), approvalRequired: true },
      { kind: "educational_carousel", aspectRatio: "1:1", slideCount: 5, sourceTitle: input.sourceTitle, approvalRequired: true },
      { kind: "linkedin_post_draft", aspectRatio: "16:9", excerptWindow: `${input.highlightStartSec}s-${input.highlightEndSec}s`, approvalRequired: true },
      { kind: "blog_newsletter_draft", aspectRatio: "16:9", sourceTitle: input.sourceTitle, approvalRequired: true },
    ],
  };
}
