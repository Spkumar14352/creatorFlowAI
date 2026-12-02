/**
 * Phase 07 — Screen 23 AI Agent Control Center Registry & Orchestrator (§21, §29).
 *
 * Reuses existing `AI_AGENTS` ids from `@/lib/ai-agents` and provides the unified
 * 25-agent registry (`A01`–`A25`) across all 5 categories with:
 *  - Truthful implementation status labels (never claims unimplemented agents are live autonomous bots).
 *  - Least-privilege permission scopes (blocks granting `service_role`, `self_approve_publish`, or `bypass_plan_gate`).
 *  - Credit caps, retry caps, and structured audit execution logs.
 */

export type AgentCategory =
  | "planning_research"
  | "script_content"
  | "media_generation"
  | "production_publishing"
  | "management_operations";

export type AgentImplementationState =
  | "Deterministic verified"
  | "Mock AI verified"
  | "Contract implemented"
  | "Operational within limits"
  | "Planned"
  | "Blocked";

export type AgentPermissionScope =
  | "read_project"
  | "read_vault"
  | "write_draft"
  | "read_brand_kit"
  | "queue_media_job"
  | "render_local"
  | "propose_schedule"
  | "read_credits";

export const FORBIDDEN_AGENT_PRIVILEGES = [
  "service_role",
  "bypass_plan_gate",
  "self_approve_publish",
  "direct_billing_write",
  "arbitrary_shell_exec",
] as const;

export type AgentRegistryEntry = {
  code: string; // A01..A25
  id: string;
  legacyAgentId?: string;
  name: string;
  category: AgentCategory;
  description: string;
  engineId: string;
  defaultModel: string;
  state: AgentImplementationState;
  enabled: boolean;
  maxCreditsPerRun: number;
  maxRetries: number;
  permissions: AgentPermissionScope[];
  requiresHumanApprovalOnOutput: boolean;
};

export const AGENT_REGISTRY_25: readonly AgentRegistryEntry[] = [
  // Planning & Research (5)
  { code: "A01", id: "trend-research-agent", legacyAgentId: "research", name: "Trend Research Agent", category: "planning_research", description: "Discovers structured creator topics and niche angles from provided inputs.", engineId: "flow-research", defaultModel: "qwen2.5:1.5b / deterministic", state: "Deterministic verified", enabled: true, maxCreditsPerRun: 1, maxRetries: 2, permissions: ["read_project", "read_vault", "write_draft"], requiresHumanApprovalOnOutput: false },
  { code: "A02", id: "audience-insight-agent", name: "Audience Insight Agent", category: "planning_research", description: "Analyzes creator target persona pain points and language preferences (EN/TE/HI).", engineId: "flow-research", defaultModel: "qwen2.5:1.5b / deterministic", state: "Contract implemented", enabled: true, maxCreditsPerRun: 1, maxRetries: 1, permissions: ["read_project", "read_brand_kit", "write_draft"], requiresHumanApprovalOnOutput: false },
  { code: "A03", id: "topic-ideation-agent", name: "Topic Ideation Agent", category: "planning_research", description: "Generates multi-episode series outlines from curated Vault resources.", engineId: "flow-writer", defaultModel: "qwen2.5:1.5b / rule-planner", state: "Deterministic verified", enabled: true, maxCreditsPerRun: 1, maxRetries: 1, permissions: ["read_vault", "read_brand_kit", "write_draft"], requiresHumanApprovalOnOutput: false },
  { code: "A04", id: "content-research-agent", name: "Content Research Agent", category: "planning_research", description: "Organizes citations and labels provenance vs unverified claims.", engineId: "flow-research", defaultModel: "flow-research-local", state: "Deterministic verified", enabled: true, maxCreditsPerRun: 1, maxRetries: 2, permissions: ["read_project", "read_vault", "write_draft"], requiresHumanApprovalOnOutput: false },
  { code: "A05", id: "seo-keywords-agent", legacyAgentId: "seo", name: "SEO & Keywords Agent", category: "planning_research", description: "Drafts titles, tags, and structural SEO checklists without fabricating live volume.", engineId: "flow-writer", defaultModel: "seo-package-contract", state: "Mock AI verified", enabled: true, maxCreditsPerRun: 2, maxRetries: 2, permissions: ["read_project", "write_draft"], requiresHumanApprovalOnOutput: false },

  // Script & Content (4)
  { code: "A06", id: "script-writer-agent", legacyAgentId: "script", name: "Script Writer Agent", category: "script_content", description: "Writes structured scripts in English, Telugu (తెలుగు) & Hindi (हिन्दी).", engineId: "flow-writer", defaultModel: "qwen2.5:1.5b / fallback", state: "Operational within limits", enabled: true, maxCreditsPerRun: 2, maxRetries: 2, permissions: ["read_project", "read_vault", "read_brand_kit", "write_draft"], requiresHumanApprovalOnOutput: true },
  { code: "A07", id: "storyboard-agent", name: "Storyboard Agent", category: "script_content", description: "Breaks approved scripts into visual scenes, camera notes, and shot durations.", engineId: "flow-editor", defaultModel: "scene-director-rules", state: "Deterministic verified", enabled: true, maxCreditsPerRun: 0, maxRetries: 1, permissions: ["read_project", "write_draft"], requiresHumanApprovalOnOutput: false },
  { code: "A08", id: "dialogue-voice-agent", name: "Dialogue & Voice Agent", category: "script_content", description: "Prepares speaker-timed dialogue lines and glossary-preserving EN/TE/HI translations.", engineId: "flow-translate", defaultModel: "indic-glossary-adapter", state: "Deterministic verified", enabled: true, maxCreditsPerRun: 1, maxRetries: 1, permissions: ["read_project", "read_brand_kit", "write_draft"], requiresHumanApprovalOnOutput: true },
  { code: "A09", id: "content-optimization-agent", legacyAgentId: "social", name: "Content Optimization Agent", category: "script_content", description: "Adapts one master brief into Reels captions, LinkedIn posts & Content Factory drafts.", engineId: "flow-writer", defaultModel: "content-factory-v2", state: "Deterministic verified", enabled: true, maxCreditsPerRun: 1, maxRetries: 1, permissions: ["read_project", "read_brand_kit", "write_draft"], requiresHumanApprovalOnOutput: true },

  // Media Generation (7)
  { code: "A10", id: "image-generation-agent", name: "Image Generation Agent", category: "media_generation", description: "Dispatches scene image tasks via Engine Router within hardware/budget bounds.", engineId: "flow-image", defaultModel: "flux-schnell / router-guarded", state: "Contract implemented", enabled: true, maxCreditsPerRun: 5, maxRetries: 2, permissions: ["read_project", "read_brand_kit", "queue_media_job"], requiresHumanApprovalOnOutput: false },
  { code: "A11", id: "character-generation-agent", name: "Character Generation Agent", category: "media_generation", description: "Preserves consistent reusable character identity prompts & references.", engineId: "flow-character", defaultModel: "character-bible-guard", state: "Contract implemented", enabled: true, maxCreditsPerRun: 4, maxRetries: 2, permissions: ["read_project", "queue_media_job"], requiresHumanApprovalOnOutput: false },
  { code: "A12", id: "video-generation-agent", legacyAgentId: "director", name: "Video Generation Agent", category: "media_generation", description: "Creates motion clips via native/hybrid router when GPU/quota allows.", engineId: "flow-motion", defaultModel: "motion-adapter-v1", state: "Contract implemented", enabled: true, maxCreditsPerRun: 10, maxRetries: 1, permissions: ["read_project", "queue_media_job"], requiresHumanApprovalOnOutput: false },
  { code: "A13", id: "voiceover-tts-agent", name: "Voiceover (TTS) Agent", category: "media_generation", description: "Generates localized EN/TE/HI narration audio tracks & silence-padded WAVs.", engineId: "flow-voice", defaultModel: "flow-audio-tts", state: "Mock AI verified", enabled: true, maxCreditsPerRun: 3, maxRetries: 2, permissions: ["read_project", "read_brand_kit", "queue_media_job"], requiresHumanApprovalOnOutput: false },
  { code: "A14", id: "music-sfx-agent", name: "Music & SFX Agent", category: "media_generation", description: "Mixes licensed ambient stems, ducking curves & volume normalization.", engineId: "flow-audio", defaultModel: "flow-audio-ffmpeg", state: "Deterministic verified", enabled: true, maxCreditsPerRun: 0, maxRetries: 1, permissions: ["read_project", "render_local"], requiresHumanApprovalOnOutput: false },
  { code: "A15", id: "subtitle-caption-agent", name: "Subtitle & Caption Agent", category: "media_generation", description: "Builds Unicode SRT/VTT/ASS captions across EN/TE/HI & repairs overlaps.", engineId: "flow-subtitle", defaultModel: "flow-subtitle-stt", state: "Deterministic verified", enabled: true, maxCreditsPerRun: 0, maxRetries: 1, permissions: ["read_project", "write_draft"], requiresHumanApprovalOnOutput: false },
  { code: "A16", id: "thumbnail-agent", legacyAgentId: "thumbnail", name: "Thumbnail Agent", category: "media_generation", description: "Composes brand-aligned SVG/PNG thumbnail concepts with A/B variant support.", engineId: "flow-thumbnail", defaultModel: "flow-graphics-svg", state: "Deterministic verified", enabled: true, maxCreditsPerRun: 0, maxRetries: 1, permissions: ["read_project", "read_brand_kit", "write_draft"], requiresHumanApprovalOnOutput: true },

  // Production & Publishing (5)
  { code: "A17", id: "video-editor-agent", name: "Video Editor Agent", category: "production_publishing", description: "Compiles scenes, audio & captions via FlowEditor/FlowRender into final MP4.", engineId: "flow-render", defaultModel: "ffmpeg-cpu-local", state: "Deterministic verified", enabled: true, maxCreditsPerRun: 0, maxRetries: 2, permissions: ["read_project", "render_local"], requiresHumanApprovalOnOutput: true },
  { code: "A18", id: "quality-check-agent", name: "Quality Check Agent", category: "production_publishing", description: "Validates output MP4 dimensions, non-zero size, duration & approval match.", engineId: "flow-editor", defaultModel: "ffprobe-validator", state: "Deterministic verified", enabled: true, maxCreditsPerRun: 0, maxRetries: 1, permissions: ["read_project"], requiresHumanApprovalOnOutput: false },
  { code: "A19", id: "brand-template-agent", name: "Brand & Template Agent", category: "production_publishing", description: "Applies default Brand Kit palette, typography & EN/TE/HI voice rules safely.", engineId: "flow-carousel", defaultModel: "brand-kit-v2", state: "Deterministic verified", enabled: true, maxCreditsPerRun: 0, maxRetries: 1, permissions: ["read_brand_kit", "write_draft"], requiresHumanApprovalOnOutput: false },
  { code: "A20", id: "publishing-agent", legacyAgentId: "youtube-campaign", name: "Publishing Agent", category: "production_publishing", description: "Stages scheduled posts & mocked comment deliveries only after human approval.", engineId: "flow-editor", defaultModel: "approval-gated-scheduler", state: "Contract implemented", enabled: true, maxCreditsPerRun: 0, maxRetries: 1, permissions: ["read_project", "propose_schedule"], requiresHumanApprovalOnOutput: true },
  { code: "A21", id: "analytics-agent", name: "Analytics Agent", category: "production_publishing", description: "Aggregates credit usage & execution success without inventing channel views.", engineId: "flow-research", defaultModel: "local-metrics-aggregator", state: "Mock AI verified", enabled: true, maxCreditsPerRun: 0, maxRetries: 1, permissions: ["read_project", "read_credits"], requiresHumanApprovalOnOutput: false },

  // Management & Operations (4)
  { code: "A22", id: "series-automation-agent", name: "Series Automation Agent", category: "management_operations", description: "Coordinates recurring episode slots in Asia/Kolkata under hard budget limits.", engineId: "flow-editor", defaultModel: "series-scheduler-v2", state: "Deterministic verified", enabled: true, maxCreditsPerRun: 2, maxRetries: 1, permissions: ["read_project", "read_vault", "propose_schedule"], requiresHumanApprovalOnOutput: true },
  { code: "A23", id: "workflow-orchestration-agent", name: "Workflow Orchestration Agent", category: "management_operations", description: "Master Orchestrator validating DAG topology, dependencies & approval gates.", engineId: "flow-editor", defaultModel: "dag-orchestrator-v2", state: "Deterministic verified", enabled: true, maxCreditsPerRun: 0, maxRetries: 1, permissions: ["read_project", "queue_media_job", "read_credits"], requiresHumanApprovalOnOutput: true },
  { code: "A24", id: "cost-resource-agent", name: "Cost & Resource Agent", category: "management_operations", description: "Checks estimated credit reserve headroom & blocks unauthorized paid fallback.", engineId: "cost-estimator", defaultModel: "credit-integrity-ledger", state: "Deterministic verified", enabled: true, maxCreditsPerRun: 0, maxRetries: 1, permissions: ["read_credits"], requiresHumanApprovalOnOutput: false },
  { code: "A25", id: "system-monitor-agent", name: "System Monitor Agent", category: "management_operations", description: "Reports real host CPU/RAM/GPU capabilities & local Ollama/FFmpeg availability.", engineId: "hardware-profiler", defaultModel: "os-profiler-local", state: "Operational within limits", enabled: true, maxCreditsPerRun: 0, maxRetries: 1, permissions: ["read_project"], requiresHumanApprovalOnOutput: false },
];

export type AgentExecutionAudit = {
  runId: string;
  agentCode: string;
  agentName: string;
  status: "completed" | "blocked_disabled" | "blocked_privilege" | "blocked_budget" | "awaiting_approval";
  summary: string;
  creditsUsed: number;
  durationMs: number;
  createdAt: string;
};

export function validateAgentPermissions(requestedPermissions: string[]): { allowed: boolean; violation?: string } {
  for (const p of requestedPermissions) {
    if ((FORBIDDEN_AGENT_PRIVILEGES as readonly string[]).includes(p)) {
      return {
        allowed: false,
        violation: `SECURITY: AI agents cannot be granted "${p}". Least-privilege policy blocks escalation.`,
      };
    }
  }
  return { allowed: true };
}

export function createAgentControlCenter() {
  const agents = AGENT_REGISTRY_25.map((a) => ({ ...a }));
  const executions: AgentExecutionAudit[] = [];

  function setAgentEnabled(agentCode: string, enabled: boolean) {
    const target = agents.find((a) => a.code === agentCode || a.id === agentCode);
    if (!target) throw new Error(`Agent not found: ${agentCode}`);
    target.enabled = enabled;
    return target;
  }

  function runAgentTask(input: {
    agentCode: string;
    prompt: string;
    requestedPrivileges?: string[];
    availableCredits: number;
  }): AgentExecutionAudit {
    const start = Date.now();
    const agent = agents.find((a) => a.code === input.agentCode || a.id === input.agentCode);
    if (!agent) throw new Error(`Agent not found: ${input.agentCode}`);

    const privCheck = validateAgentPermissions(input.requestedPrivileges ?? agent.permissions);
    if (!privCheck.allowed) {
      const entry: AgentExecutionAudit = {
        runId: `arun_${Math.random().toString(36).slice(2, 9)}`,
        agentCode: agent.code,
        agentName: agent.name,
        status: "blocked_privilege",
        summary: privCheck.violation!,
        creditsUsed: 0,
        durationMs: Date.now() - start,
        createdAt: new Date().toISOString(),
      };
      executions.unshift(entry);
      return entry;
    }

    if (!agent.enabled) {
      const entry: AgentExecutionAudit = {
        runId: `arun_${Math.random().toString(36).slice(2, 9)}`,
        agentCode: agent.code,
        agentName: agent.name,
        status: "blocked_disabled",
        summary: `Agent "${agent.name}" (${agent.code}) is currently paused/disabled by user.`,
        creditsUsed: 0,
        durationMs: Date.now() - start,
        createdAt: new Date().toISOString(),
      };
      executions.unshift(entry);
      return entry;
    }

    if (agent.maxCreditsPerRun > input.availableCredits) {
      const entry: AgentExecutionAudit = {
        runId: `arun_${Math.random().toString(36).slice(2, 9)}`,
        agentCode: agent.code,
        agentName: agent.name,
        status: "blocked_budget",
        summary: `Insufficient credits (${input.availableCredits} available < ${agent.maxCreditsPerRun} max step budget).`,
        creditsUsed: 0,
        durationMs: Date.now() - start,
        createdAt: new Date().toISOString(),
      };
      executions.unshift(entry);
      return entry;
    }

    const entry: AgentExecutionAudit = {
      runId: `arun_${Math.random().toString(36).slice(2, 9)}`,
      agentCode: agent.code,
      agentName: agent.name,
      status: agent.requiresHumanApprovalOnOutput ? "awaiting_approval" : "completed",
      summary: `${agent.name} executed bounded task (${agent.state}) via ${agent.engineId}: "${input.prompt.slice(0, 80)}"`,
      creditsUsed: 0, // Deterministic local verification costs 0 external spend
      durationMs: Math.max(1, Date.now() - start),
      createdAt: new Date().toISOString(),
    };
    executions.unshift(entry);
    return entry;
  }

  return {
    listAgents: () => [...agents],
    listExecutions: () => [...executions],
    setAgentEnabled,
    runAgentTask,
  };
}
