/**
 * Phase 07 — FlowAutomation V2: Workflow Template Builder, Cycle/Budget Validator
 * and Prebuilt Workflows A–J (§19).
 *
 * Extends Phase 03 DAG orchestration (`./workflow-orchestrator`) without duplicating job-queue execution.
 */

export type WorkflowTriggerKind =
  | "manual"
  | "vault_collection_ready"
  | "scheduled_series_tick"
  | "comment_keyword_matched"
  | "master_render_completed";

export type WorkflowNodeDef = {
  nodeId: string;
  label: string;
  agentId: string;
  engineId: string;
  dependsOn: string[];
  estimatedCredits: number;
  requiresHumanApproval: boolean;
  optional?: boolean;
};

export type PrebuiltWorkflowTemplate = {
  code: "A" | "B" | "C" | "D" | "E" | "F" | "G" | "H" | "I" | "J";
  id: string;
  name: string;
  summary: string;
  trigger: WorkflowTriggerKind;
  maxBudgetCredits: number;
  nodes: WorkflowNodeDef[];
};

export const PREBUILT_WORKFLOWS_A_TO_J: readonly PrebuiltWorkflowTemplate[] = [
  {
    code: "A",
    id: "wf-a-idea-to-production",
    name: "Workflow A: Idea/Keyword -> Research -> Script -> Approval -> Production",
    summary: "Starts from topic/keyword, gathers local/Vault research notes, drafts script, waits for approval, then renders.",
    trigger: "manual",
    maxBudgetCredits: 25,
    nodes: [
      { nodeId: "research", label: "Research & Citations", agentId: "A04", engineId: "flow-research", dependsOn: [], estimatedCredits: 1, requiresHumanApproval: false },
      { nodeId: "seo", label: "SEO Titles & Keywords", agentId: "A05", engineId: "flow-writer", dependsOn: ["research"], estimatedCredits: 1, requiresHumanApproval: false },
      { nodeId: "script", label: "Script Draft (EN/TE/HI)", agentId: "A06", engineId: "flow-writer", dependsOn: ["research", "seo"], estimatedCredits: 2, requiresHumanApproval: true },
      { nodeId: "produce", label: "Render Final Video", agentId: "A17", engineId: "flow-render", dependsOn: ["script"], estimatedCredits: 10, requiresHumanApproval: true },
    ],
  },
  {
    code: "B",
    id: "wf-b-script-to-schedule",
    name: "Workflow B: Script -> Storyboard -> Scenes -> Voice -> Subtitles -> Render -> Approval -> Schedule",
    summary: "Full visual production pipeline with parallel scene/voice branches and final human approval before scheduling.",
    trigger: "manual",
    maxBudgetCredits: 35,
    nodes: [
      { nodeId: "script", label: "Approved Script", agentId: "A06", engineId: "flow-writer", dependsOn: [], estimatedCredits: 0, requiresHumanApproval: true },
      { nodeId: "storyboard", label: "Storyboard Blueprint", agentId: "A07", engineId: "flow-editor", dependsOn: ["script"], estimatedCredits: 0, requiresHumanApproval: false },
      { nodeId: "scenes", label: "Scene Generation", agentId: "A10", engineId: "flow-image", dependsOn: ["storyboard"], estimatedCredits: 8, requiresHumanApproval: false },
      { nodeId: "voice", label: "Voiceover Synthesis", agentId: "A13", engineId: "flow-voice", dependsOn: ["script"], estimatedCredits: 3, requiresHumanApproval: false },
      { nodeId: "subtitles", label: "Subtitles Generation", agentId: "A15", engineId: "flow-subtitle", dependsOn: ["voice"], estimatedCredits: 0, requiresHumanApproval: false },
      { nodeId: "render", label: "Final Composite Render", agentId: "A17", engineId: "flow-render", dependsOn: ["scenes", "subtitles"], estimatedCredits: 4, requiresHumanApproval: true },
      { nodeId: "schedule", label: "Queue Schedule Slot", agentId: "A20", engineId: "flow-editor", dependsOn: ["render"], estimatedCredits: 0, requiresHumanApproval: true },
    ],
  },
  {
    code: "C",
    id: "wf-c-vault-10-to-series",
    name: "Workflow C: 10 Vault Resources -> 10-Episode Content Series Plan",
    summary: "Turns 10 curated Virtual Vault links/tools/repos into a structured 10-episode production schedule.",
    trigger: "vault_collection_ready",
    maxBudgetCredits: 10,
    nodes: [
      { nodeId: "audit_vault", label: "Validate 10 Vault Resources", agentId: "A04", engineId: "flow-research", dependsOn: [], estimatedCredits: 0, requiresHumanApproval: false },
      { nodeId: "series_plan", label: "Generate 10-Episode Outlines", agentId: "A22", engineId: "flow-writer", dependsOn: ["audit_vault"], estimatedCredits: 2, requiresHumanApproval: true },
      { nodeId: "calendar_slots", label: "Assign Asia/Kolkata Schedule Slots", agentId: "A23", engineId: "flow-editor", dependsOn: ["series_plan"], estimatedCredits: 0, requiresHumanApproval: false },
    ],
  },
  {
    code: "D",
    id: "wf-d-content-factory",
    name: "Workflow D: 1 Topic -> Content Factory Multi-Output",
    summary: "Produces long video, short reel, carousel, thumbnail brief, voiceover & social post drafts from one brief.",
    trigger: "master_render_completed",
    maxBudgetCredits: 20,
    nodes: [
      { nodeId: "long_script", label: "Long Video Package", agentId: "A06", engineId: "flow-writer", dependsOn: [], estimatedCredits: 2, requiresHumanApproval: true },
      { nodeId: "short_cut", label: "Short Reel Adaptation", agentId: "A12", engineId: "flow-editor", dependsOn: ["long_script"], estimatedCredits: 1, requiresHumanApproval: false },
      { nodeId: "carousel", label: "5-Slide Carousel Draft", agentId: "A19", engineId: "flow-carousel", dependsOn: ["long_script"], estimatedCredits: 0, requiresHumanApproval: false },
      { nodeId: "thumbnail", label: "Thumbnail Artwork", agentId: "A16", engineId: "flow-thumbnail", dependsOn: ["long_script"], estimatedCredits: 0, requiresHumanApproval: true },
    ],
  },
  {
    code: "E",
    id: "wf-e-multilingual-master",
    name: "Workflow E: Visual Master -> English/Telugu/Hindi Localization Branch",
    summary: "Reuses a single rendered raw visual master and branches EN/TE/HI narration & subtitles without re-rendering frames.",
    trigger: "master_render_completed",
    maxBudgetCredits: 15,
    nodes: [
      { nodeId: "translate", label: "EN -> TE/HI Glossary Translation", agentId: "A09", engineId: "flow-translate", dependsOn: [], estimatedCredits: 1, requiresHumanApproval: true },
      { nodeId: "te_voice", label: "Telugu Voice + SRT", agentId: "A13", engineId: "flow-voice", dependsOn: ["translate"], estimatedCredits: 2, requiresHumanApproval: false },
      { nodeId: "hi_voice", label: "Hindi Voice + SRT", agentId: "A13", engineId: "flow-voice", dependsOn: ["translate"], estimatedCredits: 2, requiresHumanApproval: false },
      { nodeId: "mux", label: "Mux Localized Finals", agentId: "A17", engineId: "flow-render", dependsOn: ["te_voice", "hi_voice"], estimatedCredits: 0, requiresHumanApproval: true },
    ],
  },
  {
    code: "F",
    id: "wf-f-short-form-speed",
    name: "Workflow F: Short Form High-Speed Pipeline",
    summary: "60-second vertical script, single voiceover track, burnt-in captions & mobile preview.",
    trigger: "manual",
    maxBudgetCredits: 12,
    nodes: [
      { nodeId: "hook", label: "60s Hook Script", agentId: "A06", engineId: "flow-writer", dependsOn: [], estimatedCredits: 1, requiresHumanApproval: true },
      { nodeId: "audio", label: "Fast Voiceover + Captions", agentId: "A15", engineId: "flow-subtitle", dependsOn: ["hook"], estimatedCredits: 2, requiresHumanApproval: false },
      { nodeId: "export", label: "Vertical 9:16 Render", agentId: "A17", engineId: "flow-render", dependsOn: ["audio"], estimatedCredits: 2, requiresHumanApproval: true },
    ],
  },
  {
    code: "G",
    id: "wf-g-documentary-citations",
    name: "Workflow G: Documentary Research -> Evidence Timeline",
    summary: "Organizes primary sources with provenance tags, plans chapter durations & validates citation coverage.",
    trigger: "manual",
    maxBudgetCredits: 30,
    nodes: [
      { nodeId: "sources", label: "Source & Fact Verification", agentId: "A04", engineId: "flow-research", dependsOn: [], estimatedCredits: 1, requiresHumanApproval: false },
      { nodeId: "chapters", label: "Documentary Chapter Plan", agentId: "A06", engineId: "flow-writer", dependsOn: ["sources"], estimatedCredits: 2, requiresHumanApproval: true },
      { nodeId: "timeline", label: "Assemble Documentary Timeline", agentId: "A17", engineId: "flow-editor", dependsOn: ["chapters"], estimatedCredits: 4, requiresHumanApproval: true },
    ],
  },
  {
    code: "H",
    id: "wf-h-thumbnail-ab-prep",
    name: "Workflow H: Thumbnail & Title A/B Experiment Prep",
    summary: "Builds two distinct headline/thumbnail variants (0 credit deterministic canvas layers) for human A/B selection.",
    trigger: "manual",
    maxBudgetCredits: 5,
    nodes: [
      { nodeId: "titles", label: "Title Variant Hypotheses", agentId: "A05", engineId: "flow-writer", dependsOn: [], estimatedCredits: 1, requiresHumanApproval: false },
      { nodeId: "thumbs", label: "Render Variant A & B", agentId: "A16", engineId: "flow-thumbnail", dependsOn: ["titles"], estimatedCredits: 0, requiresHumanApproval: true },
    ],
  },
  {
    code: "I",
    id: "wf-i-comment-keyword-delivery",
    name: "Workflow I: Comment Keyword (TOOLS) -> Curated Vault Resource Delivery",
    summary: "Matches verified comment keyword events, enforces dedupe/rate-limit/opt-out, queues mocked DM/reply delivery.",
    trigger: "comment_keyword_matched",
    maxBudgetCredits: 2,
    nodes: [
      { nodeId: "match", label: "Validate Webhook & Keyword", agentId: "A25", engineId: "flow-research", dependsOn: [], estimatedCredits: 0, requiresHumanApproval: false },
      { nodeId: "deliver", label: "Queue Vault Link Delivery", agentId: "A20", engineId: "flow-writer", dependsOn: ["match"], estimatedCredits: 0, requiresHumanApproval: true },
    ],
  },
  {
    code: "J",
    id: "wf-j-series-publish-checklist",
    name: "Workflow J: Series Schedule -> Notification & Publishing Checklist",
    summary: "Verifies exact artifact-hash approval, checks budget headroom & emits shell readiness notification.",
    trigger: "scheduled_series_tick",
    maxBudgetCredits: 5,
    nodes: [
      { nodeId: "budget_guard", label: "Budget & Approval Gate Check", agentId: "A24", engineId: "flow-editor", dependsOn: [], estimatedCredits: 0, requiresHumanApproval: false },
      { nodeId: "notify", label: "Emit Publishing Readiness Alert", agentId: "A20", engineId: "flow-editor", dependsOn: ["budget_guard"], estimatedCredits: 0, requiresHumanApproval: true },
    ],
  },
];

export type WorkflowValidationResult = {
  valid: boolean;
  errors: string[];
  totalEstimatedCredits: number;
  executionOrder: string[];
};

export function validateWorkflowDefinition(
  nodes: WorkflowNodeDef[],
  maxAllowedBudgetCredits: number,
): WorkflowValidationResult {
  const errors: string[] = [];
  if (nodes.length === 0) {
    return { valid: false, errors: ["Workflow must define at least one node."], totalEstimatedCredits: 0, executionOrder: [] };
  }

  const byId = new Map<string, WorkflowNodeDef>();
  for (const n of nodes) {
    if (byId.has(n.nodeId)) {
      errors.push(`Duplicate nodeId "${n.nodeId}".`);
    }
    byId.set(n.nodeId, n);
  }

  for (const n of nodes) {
    for (const dep of n.dependsOn) {
      if (!byId.has(dep)) {
        errors.push(`Node "${n.nodeId}" depends on unknown node "${dep}".`);
      }
      if (dep === n.nodeId) {
        errors.push(`Node "${n.nodeId}" cannot depend on itself.`);
      }
    }
  }

  // Topological / cycle check
  const state = new Map<string, "visiting" | "visited">();
  const order: string[] = [];
  let hasCycle = false;

  function visit(id: string) {
    const s = state.get(id);
    if (s === "visiting") {
      hasCycle = true;
      return;
    }
    if (s === "visited") return;
    state.set(id, "visiting");
    const node = byId.get(id);
    if (node) {
      for (const dep of node.dependsOn) {
        if (byId.has(dep)) visit(dep);
      }
      state.set(id, "visited");
      order.push(id);
    }
  }

  for (const n of nodes) visit(n.nodeId);
  if (hasCycle) {
    errors.push("Workflow graph contains a dependency cycle; loops are prohibited.");
  }

  const totalEstimatedCredits = nodes.reduce((sum, n) => sum + Math.max(0, n.estimatedCredits), 0);
  if (totalEstimatedCredits > maxAllowedBudgetCredits) {
    errors.push(
      `Estimated credits (${totalEstimatedCredits}) exceed workflow budget limit (${maxAllowedBudgetCredits}).`,
    );
  }

  return {
    valid: errors.length === 0,
    errors,
    totalEstimatedCredits,
    executionOrder: order,
  };
}
